import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

const html = execFileSync(process.execPath, [fileURLToPath(new URL("./build.mjs", import.meta.url))], { encoding: "utf8" });
const scriptTag = /(<script\b[^>]*>)([\s\S]*?)<\/script>/g;
const scripts = [...html.matchAll(scriptTag)];
const markup = html.replace(scriptTag, "");
const ids = ["controls", "app", "fallback", "message", "live", "last", "first-count", "last-count", "rows", "reset", "revoke"];
const CSV_SHA256 = "d2d66487d28764aded74abf800280f06dface21b2a25b96d82d92d0da7969eb3";

class Element {
  nodes = [];
  dataset = {};
  hidden = false;
  disabled = false;
  constructor(document, tag, calls) { Object.assign(this, { ownerDocument: document, tag, calls }); }
  get firstElementChild() { return this.nodes.find(node => node instanceof Element) ?? null; }
  get textContent() { return this.nodes.map(node => node.textContent ?? node).join(""); }
  set textContent(value) {
    const text = String(value ?? "");
    if (text) this.replaceChildren(text);
    else this.replaceChildren();
  }
  append(...nodes) {
    for (const node of nodes) {
      if (node instanceof Element) {
        node.remove();
        node.parent = this;
      }
      this.nodes.push(node);
    }
  }
  replaceChildren(...nodes) {
    for (const node of [...this.nodes]) node.remove?.();
    this.nodes = [];
    this.append(...nodes);
  }
  remove() {
    if (this.parent) this.parent.nodes = this.parent.nodes.filter(node => node !== this);
    this.parent = null;
  }
  setAttribute(name, value) { this[name] = value; }
  removeAttribute(name) { delete this[name]; }
  focus() { this.ownerDocument.activeElement = this; }
  click() { this.calls.push("click"); }
}

// Read initial text, hidden, disabled and data attributes from the built markup.
function fromMarkup(document, id, calls) {
  const match = markup.match(new RegExp(`<(\\w+)\\b[^>]*\\sid="${id}"[^>]*>([\\s\\S]*?)</\\1>`));
  assert.ok(match, `Missing element: ${id}`);
  const node = new Element(document, match[1], calls);
  const tag = match[0].slice(0, match[0].indexOf(">") + 1);
  const names = tag.replace(/"[^"]*"/g, "");
  for (const name of ["hidden", "disabled"]) node[name] = new RegExp(`\\s${name}(?=[\\s/>=])`).test(names);
  for (const [, name, value] of tag.matchAll(/\sdata-([\w-]+)="([^"]*)"/g)) {
    node.dataset[name.replace(/-(\w)/g, (_, letter) => letter.toUpperCase())] = value;
  }
  node.textContent = match[2].replace(/<[^>]*>/g, "");
  return node;
}

function openPage(t) {
  const calls = []; // Automatic clicks and real fetches
  const urls = new Map();
  const timers = [];
  const listeners = [];
  const elements = new Map();
  let created = 0;
  const get = id => {
    if (!elements.has(id)) elements.set(id, fromMarkup(document, id, calls));
    return elements.get(id);
  };
  const document = {
    activeElement: null, getElementById: get,
    createElement: tag => new Element(document, tag, calls),
  };
  class PageURL extends URL {
    static createObjectURL(blob) {
      const url = `blob:test/${++created}`;
      urls.set(url, blob);
      return url;
    }
    static revokeObjectURL(url) { urls.delete(url); }
  }
  const context = {
    document, URL: PageURL, Response, Headers, ReadableStream, DOMException, AbortController,
    TextDecoder, TextEncoder, Blob, Uint8Array, crypto, clearTimeout,
    setTimeout(...args) {
      const timer = setTimeout(...args);
      timers.push(timer);
      return timer;
    },
    addEventListener(type, listener) { listeners.push([type, listener]); },
    async fetch() {
      calls.push("fetch");
      throw new Error("Network is off");
    },
  };
  context.window = context.self = document.defaultView = context;
  t.after(() => timers.forEach(clearTimeout));
  runInNewContext(scripts[0][2], context);
  // Browsers also fire pageshow on the first load.
  for (const [type, listener] of listeners) if (type === "pageshow") listener({ type, persisted: false });

  const text = id => get(id).textContent.replace(/(?:&nbsp;|\s)+/g, " ").trim();
  return {
    send(type, persisted = false) {
      for (const [event, listener] of listeners) if (event === type) listener({ type, persisted });
    },
    active: () => document.activeElement,
    calls, urls, get, text,
    created: () => created,
    state: () => [...["live", "last", "first-count", "last-count"].map(text), get("revoke").hidden],
    mounted() {
      const { nodes } = get("controls");
      return {
        button: nodes.find(node => node.tag === "button"),
        link: nodes.find(node => node.tag === "a"),
        status: nodes.find(node => node.role === "status"),
      };
    },
    async click(node) {
      assert.ok(!node.hidden && !node.disabled, "The clicked control must be usable");
      node.focus();
      await node.onclick({ type: "click", target: node, preventDefault() {} });
    },
  };
}

async function interrupt(page) {
  const mounted = page.mounted();
  await page.click(mounted.button);
  assert.match(mounted.status.textContent, /^Interrupted\b/);
  assert.equal(page.text("live"), "25 mm");
  assert.equal(page.get("revoke").hidden, false);
  assert.deepEqual([page.text("first-count"), page.text("last-count")], ["1", "0"]);
  assert.equal(mounted.link.hidden, true);
  return mounted;
}

test("the policy allows only the built style and one inline module", () => {
  assert.deepEqual(scripts.map(([, tag]) => tag), ['<script type="module">']);
  const [, policy] = markup.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/);
  const [, style] = markup.match(/<style>([\s\S]*?)<\/style>/);
  const hash = code => `'sha256-${createHash("sha256").update(code).digest("base64")}'`;
  assert.deepEqual(policy.split(";").map(part => part.trim()).filter(Boolean).sort(), [
    "base-uri 'none'", "default-src 'none'", "form-action 'none'",
    `script-src ${hash(scripts[0][2])}`, `style-src ${hash(style)}`,
  ]);
  for (const id of ids) assert.equal(markup.match(new RegExp(`\\sid="${id}"`, "g"))?.length, 1, id);
});

test("a second click resumes to the verified CSV and reset starts over", async t => {
  const page = openPage(t);
  const initial = page.state();
  assert.equal(page.text("live"), "9 mm");
  assert.equal(page.text("last"), "Waiting");
  assert.equal(page.get("revoke").hidden, true);

  const old = await interrupt(page);
  assert.equal(page.created(), 0);
  await page.click(old.button);
  assert.match(old.status.textContent, /^Verified\b/);
  assert.equal(old.link.hidden, false);
  assert.equal(page.text("last"), "9 mm");
  assert.deepEqual([page.text("first-count"), page.text("last-count")], ["1", "1"]);
  assert.equal(page.urls.size, 1);
  const bytes = new Uint8Array(await page.urls.get(old.link.href).arrayBuffer());
  assert.equal(createHash("sha256").update(bytes).digest("hex"), CSV_SHA256);

  await page.click(page.get("reset"));
  assert.equal(page.urls.size, 0);
  for (const node of Object.values(old)) assert.ok(!page.get("controls").nodes.includes(node));
  assert.deepEqual(page.state(), initial);
  const fresh = page.mounted();
  assert.equal(page.active(), fresh.button);
  assert.equal(fresh.link.hidden, true);
  assert.equal(fresh.status.textContent, "");
  await page.click(fresh.button);
  assert.match(fresh.status.textContent, /^Interrupted\b/);
  assert.deepEqual([page.text("first-count"), page.text("last-count")], ["1", "0"]);
  assert.deepEqual(page.calls, []);
});

test("revoking access before the retry leaves no link", async t => {
  const page = openPage(t);
  const { button, link, status } = await interrupt(page);
  assert.equal(page.active(), button);
  await page.click(page.get("revoke"));
  assert.equal(page.active(), button);
  await page.click(button);
  assert.match(status.textContent, /^Download unavailable\b/);
  assert.equal(link.hidden, true);
  assert.ok(!link.href);
  assert.equal(page.created(), 0);
  assert.deepEqual(page.calls, []);
});

test("leaving the page releases the file and restoring starts a new download", async t => {
  const page = openPage(t);
  const initial = page.state();
  const { button, link } = await interrupt(page);
  await page.click(button);
  assert.equal(page.active(), link);
  assert.equal(page.urls.size, 1);
  page.send("pagehide", true);
  assert.equal(page.urls.size, 0);
  assert.equal(page.get("controls").nodes.length, 0);
  page.send("pageshow", true);
  assert.deepEqual(page.state(), initial);
  assert.notEqual(page.mounted().button, button);
  await interrupt(page);
  assert.deepEqual(page.calls, []);
});
