// Run the real viewer against a small DOM fixture built from the page template.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { setImmediate as nextTurn } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { choose } from "../../examples/worker-planner/placement.mjs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const html = read("index.template.html");
// The chooser links to a published CLI. A new release may still be in review.
const version = "0.49.0";
const fitVersion = "0.92.1";
const planVersion = "0.100.0";
// Keep the original checks, setup and comparison together for reports without a plan.
const compareVersion = "0.82.0";
const CLI = `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@${version}`;
const COMPARE_CLI = CLI.replace(version, compareVersion);
const WORKSPACE = "https://github.com/primitivesystemsdev/examples/tree/edddb625774e75fc6f36c262fcfba5e8a40b415d/examples/workspace-forecast";
const QUERY = "https://github.com/primitivesystemsdev/examples/blob/47693523b578662bc5a1fed822d157e2bebe159b/examples/first-worker-package/README.md#bring-your-own-postgresql-query";
const DEMO = "https://github.com/primitivesystemsdev/examples/blob/main/examples/postgres-worker/README.md";
const REHEARSAL = "https://github.com/primitivesystemsdev/examples/blob/main/examples/next-hosted-report/README.md#rehearse-a-lost-reply";
const TERMINAL_GUIDE = "https://github.com/primitivesystemsdev/examples/blob/main/examples/bring-a-job/TERMINAL.md";
const CONDITIONAL_LINKS = ["handoff", "postgres-query", "postgres", "trial-receipt", "trial-cost", "trial", "rehearsal"];
const PRESETS = {
  report: "local_worker",
  stateless: "compare_hosted",
  queue: "existing_queue",
  browser: "browser",
  short: "inline",
  private: "database_queue",
  orders: "database_queue",
};
// Each path has a heading, then any conditional links in page order.
const CHOICES = {
  local_worker: ["Run a local worker", "handoff"],
  compare_hosted: ["Compare two worker options", "trial-receipt", "trial-cost", "trial", "rehearsal"],
  existing_queue: ["Reuse the queue"],
  browser: ["Use a Web Worker"],
  inline: ["Keep it in the request"],
  database_queue: ["Use a database queue", "postgres"],
};
let loads = 0;

function buildElements(source = html) {
  const elements = new Map();
  for (const [tag, id] of source.matchAll(/<[a-z][^>]*\sid="([^"]+)"[^>]*>/g)) {
    elements.set(id, Object.assign(new EventTarget(), {
      hidden: /\shidden[\s>]/.test(tag),
      href: tag.match(/\shref="([^"]+)"/)?.[1],
      textContent: "",
    }));
  }
  elements.get("orders-command").textContent = source.match(/<pre id="orders-command" tabindex="0">(.*?)<\/pre>/)[1];
  for (const [, id, body] of source.matchAll(/<select id="([^"]+)"[^>]*>(.*?)<\/select>/gs)) {
    const options = [...body.matchAll(/<option value="([^"]+)"/g)].map(([, value]) => value);
    let selected = body.match(/<option value="([^"]+)" selected>/)[1];
    // Like a browser, a select becomes empty if no option has the value.
    Object.defineProperty(elements.get(id), "value", {
      get: () => selected,
      set: value => { selected = options.includes(value) ? value : ""; },
    });
  }
  return elements;
}

function setGlobals(t, values) {
  for (const [name, value] of Object.entries(values)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original);
      else delete globalThis[name];
    });
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  }
}

// Call once per test. Use reload() for a fresh page at the same address.
// Pass a built page as source to run its inline script.
async function openPage(t, { hash = "", replaceState, clipboard, source } = {}) {
  const location = new URL(`https://example.test/where/${hash}`);
  let elements;
  setGlobals(t, {
    document: { getElementById: id => elements.get(id) ?? null },
    history: { replaceState: replaceState ?? ((_state, _title, url) => { location.href = url.href; }) },
    location,
    navigator: { clipboard },
    window: undefined,
  });
  const page = {
    location,
    element: id => elements.get(id),
    async reload() {
      elements = buildElements(source);
      globalThis.window = new EventTarget();
      // A new query or comment gives each load its own copy of the viewer.
      loads += 1;
      if (source) {
        const script = source.match(/<script type="module">(.*)<\/script>/s)[1];
        await import(`data:text/javascript;base64,${Buffer.from(`${script}\n// ${loads}`).toString("base64")}`);
      } else {
        await import(`./viewer.mjs?load=${loads}`);
      }
    },
    async copy() {
      elements.get("copy-prompt").dispatchEvent(new Event("click"));
      await nextTurn();
    },
    select(id, value) {
      elements.get(id).value = value;
      elements.get(id).dispatchEvent(new Event("change"));
    },
    goTo(nextHash) {
      location.hash = nextHash;
      window.dispatchEvent(new Event("hashchange"));
    },
  };
  await page.reload();
  return page;
}

function openBuiltPage(t, options) {
  const build = fileURLToPath(new URL("build.mjs", import.meta.url));
  const source = execFileSync(process.execPath, [build], { encoding: "utf8" });
  return openPage(t, { ...options, source });
}

// Each write stays pending until the test settles it.
function fakeClipboard() {
  const writes = [];
  const reads = [];
  return {
    writes,
    reads,
    writeText(text) {
      const { promise, resolve, reject } = Promise.withResolvers();
      writes.push({ text, resolve, reject });
      return promise;
    },
    async read() { reads.push("read"); return []; },
    async readText() { reads.push("readText"); return ""; },
  };
}

function expectPage(page, preset, path) {
  const [heading, ...links] = CHOICES[path];
  assert.equal(page.element("chooser").hidden, false);
  assert.equal(page.element("example").value, preset);
  assert.equal(page.element("expected").textContent, path);
  assert.equal(page.element("verdict").textContent, heading);
  const prompt = page.element("prompt").textContent;
  assert.match(prompt, /primitive_choose_worker/);
  assert.match(prompt, /choose_worker_placement/);
  const facts = JSON.parse(prompt.split("\n\n")[1]);
  assert.equal(Object.keys(facts).length, 7);
  assert.equal(page.element("terminal").textContent, `printf '%s\\n' '${JSON.stringify(facts)}' | ${CLI} --where`);
  assert.equal(page.element("compare-local").hidden, path !== "compare_hosted");
  const local = path === "local_worker" && facts.calculation === "standalone_typescript";
  const compare = path === "compare_hosted";
  assert.equal(page.element("local-function").hidden, !local && !compare);
  assert.equal(page.element("report-zip").hidden, !local);
  assert.equal(page.element("report-connect").hidden, !local);
  assert.equal(page.element("report-disk").hidden, !compare);
  assert.equal(page.element("report-checks").hidden, !compare);
  assert.equal(page.element("report-compare").hidden, !compare);
  assert.equal(page.element("workspace-worker").hidden, !local && !compare);
  assert.equal(page.element("workspace-compare").hidden, !compare);
  assert.equal(page.element("workspace-route").hidden, !local);
  assert.equal(prompt.includes(WORKSPACE), compare);
  assert.equal(page.element("input-check").hidden, !compare);
  assert.equal(page.element("entry-check").hidden, !compare);
  assert.equal(prompt.includes("--check-entry"), compare);
  if (path === "database_queue" && facts.calculation === "other" && facts.jobSize !== "large") {
    links.unshift("postgres-query");
  }
  assert.equal(page.element("postgres-setup").hidden, path !== "database_queue");
  if (path === "database_queue") assert.match(page.element("check").textContent, /original owner, ID and input before setup/);
  assert.equal(page.element("drizzle-worker").hidden, path !== "database_queue");
  assert.equal(page.element("drizzle-pg-boss").hidden, path !== "existing_queue");
  assert.equal(page.element("csv-import").hidden, path !== "local_worker");
  assert.equal(page.element("summary").textContent, heading);
  for (const id of CONDITIONAL_LINKS) assert.match(page.element(id).href, /^https:\/\//);
  assert.deepEqual(CONDITIONAL_LINKS.filter(id => !page.element(id).hidden), links);
}

const LAMBDA_SOURCE = "https://github.com/primitivesystemsdev/examples/blob/f91d82dc49c53a02f836486612ca219be9c599cc/examples/lambda-forecast/README.md";
const LAMBDA_ZIP = "https://github.com/primitivesystemsdev/examples/releases/download/lambda-forecast-f91d82dc/lambda-forecast.zip";
const LAMBDA_SHA = "ee94d211a4cff3eb3eceb2d15636f1b58abf35789eff95734920e4994bc3c314";
const LAMBDA_FACTS = {
  existingQueueMeetsDeadline: false,
  mayRunInRequest: false,
  mayRunInBrowser: false,
  sharedPrivateDisk: false,
  calculation: "standalone_typescript",
  jobSize: "small",
  data: "non_sensitive",
};

// This preset has the stateless facts but replaces the generic comparison.
function expectLambda(page) {
  assert.equal(page.element("chooser").hidden, false);
  assert.equal(page.element("example").value, "lambda");
  assert.equal(page.element("expected").textContent, "compare_hosted");
  assert.match(page.element("check").textContent, /^Missing a reply\?.*original owner with GET \/reports\/\{id\}\. Never repeat the POST\. Stop on.*409 unknown\./);
  assert.equal(page.element("lambda-trial").hidden, false);
  assert.equal(page.element("lambda-sha").textContent, LAMBDA_SHA);
  assert.equal(page.element("guide").href, LAMBDA_SOURCE);
  for (const id of ["input-check", "entry-check", "local-function", "compare-local", "workspace-worker", ...CONDITIONAL_LINKS]) {
    assert.equal(page.element(id).hidden, true, id);
  }
  assert.equal(page.element("terminal").textContent, `printf '%s\\n' '${JSON.stringify(LAMBDA_FACTS)}' | ${CLI} --where`);
  assert.deepEqual(JSON.parse(page.element("prompt").textContent.split("\n\n")[1]), LAMBDA_FACTS);
}

function expectNoLambda(page) {
  assert.equal(page.element("lambda-trial").hidden, true);
  assert.equal(page.element("lambda-sha").textContent, "");
  assert.notEqual(page.element("guide").href, LAMBDA_SOURCE);
  for (const id of ["reason", "check", "guide", "prompt", "terminal"]) {
    assert.doesNotMatch(page.element(id).textContent, /lambda|API Gateway|409|379/i, id);
  }
}

test("the Lambda trial starts hidden and matches the pinned CLI example", () => {
  assert.equal(buildElements().get("lambda-trial").hidden, true);
  const details = html.match(/<details id="lambda-trial" hidden>(.*?)<\/details>/s)?.[1];
  assert.ok(details);
  assert.deepEqual([...details.matchAll(/href="([^"]+)"/g)].map(([, href]) => href), [LAMBDA_SOURCE, LAMBDA_ZIP]);
  const pinned = read("../../examples/worker-planner/placement-example.mjs");
  for (const pin of [LAMBDA_SOURCE, LAMBDA_ZIP, LAMBDA_SHA, "379 stockouts"]) assert.ok(pinned.includes(pin), pin);
  assert.match(details, /No AWS account, credentials or deployment.*Get approval before downloading.*379 stockouts/s);
  assert.doesNotMatch(details, /npx|npm ci|node --test|first-worker/);
});

test("the Lambda link survives a reload and clears when the preset changes", async (t) => {
  const page = await openBuiltPage(t, { hash: "#lambda" });
  expectLambda(page);
  await page.reload();
  expectLambda(page);
  for (const [preset, path] of Object.entries(PRESETS)) {
    page.goTo(`#${preset}`);
    expectPage(page, preset, path);
    expectNoLambda(page);
    page.goTo("#lambda");
    expectLambda(page);
  }
  page.goTo("#unknown");
  expectLambda(page);
  // Choosing "My own answers" keeps the facts but not the Lambda steps.
  page.select("example", "custom");
  expectPage(page, "custom", "compare_hosted");
  expectNoLambda(page);
  assert.equal(page.location.hash, "");
  page.select("example", "lambda");
  expectLambda(page);
  assert.equal(page.location.hash, "#lambda");
});

test("editing any answer clears the Lambda steps and an existing queue wins", async (t) => {
  const page = await openBuiltPage(t);
  for (const [field, value, path] of [
    ["existingQueueMeetsDeadline", "true", "existing_queue"],
    ["mayRunInRequest", "true", "inline"],
    ["mayRunInBrowser", "true", "browser"],
    ["sharedPrivateDisk", "true", "local_worker"],
    ["calculation", "other", "database_queue"],
    ["jobSize", "large", "database_queue"],
    ["data", "sensitive", "database_queue"],
  ]) {
    page.goTo("#lambda");
    expectLambda(page);
    page.select(field, value);
    expectPage(page, "custom", path);
    expectNoLambda(page);
    assert.equal(page.location.hash, "", field);
    // Restoring the same facts gives the generic comparison.
    page.select(field, String(LAMBDA_FACTS[field]));
    expectPage(page, "custom", "compare_hosted");
    expectNoLambda(page);
  }
});

test("the Lambda prompt checks first, asks before a download and never outlives an edit", async (t) => {
  const clipboard = fakeClipboard();
  const page = await openBuiltPage(t, { hash: "#lambda", clipboard });
  const status = page.element("copy-status");
  const prompt = page.element("prompt").textContent;
  assert.match(prompt, /^Help me.*Do not run commands, download files, send requests or read project files without my permission\./);
  assert.deepEqual(prompt.match(/https?:\/\/\S+/g), [LAMBDA_ZIP, LAMBDA_SOURCE]);
  const steps = ["GET /reports/{id}", "Never repeat the POST", "409 unknown", "Ask for permission before downloading", LAMBDA_ZIP, LAMBDA_SHA, "379 stockouts"]
    .map(text => prompt.indexOf(text));
  assert.ok(!steps.includes(-1));
  assert.deepEqual(steps, [...steps].sort((a, b) => a - b));
  assert.doesNotMatch(prompt, /npx|npm ci|node --test/);
  const prose = prompt.replace(prompt.split("\n\n")[1], "").replace(/https?:\/\/\S+/g, "");
  assert.doesNotMatch(prose, /[:;]/);

  await page.copy();
  assert.equal(clipboard.writes[0].text, prompt);
  clipboard.writes[0].resolve();
  await nextTurn();
  assert.match(status.textContent, /^Prompt copied\./);
  page.select("data", "unknown");
  expectNoLambda(page);
  assert.equal(status.textContent, "");

  // The same facts under another preset still count as a changed prompt.
  page.goTo("#lambda");
  await page.copy();
  page.goTo("#stateless");
  clipboard.writes[1].resolve();
  await nextTurn();
  assert.match(status.textContent, /^Your answers changed during the copy\./);
});

test("the CSV import handoff separates saved, committed, retried and continued work", () => {
  const details = html.match(/<details id="csv-import" hidden>(.*?)<\/details>/s)?.[1];
  assert.ok(details);
  const main = "https://github.com/primitivesystemsdev/examples/blob/main/examples/";
  assert.deepEqual([...details.matchAll(/href="([^"]+)"/g)].map(([, href]) => href), [
    `${main}csv-import-worker/stream/README.md#stop-after-500-invoices`,
    `${main}own-function/sv/README.md#import-an-invoice-csv`,
  ]);
  // The handoff names one section and links to another. Both must exist.
  assert.match(read("../../examples/csv-import-worker/stream/README.md"), /^## Stop after 500 invoices$/m);
  assert.match(read("../../examples/own-function/sv/README.md"), /^## Import an invoice CSV$/m);

  const text = details.replace(/<[^>]+>/g, "");
  assert.match(text, /Already saved the upload.*original ID.*1,001 invoices/s);
  assert.match(text, /node stream\/import\.mjs check demo.*partial and 500 rows/);
  assert.match(text, /one machine with a private disk/);
  assert.match(text, /pending.*partial.*commit can be ahead.*imported/);
  assert.match(text, /april:0:500.*work --once.*invoice 501.*its own approval/);
  assert.doesNotMatch(details, /<pre>|npx|npm|@primitivesystemsdev|\d+\.\d+\.\d+/);

  const outside = html.replace(details, () => "");
  for (const path of ["csv-import-worker", "own-function/sv"]) assert.ok(!outside.includes(path), path);
});

test("Cherry Studio previews the displayed command without sending the chooser answers", async (t) => {
  const build = fileURLToPath(new URL("build.mjs", import.meta.url));
  const source = execFileSync(process.execPath, [build], { encoding: "utf8" });
  const page = await openPage(t, { hash: "#orders", source });
  const url = new URL(page.element("cherry-preview").href);
  assert.equal(url.href.split("?")[0], "cherrystudio://mcp/install");
  assert.deepEqual([...url.searchParams.keys()], ["servers"]);
  const config = JSON.parse(Buffer.from(url.searchParams.get("servers"), "base64").toString("utf8"));
  assert.deepEqual(config, JSON.parse(source.match(/<pre id="cherry-config"[^>]*>(.*?)<\/pre>/s)[1]));
  assert.deepEqual(Object.keys(config), ["mcpServers"]);
  assert.deepEqual(Object.keys(config.mcpServers), ["primitive-worker-planner"]);
  assert.deepEqual(config.mcpServers["primitive-worker-planner"], {
    type: "stdio", command: "npm", args: [
      "exec", "--workspaces=false", "--ignore-scripts", "--engine-strict", "--yes",
      "--package=@primitivesystemsdev/first-worker@0.67.0", "--", "primitive-first-worker", "--mcp",
    ],
  });
  for (const preset of ["orders", "private"]) {
    page.goTo(`#${preset}`);
    assert.equal(page.element("cherry-disk").hidden, false);
    const facts = JSON.parse(page.element("cherry-prompt").textContent.split("\n")[1]);
    assert.deepEqual(facts, JSON.parse(page.element("prompt").textContent.split("\n\n")[1]));
    assert.equal(choose(facts).path, "database_queue");
    assert.equal(choose({ ...facts, sharedPrivateDisk: true }).path, "local_worker");
    assert.equal(page.element("cherry-preview").href, url.href);
  }
  page.select("sharedPrivateDisk", "true");
  assert.equal(page.element("cherry-disk").hidden, true);
  assert.equal(page.element("cherry-prompt").textContent, "");
});

test("the built page offers the CSV import only for a local worker", async (t) => {
  assert.equal(buildElements().get("csv-import").hidden, true);
  const page = await openBuiltPage(t, { hash: "#orders" });
  const handoff = page.element("csv-import");
  expectPage(page, "orders", "database_queue");
  assert.equal(handoff.hidden, true);
  // Size, data and code type don't change a local placement.
  for (const [field, value] of [
    ["sharedPrivateDisk", "true"],
    ["jobSize", "large"],
    ["data", "unknown"],
    ["calculation", "standalone_typescript"],
  ]) {
    page.select(field, value);
    expectPage(page, "custom", "local_worker");
    assert.equal(handoff.hidden, false, field);
  }
  // A shared disk alone isn't enough when another placement wins.
  for (const [field, value, path] of [
    ["existingQueueMeetsDeadline", "true", "existing_queue"],
    ["mayRunInRequest", "true", "inline"],
    ["mayRunInBrowser", "true", "browser"],
    ["sharedPrivateDisk", "false", "compare_hosted"],
  ]) {
    page.goTo("#report");
    assert.equal(handoff.hidden, false, field);
    page.select(field, value);
    expectPage(page, "custom", path);
    assert.equal(handoff.hidden, true, field);
  }
});

test("each preset shows its own choice and survives a reload", async (t) => {
  const page = await openPage(t);
  expectPage(page, "report", "local_worker");
  for (const [preset, path] of Object.entries(PRESETS)) {
    page.select("example", preset);
    expectPage(page, preset, path);
    assert.equal(page.location.hash, `#${preset}`);
    await page.reload();
    expectPage(page, preset, path);
  }
});

test("the built page gives each path its own plan, check and guide", async (t) => {
  const plans = {
    existing_queue: [/queue as it runs today/, /finished after the worker restarted/],
    inline: [/keep this work in the request/, /time both requests/],
    browser: [/one Web Worker/, /after reopening the page/],
    local_worker: [/separate worker process/, /original ID and owner after the app restarts/],
    database_queue: [/claims jobs from the project’s database/, /second test account must be refused/],
    compare_hosted: [/comparison that stays on this machine/, /outputs must match/],
  };
  const page = await openBuiltPage(t);
  const seen = new Set();
  for (const [preset, path] of Object.entries(PRESETS)) {
    page.select("example", preset);
    expectPage(page, preset, path);
    seen.add(path);
    const prompt = page.element("prompt").textContent;
    const [, json] = prompt.split("\n\n");
    const { reason, nextCheck, guide } = choose(JSON.parse(json));
    assert.ok(prompt.includes(`suggests ${path}. ${reason}`), path);
    assert.ok(prompt.includes(nextCheck), path);
    const guides = [guide];
    if (preset === "orders") guides.push(QUERY);
    if (preset === "stateless") guides.push(WORKSPACE);
    assert.deepEqual(prompt.match(/https?:\/\/\S+/g), guides, path);
    assert.match(prompt, /Use synthetic input only/);
    assert.match(prompt, /Ask before making changes, installing anything or sending data elsewhere\./);
    assert.doesNotMatch(prompt.replace(json, "").replace(guide, "").replace(QUERY, "").replace(WORKSPACE, ""), /[:;]/, path);
    for (const [other, patterns] of Object.entries(plans)) {
      for (const pattern of patterns) assert.equal(pattern.test(prompt), other === path, `${path} ${pattern}`);
    }
    // Recovery must come before a check that saves a request.
    const recovery = prompt.indexOf("Never submit it again to find out.");
    if (["inline", "browser"].includes(path)) assert.equal(recovery, -1, path);
    else assert.ok(recovery !== -1 && recovery < prompt.indexOf(nextCheck), path);
  }
  assert.deepEqual([...seen].sort(), Object.keys(plans).sort());
});

test("a labeled copy button and status precede the keyboard-accessible prompt", () => {
  assert.match(html, /<button id="copy-prompt" type="button">Copy prompt<\/button>\s*<span id="copy-status" role="status"><\/span>\s*<\/div>\s*<pre id="prompt" tabindex="0"><\/pre>/);
});

test("the built page copies the current prompt and clears old success", async (t) => {
  const clipboard = fakeClipboard();
  const page = await openBuiltPage(t, { clipboard });
  const status = page.element("copy-status");
  assert.equal(page.element("copy-prompt").disabled, false);
  assert.equal(status.textContent, "");
  page.select("sharedPrivateDisk", "false");
  expectPage(page, "custom", "compare_hosted");
  assert.equal(clipboard.writes.length, 0);

  await page.copy();
  assert.equal(clipboard.writes.length, 1);
  assert.equal(clipboard.writes[0].text, page.element("prompt").textContent);
  assert.equal(status.textContent, "Copying the prompt.");
  clipboard.writes[0].resolve();
  await nextTurn();
  assert.match(status.textContent, /^Prompt copied\./);

  // Old success must clear on a new path and on new facts for the same path.
  page.select("data", "sensitive");
  expectPage(page, "custom", "database_queue");
  assert.equal(status.textContent, "");
  await page.copy();
  clipboard.writes[1].resolve();
  await nextTurn();
  assert.match(status.textContent, /^Prompt copied\./);
  page.select("jobSize", "large");
  expectPage(page, "custom", "database_queue");
  assert.equal(status.textContent, "");
  assert.deepEqual(clipboard.reads, []);
});

test("a changed answer or second click during a copy never shows false success", async (t) => {
  const clipboard = fakeClipboard();
  const page = await openBuiltPage(t, { clipboard });
  const status = page.element("copy-status");
  await page.copy();
  page.select("example", "private");
  await page.copy();
  assert.equal(clipboard.writes.length, 1);
  assert.match(status.textContent, /^Still copying\./);
  clipboard.writes[0].resolve();
  await nextTurn();
  assert.match(status.textContent, /^Your answers changed during the copy\./);

  await page.copy();
  assert.equal(clipboard.writes[1].text, page.element("prompt").textContent);
  assert.notEqual(clipboard.writes[1].text, clipboard.writes[0].text);
  clipboard.writes[1].resolve();
  await nextTurn();
  assert.match(status.textContent, /^Prompt copied\./);
  assert.deepEqual(clipboard.reads, []);
});

test("a failed copy keeps the prompt selectable and allows another try", async (t) => {
  const clipboard = fakeClipboard();
  const page = await openBuiltPage(t, { clipboard });
  const status = page.element("copy-status");
  const prompt = page.element("prompt").textContent;
  await page.copy();
  clipboard.writes[0].reject(new Error("Denied"));
  await nextTurn();
  assert.equal(status.textContent, "Couldn’t copy the prompt. Select the prompt below and copy it.");
  assert.equal(page.element("prompt").textContent, prompt);
  assert.equal(page.element("copy-prompt").disabled, false);

  await page.copy();
  clipboard.writes[1].resolve();
  await nextTurn();
  assert.match(status.textContent, /^Prompt copied\./);
  assert.deepEqual(clipboard.reads, []);
});

test("a copied local setup is marked stale for a new placement or private data", async t => {
  assert.equal(buildElements().get("stale-copy").hidden, true);
  // The warning shares the suggestion's live region, so both are announced together.
  assert.match(html, /<div role="status" aria-atomic="true">\s*<h2 id="verdict"[^>]*><\/h2>\s*<p id="reason"><\/p>\s*<p id="stale-copy" hidden><strong>Your last copied prompt is out of date\.<\/strong>[^<]*Copy a prompt again before you paste\.<\/p>/);
  const clipboard = fakeClipboard();
  const page = await openBuiltPage(t, { clipboard });
  const warning = page.element("stale-copy");
  page.goTo("#private");
  assert.equal(warning.hidden, true, "nothing copied yet");
  page.goTo("#report");
  await page.copy();
  clipboard.writes[0].resolve();
  await nextTurn();
  assert.equal(warning.hidden, true);

  page.goTo("#private");
  expectPage(page, "private", "database_queue");
  assert.equal(warning.hidden, false);
  page.goTo("#report");
  assert.equal(warning.hidden, true);
  // Private data keeps this placement but still changes the prompt.
  page.select("data", "sensitive");
  expectPage(page, "custom", "local_worker");
  assert.equal(warning.hidden, false);
  page.select("data", "non_sensitive");
  assert.equal(page.element("prompt").textContent, clipboard.writes[0].text);
  assert.equal(warning.hidden, true);
  assert.deepEqual(clipboard.reads, []);
});

test("a copied prompt stays marked stale after its source is hidden", async t => {
  const clipboard = fakeClipboard();
  const page = await openBuiltPage(t, { clipboard });
  const warning = page.element("stale-copy");
  for (const [name, preset, field, value] of [
    ["function", "report", "calculation", "standalone_typescript"],
    ["python", "report", "calculation", "other"],
    ["orders", "orders", "orders-start", "next"],
  ]) {
    const show = () => {
      page.goTo(`#${preset}`);
      page.select(field, value);
    };
    show();
    page.element(`copy-${name}`).dispatchEvent(new Event("click"));
    clipboard.writes.at(-1).resolve();
    await nextTurn();
    assert.match(page.element(`${name}-status`).textContent, /^Prompt copied\./, name);
    assert.equal(warning.hidden, true, name);
    page.goTo("#queue");
    assert.equal(page.element(`${name}-prompt`).textContent, "", name);
    assert.equal(warning.hidden, false, name);
    show();
    assert.equal(warning.hidden, true, name);
  }
  assert.equal(clipboard.writes.length, 3);
  assert.deepEqual(clipboard.reads, []);
});

test("only a successful copy changes the stale warning, even when it finishes late", async t => {
  const clipboard = fakeClipboard();
  const page = await openBuiltPage(t, { clipboard });
  const warning = page.element("stale-copy");
  const settle = async (index, method) => {
    clipboard.writes[index][method](new Error("Denied"));
    await nextTurn();
  };
  await page.copy();
  await settle(0, "reject");
  page.goTo("#private");
  assert.equal(warning.hidden, true, "a failed first copy leaves nothing to warn about");

  page.goTo("#report");
  await page.copy();
  page.goTo("#private");
  assert.equal(warning.hidden, true, "the copy is still pending");
  await settle(1, "resolve");
  assert.equal(warning.hidden, false);
  await page.copy();
  await settle(2, "reject");
  assert.match(page.element("copy-status").textContent, /^Couldn’t copy/);
  assert.equal(warning.hidden, false);
  // The failed copy must not replace the earlier one.
  page.goTo("#report");
  assert.equal(warning.hidden, true);

  page.goTo("#private");
  await page.copy();
  await settle(3, "resolve");
  assert.equal(warning.hidden, true);
  page.goTo("#report");
  assert.equal(warning.hidden, false);

  // The source disappears before its copy finishes.
  page.element("copy-function").dispatchEvent(new Event("click"));
  page.goTo("#queue");
  await settle(4, "resolve");
  assert.equal(page.element("function-status").textContent, "");
  assert.equal(warning.hidden, false);
  await page.copy();
  await settle(5, "resolve");
  assert.equal(warning.hidden, true);
  page.goTo("#private");
  assert.equal(warning.hidden, false);
  await page.reload();
  assert.equal(page.element("stale-copy").hidden, true, "a reload forgets the copy");
  assert.deepEqual(clipboard.reads, []);
});

for (const [name, clipboard] of [["no clipboard", undefined], ["no writeText", {}], ["restricted access", { get writeText() { throw new Error("Unavailable"); } }]]) {
  test(`the built page falls back to manual copying with ${name}`, async (t) => {
    const page = await openBuiltPage(t, { clipboard });
    for (const [preset, path] of [["report", "local_worker"], ["short", "inline"]]) {
      page.select("example", preset);
      expectPage(page, preset, path);
      assert.equal(page.element("copy-prompt").disabled, true);
      assert.match(page.element("copy-status").textContent, /isn’t available.*Select the prompt below and copy it\./);
    }
  });
}

test("live orders have their own facts and never lead to a hosted job", async (t) => {
  const separate = {
    existingQueueMeetsDeadline: false,
    mayRunInRequest: false,
    mayRunInBrowser: false,
    sharedPrivateDisk: false,
    calculation: "standalone_typescript",
    jobSize: "small",
    data: "non_sensitive",
  };
  const page = await openPage(t, { hash: "#orders" });
  for (const [preset, facts] of [
    ["orders", { ...separate, calculation: "other", jobSize: "unknown", data: "sensitive" }],
    ["private", { ...separate, data: "sensitive" }],
    ["stateless", separate],
  ]) {
    page.goTo(`#${preset}`);
    expectPage(page, preset, PRESETS[preset]);
    assert.deepEqual(JSON.parse(page.element("prompt").textContent.split("\n\n")[1]), facts);
  }
  // Reading live rows rules out a hosted job even if the data isn't sensitive.
  page.goTo("#orders");
  page.select("jobSize", "small");
  page.select("data", "non_sensitive");
  expectPage(page, "custom", "database_queue");
});

test("a frozen statement replaces live-order advice and clears when the choice changes", async (t) => {
  const source = "https://github.com/primitivesystemsdev/examples/blob/179922de83fe779675c42fa6f5394efd6db9d132/examples/statement-pdf/hosted.md#read-a-saved-render-from-postgresql";
  const zip = "https://github.com/primitivesystemsdev/examples/releases/download/statement-pickup-179922de/statement-pickup.zip";
  const sha = "958a1f12ab3971c79b31897722a319d5238488094533a664c7e1d08727587ac6";
  const facts = { ...LAMBDA_FACTS, calculation: "other", jobSize: "unknown", data: "sensitive" };
  assert.equal(buildElements().get("statement-pickup").hidden, true);
  const page = await openBuiltPage(t, { hash: "#statement" });
  const text = id => page.element(id).textContent;
  const advice = () => [page.element("guide").href, ...["reason", "check", "guide", "prompt"].map(text)];
  const expectStatement = () => {
    assert.equal(page.element("example").value, "statement");
    assert.equal(text("expected"), "database_queue");
    assert.equal(text("terminal"), `printf '%s\\n' '${JSON.stringify(facts)}' | ${CLI} --where`);
    assert.equal(page.element("statement-pickup").hidden, false);
    assert.equal(text("statement-sha"), sha);
    assert.equal(page.element("guide").href, source);
    for (const id of ["postgres-setup", "drizzle-worker", "cherry-disk", "lambda-trial", ...CONDITIONAL_LINKS]) {
      assert.equal(page.element(id).hidden, true, id);
    }
    const prompt = text("prompt");
    assert.deepEqual(JSON.parse(prompt.split("\n\n")[1]), facts);
    assert.deepEqual(prompt.match(/https?:\/\/\S+/g), [source, zip]);
    assert.ok(prompt.includes(sha));
    // The shared next check also offers a live query, which would change the statement.
    assert.ok(!prompt.includes(choose(facts).nextCheck));
    assert.match(prompt, /Do not query live billing rows, recalculate/);
    for (const copy of [text("check"), prompt]) {
      assert.match(copy, /original owner, account, revision and existing receipt.*Stop if any are missing\. Never resubmit\..*check access/is);
    }
  };
  const expectCleared = () => {
    assert.equal(page.element("statement-pickup").hidden, true);
    assert.equal(text("statement-sha"), "");
    assert.ok(!advice().join("\n").includes("statement-pickup"));
    assert.notEqual(page.element("guide").href, source);
  };

  expectStatement();
  for (const preset of [...Object.keys(PRESETS), "lambda"]) {
    page.goTo(`#${preset}`);
    expectCleared();
    const before = advice();
    page.select("example", "statement");
    expectStatement();
    assert.equal(page.location.hash, "#statement");
    page.goTo(`#${preset}`);
    assert.deepEqual(advice(), before, preset);
  }
  // Both edits keep the database queue, so only the preset name can clear the steps.
  for (const [field, value] of [["example", "custom"], ["data", "unknown"]]) {
    page.goTo("#statement");
    expectStatement();
    page.select(field, value);
    expectPage(page, "custom", "database_queue");
    expectCleared();
    assert.equal(page.location.hash, "");
  }
});

test("the built page offers a custom query only for a suitable live report", async (t) => {
  assert.equal(buildElements().get("postgres-query").hidden, true);
  const page = await openBuiltPage(t, { hash: "#orders" });
  const link = page.element("postgres-query");
  const prompt = () => page.element("prompt").textContent;
  assert.match(prompt(), /Never submit.*read-only TypeScript query.*64 KiB.*#bring-your-own-postgresql-query/s);
  assert.match(page.element("check").textContent, /original owner, ID and input.*same primary.*64 KiB/);
  assert.equal(link.href, QUERY);
  assert.equal(link.hidden, false);
  assert.equal(page.element("postgres").href, DEMO);
  for (const [field, value] of [
    ["existingQueueMeetsDeadline", "true"],
    ["mayRunInRequest", "true"],
    ["mayRunInBrowser", "true"],
    ["sharedPrivateDisk", "true"],
    ["calculation", "standalone_typescript"],
    ["jobSize", "large"],
  ]) {
    page.goTo("#orders");
    page.select(field, value);
    assert.equal(link.hidden, true, field);
    assert.ok(!prompt().includes(QUERY), field);
  }
  page.select("jobSize", "small");
  page.select("data", "unknown");
  assert.equal(link.hidden, false);
  assert.ok(prompt().includes(QUERY));
  assert.equal(page.element("expected").textContent, "database_queue");
});

test("recovery precedes the sample installers and both PostgreSQL guides work without JS", () => {
  const setup = html.match(/<details id="postgres-setup" hidden>(.*?)<\/details>/s)[1];
  assert.match(setup, /Skip setup\..*original ID and input.*<label for="orders-start">Sample orders report<\/label>.*<pre tabindex="0">/s);
  const live = setup.match(/<p><strong>Live query[?]<\/strong>(.*?)<\/p>/s)?.[1];
  assert.ok(live);
  const report = "https://github.com/primitivesystemsdev/examples/blob/e352d0f269801f62aea912197b6a0ac2bc9169f5/examples/postgres-report/README.md";
  assert.deepEqual([...live.matchAll(/href="([^"]+)"/g)].map(m => m[1]), [
    report + "#check-the-request", report + "#use-your-own-tables",
  ]);
  assert.match(live, /--bills.*--report.*confirm\(pool, { owner, id, input }\).*server\/queue\.mjs/s);
  assert.doesNotMatch(live, /POST|--init|submit|--once/);
  assert.match(setup, /Live query.*Sample orders.*POST \/reports\/requests\/confirm/s);
  assert.ok(html.indexOf('id="postgres-setup"') < html.indexOf('<p class="next">'));
  for (const id of ["orders-start", "orders-plan"]) {
    assert.ok(setup.includes(`<label for="${id}">`));
    assert.ok(setup.indexOf(`for="${id}"`) < setup.indexOf(`<select id="${id}"`));
  }
  const notes = html.match(/<section class="notes".*?<noscript>(.*?)<\/noscript>/s)[1];
  assert.deepEqual([...notes.matchAll(/href="([^"]+)"/g)].map(match => match[1]), [QUERY, DEMO]);
  assert.match(notes, /skip setup.*own TypeScript query.*sample orders/s);
  assert.doesNotMatch(notes, /<pre>|--init/);
});

test("changed answers show the PostgreSQL demo only for a database queue", async (t) => {
  const page = await openPage(t, { hash: "#stateless" });
  expectPage(page, "stateless", "compare_hosted");
  assert.equal(page.element("postgres").href, DEMO);
  for (const [field, value, path] of [
    ["data", "unknown", "database_queue"],
    ["existingQueueMeetsDeadline", "true", "existing_queue"],
    ["existingQueueMeetsDeadline", "false", "database_queue"],
    ["sharedPrivateDisk", "true", "local_worker"],
  ]) {
    page.select(field, value);
    expectPage(page, "custom", path);
    assert.equal(page.location.hash, "");
  }
  await page.reload();
  expectPage(page, "report", "local_worker");
});

test("links change the preset and unknown ones are ignored", async (t) => {
  const page = await openPage(t, { hash: "#unknown" });
  expectPage(page, "report", "local_worker");
  page.goTo("#private");
  expectPage(page, "private", "database_queue");
  page.goTo("#unknown");
  expectPage(page, "private", "database_queue");
  page.goTo("#queue");
  expectPage(page, "queue", "existing_queue");
});

test("choices still work without the History API", async (t) => {
  const page = await openPage(t, { replaceState() { throw new Error("Unavailable"); } });
  page.select("example", "private");
  expectPage(page, "private", "database_queue");
  page.select("data", "non_sensitive");
  expectPage(page, "custom", "compare_hosted");
});

test("the input check and bounded comparison follow the hosted choice immediately", async (t) => {
  assert.equal(buildElements().get("input-check").hidden, true);
  const details = html.match(/<details id="input-check" hidden>(.*?)<\/details>/s)[1];
  assert.match(details, /1800000000000.*trusted empty directory.*get approval.*id="input-command" tabindex="0"/s);
  assert.ok(details.includes('<code>{"mode":"input-only","ok":true,"inputEnvelope":null}</code>'));
  assert.match(details, /doesn’t run your function, test hosting or approve spending/);
  assert.doesNotMatch(details, /<input|<textarea|<select/);
  assert.ok(html.indexOf('id="check"') < html.indexOf('id="input-check"'));

  const command = `printf '%s\\n' '{"units":[3,5]}' | ${COMPARE_CLI} --check-stage-input`;
  const bounded = /one small synthetic input and one local run of each version\. Do not download anything for it by default\./;
  const page = await openBuiltPage(t);
  const text = id => page.element(id).textContent;
  const expectInputCheck = shown => {
    assert.equal(page.element("input-check").hidden, !shown);
    assert.equal(text("input-command"), shown ? command : "");
    assert.equal(bounded.test(text("prompt")), shown);
    assert.equal(/^Unsure if an approval, save or submission.*as its owner\. Don’t retry it\..*input check/.test(text("check")), shown);
    assert.doesNotMatch(text("prompt"), /--check-stage-input/);
  };
  expectInputCheck(false);
  for (const [field, value, path] of [
    ["sharedPrivateDisk", "true", "local_worker"],
    ["data", "sensitive", "database_queue"],
    ["existingQueueMeetsDeadline", "true", "existing_queue"],
  ]) {
    page.goTo("#stateless");
    expectInputCheck(true);
    assert.ok(text("prompt").search(/uncertain approval or submission/) < text("prompt").search(bounded));
    page.select(field, value);
    expectPage(page, "custom", path);
    expectInputCheck(false);
  }
  page.goTo("#lambda");
  expectInputCheck(false);
  page.select("example", "custom");
  expectInputCheck(true);
});

test("an eligible comparison starts with the same file-only check on screen and in the prompt", async (t) => {
  const details = html.match(/<details id="entry-check" hidden>(.*?)<\/details>/s)[1];
  assert.match(details, /original local request.*Never submit again.*id="entry-command" tabindex="0".*saved source digest.*--name v2/s);
  assert.match(details, /Static ESM link passed.*Stop on error.*callable.*review and approval/s);
  assert.doesNotMatch(details, /<input|<textarea|--init|--run-trusted|--stage-job/);
  const page = await openBuiltPage(t, { hash: "#stateless" });
  const command = `${COMPARE_CLI} --check-entry './src/report.mts#buildReport'`;
  const prompt = page.element("prompt").textContent;
  assert.equal(page.element("entry-command").textContent, command);
  assert.equal(prompt.split("--check-entry").length, 2);
  assert.ok(prompt.indexOf(command) < prompt.indexOf("Show how to time both versions."));
  assert.ok(prompt.includes(command));
  assert.match(prompt, /Do not run commands, read project files or ask for source code/);
  const recovery = prompt.indexOf("Never submit it again");
  assert.ok(recovery >= 0 && recovery < prompt.indexOf(command));
  page.select("report-limit", "180");
  assert.equal(page.element("entry-command").textContent, command);
  page.select("data", "sensitive");
  expectPage(page, "custom", "database_queue");
  assert.equal(page.element("entry-command").textContent, "");
});

test("the Python trial links recovery first and copies only the eligible seven facts and selector", async t => {
  const guide = "https://github.com/primitivesystemsdev/examples/blob/main/python/own_calculation/README.md";
  const source = guide + "#start-with-the-source-zip";
  const zip = "https://primitivesystemsdev.github.io/examples/trials/e458b07f4e7c/python-calculation-trial.zip";
  const sha = "e458b07f4e7c566346feae36a3af7cbdaecb4ab89567d66fd150190e8aaa477f";
  const details = html.match(/<details id="python-trial" hidden>(.*?)<\/details>/s)?.[1];
  assert.ok(details);
  assert.deepEqual([...details.matchAll(/href="([^"]+)"/g)].map(([, href]) => href),
    [guide + "#check-the-receipt", source, zip]);
  assert.match(details, /Already started, or unsure\?.*Skip setup.*Never extract or run again.*New work\?/s);

  const clipboard = fakeClipboard();
  const page = await openBuiltPage(t, { hash: "#report", clipboard });
  assert.equal(page.element("python-trial").hidden, true);
  page.select("calculation", "other");
  expectPage(page, "custom", "local_worker");
  assert.equal(page.location.hash, "");
  assert.equal(page.element("python-trial").hidden, false);
  assert.equal(page.element("python-sha").textContent, sha);
  assert.equal(page.element("function-check").hidden, true);
  assert.equal(page.element("function-prompt").textContent, "");
  const prompt = page.element("python-prompt").textContent;
  const facts = { ...LAMBDA_FACTS, sharedPrivateDisk: true, calculation: "other" };
  assert.deepEqual(JSON.parse(page.element("prompt").textContent.split("\n\n")[1]), facts);
  assert.doesNotMatch(page.element("prompt").textContent, /python_function/);
  assert.deepEqual(prompt.split("\n").filter(line => line.startsWith("{")).map(line => JSON.parse(line)),
    [{ ...facts, exampleFor: "python_function" }]);
  assert.match(prompt, /may already have started.*make no call.*read-only check.*stop.*For new work.*choose_worker_placement/s);
  const { version } = JSON.parse(read("../../examples/worker-planner/package.json"));
  const supported = prompt.split("\n").find(line => line.includes("The connection details show version"));
  assert.ok(supported?.match(/\d+\.\d+\.\d+/g)?.includes(version), `Python prompt must accept Worker Planner ${version}`);
  assert.match(prompt, /version 1\.13\.0, 1\.12\.0, 1\.11\.2 or 1\.11\.1.*lists python_function under exampleFor.*make no call.*call it once.*Expect local_worker/s);
  assert.deepEqual(prompt.match(/https?:\/\/\S+/g), [source, zip]);
  assert.ok(prompt.endsWith(sha));
  const button = page.element("copy-python");
  assert.equal(button.disabled, false);
  button.dispatchEvent(new Event("click"));
  assert.equal(clipboard.writes[0].text, prompt);
  clipboard.writes[0].resolve();
  await nextTurn();
  assert.match(page.element("python-status").textContent, /^Prompt copied/);
  page.select("data", "sensitive");
  assert.equal(page.element("python-status").textContent, "");
});

test("the Python trial clears on ineligible answers and a pending copy cannot revive it", async t => {
  const clipboard = fakeClipboard();
  const page = await openBuiltPage(t, { clipboard });
  const cleared = () => {
    assert.equal(page.element("python-trial").hidden, true);
    assert.equal(page.element("python-prompt").textContent, "");
    assert.equal(page.element("python-sha").textContent, "");
    assert.equal(page.element("python-status").textContent, "");
    assert.equal(page.element("copy-python").disabled, true);
  };
  page.select("calculation", "other");
  const prompt = page.element("python-prompt").textContent;
  assert.match(prompt, /python_function/);
  for (const [field, value, path] of [
    ["calculation", "standalone_typescript", "local_worker"],
    ["jobSize", "large", "local_worker"], ["jobSize", "unknown", "local_worker"],
    ["data", "sensitive", "local_worker"], ["data", "unknown", "local_worker"],
    ["sharedPrivateDisk", "false", "database_queue"],
    ["mayRunInRequest", "true", "inline"], ["mayRunInBrowser", "true", "browser"],
    ["existingQueueMeetsDeadline", "true", "existing_queue"],
  ]) {
    const original = page.element(field).value;
    page.select(field, value);
    expectPage(page, "custom", path);
    cleared();
    page.select(field, original);
    assert.equal(page.element("python-prompt").textContent, prompt);
  }

  const click = () => page.element("copy-python").dispatchEvent(new Event("click"));
  click();
  page.goTo("#queue");
  expectPage(page, "queue", "existing_queue");
  cleared();
  clipboard.writes[0].resolve();
  await nextTurn();
  cleared();
  click();
  assert.equal(clipboard.writes.length, 1);
  assert.deepEqual(clipboard.reads, []);
  await page.reload();
  expectPage(page, "queue", "existing_queue");
  cleared();
});

const FUNCTION_GUIDE = "https://github.com/primitivesystemsdev/examples/blob/main/examples/worker-planner/README.md#check-a-typescript-report-you-already-have";

test("the function checklist starts hidden, puts recovery first and adds no setup", () => {
  assert.equal(buildElements().get("function-check").hidden, true);
  const details = html.match(/<details id="function-check" hidden>(.*?)<\/details>/s)?.[1];
  assert.ok(details);
  const positions = ["<summary>Take these answers to a coding agent", 'id="prompt"', 'id="function-check"', "<summary>Check in a terminal"]
    .map(text => html.indexOf(text));
  assert.ok(!positions.includes(-1));
  assert.deepEqual(positions, [...positions].sort((a, b) => a - b));
  assert.match(details, /Never submit again.*id="function-prompt" tabindex="0".*Expect <code>compare_hosted<\/code>.*example\.existingJob.*decide separately/s);
  assert.match(details, /1\.13\.0, 1\.12\.0, 1\.11\.2, 1\.11\.1, 1\.11\.0, 1\.10\.1 and 1\.10\.0 support both paths.*1\.9\.0 works only without a shared disk.*<code>local_worker<\/code> with one.*can’t confirm a version with the local checklist, make no call.*Don’t change the disk answer/s);
  assert.match(details, /local worker.*<code>--check-input<\/code>.*hosted comparison.*<code>--check-stage-input<\/code>.*1\.10\.0 and 1\.10\.1.*local job.*--check-input/s);
  assert.doesNotMatch(details, /npx|npm|--init|<input|<textarea/);
  assert.match(details, /<button id="copy-function" type="button">Copy TypeScript prompt<\/button>/);
  assert.match(details, /id="function-status" role="status"/);
  // The linked section and the selector must both exist in the planner source.
  assert.deepEqual([...details.matchAll(/href="([^"]+)"/g)].map(([, href]) => href), [FUNCTION_GUIDE]);
  assert.match(read("../../examples/worker-planner/README.md"), /^### Check a TypeScript report you already have$/m);
  assert.match(read("../../examples/worker-planner/placement-schema.mjs"), /exampleFor: z\.enum\(\[[^\]]*"typescript_function"/);
});

test("the function prompt appears only for an eligible report and clears on every other path", async (t) => {
  const page = await openBuiltPage(t);
  const text = id => page.element(id).textContent;
  const expectCleared = label => {
    assert.equal(page.element("function-check").hidden, true, label);
    assert.equal(text("function-prompt"), "", label);
  };
  const { version } = JSON.parse(read("../../examples/worker-planner/package.json"));
  const expectShown = (label, path) => {
    assert.equal(page.element("function-check").hidden, false, label);
    const supported = text("function-prompt").split("\n").find(line => line.startsWith("This checklist works"));
    assert.ok(supported?.match(/\d+\.\d+\.\d+/g)?.includes(version), `${label} must accept Worker Planner ${version}`);
    assert.equal(supported.includes("1.9.0"), path === "compare_hosted", label);
    const calls = text("function-prompt").split("\n").filter(line => line.startsWith("{"));
    assert.equal(calls.length, 1, label);
    const { exampleFor, ...facts } = JSON.parse(calls[0]);
    assert.equal(exampleFor, "typescript_function", label);
    assert.deepEqual(facts, { ...LAMBDA_FACTS, sharedPrivateDisk: path === "local_worker" }, label);
    assert.deepEqual(facts, JSON.parse(text("prompt").split("\n\n")[1]), label);
    assert.ok(text("function-prompt").includes(`Expect ${path}.`), label);
  };

  expectPage(page, "report", "local_worker");
  expectShown("initial", "local_worker");
  for (const [disk, eligiblePath, otherwise] of [
    ["false", "compare_hosted", "database_queue"],
    ["true", "local_worker", "local_worker"],
  ]) {
    page.select("sharedPrivateDisk", disk);
    expectPage(page, "custom", eligiblePath);
    expectShown("eligible", eligiblePath);
    const eligible = text("function-prompt");

    // One changed fact is enough to rule out the checklist.
    for (const [field, value, path] of [
      ["calculation", "other", otherwise],
      ["jobSize", "large", otherwise],
      ["jobSize", "unknown", otherwise],
      ["data", "sensitive", otherwise],
      ["data", "unknown", otherwise],
      ["existingQueueMeetsDeadline", "true", "existing_queue"],
      ["mayRunInRequest", "true", "inline"],
      ["mayRunInBrowser", "true", "browser"],
    ]) {
      const label = `${eligiblePath} ${field} ${value}`;
      page.select(field, value);
      expectPage(page, "custom", path);
      expectCleared(label);
      page.select(field, String(LAMBDA_FACTS[field]));
      expectPage(page, "custom", eligiblePath);
      expectShown(label, eligiblePath);
      assert.equal(text("function-prompt"), eligible, label);
    }
  }

  // Lambda and the statement have their own steps. A working queue needs no new worker.
  for (const preset of ["lambda", "statement", "queue"]) {
    page.goTo(`#${preset}`);
    expectCleared(preset);
    page.goTo("#stateless");
    expectShown("stateless", "compare_hosted");
    page.goTo(`#${preset}`);
    expectCleared(preset);
    page.goTo("#report");
    expectShown("report", "local_worker");
  }
});

test("a TypeScript prompt copied for one placement never passes for the other", async t => {
  const clipboard = fakeClipboard();
  const page = await openBuiltPage(t, { clipboard });
  const status = page.element("function-status");
  const prompt = () => page.element("function-prompt").textContent;
  const click = () => page.element("copy-function").dispatchEvent(new Event("click"));
  const settle = async index => {
    clipboard.writes[index].resolve();
    await nextTurn();
  };
  const local = prompt();
  click();
  page.select("sharedPrivateDisk", "false");
  await settle(0);
  assert.equal(clipboard.writes[0].text, local);
  assert.match(status.textContent, /^Your answers changed during the copy\./);

  click();
  assert.equal(clipboard.writes[1].text, prompt());
  assert.notEqual(clipboard.writes[1].text, local);
  await settle(1);
  assert.match(status.textContent, /^Prompt copied\./);
  page.select("sharedPrivateDisk", "true");
  assert.equal(status.textContent, "");
  assert.equal(prompt(), local);

  // The placement stays local, but sensitive data rules out the checklist.
  click();
  page.select("data", "sensitive");
  expectPage(page, "custom", "local_worker");
  await settle(2);
  assert.equal(status.textContent, "");
  assert.equal(page.element("copy-function").disabled, true);
  click();
  assert.equal(clipboard.writes.length, 3);
  assert.deepEqual(clipboard.reads, []);
});

test("copying a TypeScript plan cannot race the general prompt or reuse hidden facts", async t => {
  const clipboard = fakeClipboard();
  const page = await openBuiltPage(t, { hash: "#stateless", clipboard });
  const button = page.element("copy-function");
  const status = page.element("function-status");
  const click = () => button.dispatchEvent(new Event("click"));
  assert.equal(button.disabled, false);
  click();
  await page.copy();
  assert.equal(clipboard.writes.length, 1);
  assert.equal(clipboard.writes[0].text, page.element("function-prompt").textContent);
  assert.match(page.element("copy-status").textContent, /^Still copying/);
  clipboard.writes[0].resolve();
  await nextTurn();
  assert.match(status.textContent, /^Prompt copied/);
  assert.equal(page.element("copy-status").textContent, "");
  await page.copy();
  assert.equal(status.textContent, "");
  click();
  assert.match(status.textContent, /^Still copying/);
  clipboard.writes[1].resolve();
  await nextTurn();
  assert.equal(status.textContent, "");
  click();
  clipboard.writes[2].reject(new Error("Denied"));
  await nextTurn();
  assert.match(status.textContent, /Select the prompt/);
  click();
  page.select("example", "private");
  assert.equal(button.disabled, true);
  clipboard.writes[3].resolve();
  await nextTurn();
  assert.equal(status.textContent, "");
  click();
  assert.equal(clipboard.writes.length, 4);
  assert.deepEqual(clipboard.reads, []);
});

test("the TypeScript text is selectable if the clipboard is unavailable", async t => {
  const page = await openBuiltPage(t, { hash: "#stateless" });
  assert.equal(page.element("copy-function").disabled, true);
  assert.match(page.element("function-status").textContent, /Select the prompt/);
  assert.match(page.element("function-prompt").textContent, /typescript_function/);
});

test("the function prompt checks the selector, asks for one call and leaves the general prompt alone", async (t) => {
  const clipboard = fakeClipboard();
  const page = await openBuiltPage(t, { hash: "#stateless", clipboard });
  const prompt = page.element("function-prompt").textContent;
  const call = prompt.split("\n").find(line => line.startsWith("{"));
  const steps = [
    "Do not read files, run commands",
    "may already have been saved, approved or submitted",
    "Never submit again",
    "lists typescript_function under exampleFor",
    "make no call",
    "call choose_worker_placement once",
    call,
    "Expect compare_hosted",
    "If path differs or example is missing, say so and stop without a second call",
    "separate decision",
    FUNCTION_GUIDE,
  ].map(text => prompt.indexOf(text));
  assert.ok(!steps.includes(-1));
  assert.deepEqual(steps, [...steps].sort((a, b) => a - b));
  assert.deepEqual(prompt.match(/https?:\/\/\S+/g), [FUNCTION_GUIDE]);
  assert.doesNotMatch(prompt, /npx|npm|--/);
  assert.doesNotMatch(prompt.replace(call, "").replace(FUNCTION_GUIDE, ""), /[:;]/);
  // The hosted check still works with 1.9.0.
  assert.match(prompt, /Worker Planner 1\.13\.0, 1\.12\.0, 1\.11\.2, 1\.11\.1, 1\.11\.0, 1\.10\.1, 1\.10\.0 or 1\.9\.0\./);
  assert.doesNotMatch(prompt, /local_worker|confirm from the connection details/);
  // The guide shows the same call.
  assert.ok(read("README.md").includes(`\n${call}\n`));

  await page.copy();
  assert.equal(clipboard.writes[0].text, page.element("prompt").textContent);
  assert.doesNotMatch(clipboard.writes[0].text, /typescript_function/);
  clipboard.writes[0].resolve();
  await nextTurn();
  assert.match(page.element("copy-status").textContent, /^Prompt copied\./);
});

test("the local function prompt checks the planner version and never switches to hosted", async (t) => {
  const page = await openBuiltPage(t, { hash: "#report" });
  const prompt = page.element("function-prompt").textContent;
  const call = prompt.split("\n").find(line => line.startsWith("{"));
  assert.deepEqual(JSON.parse(call), { ...LAMBDA_FACTS, sharedPrivateDisk: true, exampleFor: "typescript_function" });
  const steps = [
    "Do not read files, run commands, install anything or start jobs",
    "may already have been saved, approved or submitted",
    "Never submit again",
    "lists typescript_function under exampleFor",
    "If the tool or value is missing, make no call",
    "Worker Planner 1.13.0, 1.12.0, 1.11.2, 1.11.1, 1.11.0, 1.10.1 or 1.10.0.",
    "the planner is one of the listed versions",
    "If the version is different, missing or uncertain, make no call",
    "If both checks pass, call choose_worker_placement once",
    call,
    "Expect local_worker",
    "If path differs or example is missing, say so and stop without a second call",
    "For 1.10.0 or 1.10.1, skip the hosted input check in example.checkInput",
    "do not change my answers or switch to a hosted option",
    "Do not run any returned command",
    "separate decision",
    FUNCTION_GUIDE,
  ].map(text => prompt.indexOf(text));
  assert.ok(!steps.includes(-1));
  assert.deepEqual(steps, [...steps].sort((a, b) => a - b));
  assert.equal(prompt.split("call choose_worker_placement").length, 2);
  assert.deepEqual(prompt.match(/https?:\/\/\S+/g), [FUNCTION_GUIDE]);
  assert.doesNotMatch(prompt, /1\.9\.0|compare_hosted|npx|npm|--/);
  assert.doesNotMatch(prompt.replace(call, "").replace(FUNCTION_GUIDE, ""), /[:;]/);
  assert.ok(read("README.md").includes(`\n${call}\n`));
  assert.doesNotMatch(page.element("prompt").textContent, /typescript_function|1\.10\.0/);
});

test("the local comparison follows the stateless choice and keeps both limits together", async (t) => {
  assert.equal(buildElements().get("compare-local").hidden, true);
  const details = html.match(/<details id="compare-local" hidden>(.*?)<\/details>/s)?.[1];
  assert.match(details, /Next.js and TanStack Start trials accept a limit of at most 120 seconds/);
  assert.match(details, /First comparison\?.*id="stage".*Already have a copy\?.*id="return-stage".*cannot identify the original request.*If you trust the code.*id="compare"/s);
  for (const tag of ["start-offline-222ee508", "next-offline-c1dea2ef"]) {
    assert.ok(details.includes(`href="https://github.com/primitivesystemsdev/examples/releases/tag/${tag}"`));
  }
  const page = await openPage(t, { hash: "#stateless" });
  expectPage(page, "stateless", "compare_hosted");
  const terminal = page.element("terminal").textContent;
  assert.equal(page.element("report-limit").value, "120");
  for (const seconds of [180, 120]) {
    page.select("report-limit", String(seconds));
    const input = `--timeout-seconds ${seconds} < sample.json`;
    // Clear any earlier path first. Set the new one only after every step succeeds.
    const review = 'cat "$review/jobs/"* &&\nstage=$review';
    assert.equal(page.element("stage").textContent, `unset stage &&
scratch=$(mktemp -d "\${HOME:?}/bring-job.XXXXXXXX") &&
review="$scratch/review" &&
printf "%s\\n" "$review" &&
${COMPARE_CLI} --stage-job report-1 measure "$review" ${input} &&
${COMPARE_CLI} --check-stage report-1 measure "$review" ${input} &&
${review}`);
    assert.equal(page.element("return-stage").textContent, `unset stage &&
printf "Original review folder? " &&
IFS= read -r review && test -n "$review" &&
${COMPARE_CLI} --check-stage report-1 measure "$review" ${input} &&
${review}`);
    assert.equal(page.element("compare").textContent, `${COMPARE_CLI} --compare-job "\${stage:?}" ${input}`);
    assert.equal(page.location.hash, "#stateless");
    assert.equal(page.element("terminal").textContent, terminal);
  }
  // The guide shows the same commands with the default limit.
  const readme = read("README.md").replace(/^ {2}/gm, "");
  for (const id of ["stage", "return-stage", "compare"]) {
    assert.ok(readme.includes(`\n${page.element(id).textContent}\n\`\`\``), id);
  }
  page.select("jobSize", "unknown");
  expectPage(page, "custom", "database_queue");
  page.select("jobSize", "small");
  expectPage(page, "custom", "compare_hosted");
});

test("the original receipt stays available when a longer timeout rules out a new trial", async (t) => {
  const details = html.match(/<details id="compare-local" hidden>(.*?)<\/details>/s)?.[1];
  assert.ok(details.includes(`href="${TERMINAL_GUIDE}#start-with-the-local-match"`));
  assert.equal(buildElements().get("trial-review").hidden, true);
  assert.equal(buildElements().get("trial-receipt").hidden, true);
  const page = await openBuiltPage(t, { hash: "#stateless" });
  for (const limit of ["120", "180", "120"]) {
    page.select("report-limit", limit);
    assert.equal(page.element("trial-review").hidden, limit !== "120");
    assert.equal(page.element("trial-receipt").hidden, false);
    assert.equal(page.element("trial-receipt").href, `${TERMINAL_GUIDE}#read-the-original-records`);
  }
});

test("the terminal receipt comes before the CSV trial and Next.js rehearsal", async (t) => {
  assert.equal(buildElements().get("rehearsal").hidden, true);
  const next = html.match(/<p class="next">(.*?)<\/p>/s)?.[1];
  assert.ok(next);
  const links = [...next.matchAll(/<a [^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/g)].map(([, href, label]) => [label, href]);
  assert.deepEqual(links.slice(-5), [
    ["Check a terminal receipt and charge without resubmitting", `${TERMINAL_GUIDE}#read-the-original-records`],
    ["Estimate a month from one finished job", "https://primitivesystemsdev.github.io/examples/cost/"],
    ["Review a hosted CSV trial", "https://primitivesystems.dev/try"],
    ["Rehearse a lost Next.js reply locally", REHEARSAL],
    ["Compare worker counts", "https://primitivesystemsdev.github.io/examples/"],
  ]);

  const page = await openPage(t);
  expectPage(page, "report", "local_worker");
  page.select("sharedPrivateDisk", "false");
  expectPage(page, "custom", "compare_hosted");
  page.select("data", "sensitive");
  expectPage(page, "custom", "database_queue");
  page.select("data", "non_sensitive");
  expectPage(page, "custom", "compare_hosted");
  page.select("example", "report");
  expectPage(page, "report", "local_worker");
});

test("workspace recovery follows the original ID even when the placement changes", async (t) => {
  assert.equal(buildElements().get("workspace-worker").hidden, true);
  const details = html.match(/<details id="workspace-worker" hidden>(.*?)<\/details>/s)[1];
  assert.deepEqual([...details.matchAll(/href="([^"]+)"/g)].map(([, href]) => href), [
    `${WORKSPACE}#read-the-original-request`, WORKSPACE,
  ]);
  const [recovery, setup] = details.split("First attempt?");
  assert.match(recovery, /original <code>apps\/web<\/code>.*unchanged input/);
  assert.match(recovery, /<code>demo-1<\/code>.*<code>node demo\.mjs read compare<\/code>/);
  assert.match(recovery, /<code>route-demo-1<\/code>.*<code>node demo\.mjs read<\/code> \(GET only\)/);
  assert.match(setup, /First Worker 0\.58\.0 and Intent 0\.5\.7/);
  assert.match(setup, /id="workspace-compare".*node demo\.mjs guide compare.*623 stockouts.*"matchesSavedResult":true/);
  assert.match(setup, /id="workspace-route".*node demo\.mjs guide route/);
  assert.doesNotMatch(details, /node demo\.mjs (save|setup|work)/);
  assert.ok(!html.replace(details, () => "").includes("workspace-forecast"));

  const page = await openBuiltPage(t, { hash: "#stateless" });
  expectPage(page, "stateless", "compare_hosted");
  assert.equal(page.element("workspace-title").textContent, "Compare a stock forecast offline");
  assert.match(page.element("prompt").textContent, /Never submit.*demo-1 with node demo\.mjs read compare.*Only route-demo-1 uses GET/s);
  page.select("sharedPrivateDisk", "true");
  expectPage(page, "custom", "local_worker");
  assert.equal(page.element("workspace-title").textContent, "Try a Fetch route in a workspace");
  assert.doesNotMatch(page.element("prompt").textContent, /demo-1/);
  page.select("calculation", "other");
  expectPage(page, "custom", "local_worker");
});

test("a report starts with a read-only check and forgets the selected step on a change", async t => {
  const page = await openBuiltPage(t, { hash: "#stateless" });
  const visible = (...expected) => {
    const panels = ["new", "save", "run", "confirm", "result"];
    assert.deepEqual(panels.filter(name => !page.element(`report-${name}`).hidden), expected);
  };
  const prompt = page.element("prompt").textContent;
  assert.equal(page.element("report-title").textContent, "Save or check one local report");
  visible("confirm");
  page.select("report-step", "new");
  visible("new", "save", "confirm");
  page.select("report-step", "ready");
  visible("save", "confirm");
  page.select("report-step", "check");
  visible("confirm");
  page.select("report-step", "pending");
  visible("run", "confirm");
  page.select("report-step", "succeeded");
  visible("result");
  assert.equal(page.element("prompt").textContent, prompt);
  assert.equal(page.location.hash, "#stateless");
  await page.reload();
  visible("confirm");
  page.select("report-step", "new");
  page.select("sharedPrivateDisk", "true");
  expectPage(page, "custom", "local_worker");
  visible("confirm");
  page.select("report-step", "pending");
  page.goTo("#lambda");
  expectLambda(page);
  page.goTo("#stateless");
  visible("confirm");
  page.select("data", "sensitive");
  expectPage(page, "custom", "database_queue");
});

test("the packing example uses the checked sample before saving, then compares the saved answer", async t => {
  const page = await openBuiltPage(t, { hash: "#stateless" });
  const ids = ["input-check", "entry-check", "local-function", "compare-local"];
  const positions = ids.map(id => html.indexOf(`<details id="${id}"`));
  assert.ok(positions.every((position, i) => position >= 0 && (!i || positions[i - 1] < position)));
  const sample = html.match(/<pre id="box-input" tabindex="0">(.*?)<\/pre>/)[1];
  assert.ok(page.element("input-command").textContent.includes(`'${sample}'`));
  assert.deepEqual(JSON.parse(sample), { units: [3, 5] });
  assert.match(html, /id="box-report".*export function buildReport.*Math\.ceil\(total \/ 6\).*id="report-compare".*\{"boxes":2\}.*separate approval/s);
  assert.match(html, /id="report-disk".*read the original records.*id="report-step".*id="report-new"/s);
});

function localReportSteps() {
  // The plan has its own closing </details> before the result panel.
  const recipe = html.match(/<details id="local-function" hidden>(.*?<div id="report-result" hidden>.*?)<\/details>/s)[1];
  const setup = recipe.match(/<div id="report-new" hidden>(.*?)<\/div>/s)[1];
  const plan = setup.match(/<details id="report-plan">(.*?)<\/details>/s)[1];
  return { recipe, setup, plan };
}

function reportCommands(source) {
  return [...source.matchAll(/<pre\b[^>]*>(.*?)<\/pre>/gs)].map(([, command]) =>
    command.replaceAll("&amp;", "&").replaceAll("&gt;", ">").replaceAll("&lt;", "<"));
}

test("only a new report offers the saved plan and offline check before loading code", () => {
  const { recipe, setup, plan } = localReportSteps();
  const pkg = `@primitivesystemsdev/first-worker@${planVersion}`;
  const entry = "'./src/report.mts#buildReport'";
  assert.ok(plan.includes(`href="https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/${planVersion}"`));
  assert.deepEqual(reportCommands(plan), [
    `(umask 077 && set -C && npx --yes --workspaces=false --ignore-scripts ${pkg} --plan-function ${entry} > worker-plan.json) && cat worker-plan.json`,
    `${CLI.replace(version, planVersion)} --init --from ${entry}`,
    `npx --offline --workspaces=false --ignore-scripts ${pkg} --check-function-setup ${entry} < worker-plan.json`,
  ]);
  assert.match(plan, /Get approval.*--plan-function.*entrySha256.*separate approval.*--init.*--check-function-setup.*exit 0/s);
  assert.ok(plan.includes('{"schemaVersion":1,"stop":true,"setupAuthorized":false,"planMatches":true,"checkedFiles":12}'));
  assert.match(setup, /Skip this command if you saved a plan.*--init --from/s);
  assert.match(recipe, /id="report-save".*offline check passed.*With approval.*check-module/s);
  assert.doesNotMatch(html.replace(plan, ""), /--plan-function|--check-function-setup/);
});

test("the local function recipe saves once and confirms before pickup", () => {
  assert.equal(buildElements().get("local-function").hidden, true);
  const { recipe, plan } = localReportSteps();
  const worker = "node first-job/worker.mjs";
  assert.deepEqual(reportCommands(recipe.replace(plan, "")), [
    `${COMPARE_CLI} --init --from './src/report.mts#buildReport'`,
    `${worker} check-module`,
    `${worker} request report-1 < sample.json`,
    `${worker} work-checked report-1 --timeout-ms 120000 < sample.json`,
    `${worker} confirm report-1 < sample.json`,
    `${worker} result-checked report-1 < sample.json`,
  ]);
  // Someone who lost a reply must see the way back before any setup command.
  const recovery = recipe.indexOf("Never save again to check");
  assert.ok(recovery !== -1 && recovery < recipe.indexOf("<pre"));
  assert.match(recipe, /<code>conflict<\/code>, a missing request or any error, stop/);
});

test("the PostgreSQL setup starts hidden and follows the answers", async (t) => {
  assert.equal(buildElements().get("postgres-setup").hidden, true);
  const page = await openPage(t, { hash: "#private" });
  expectPage(page, "private", "database_queue");
  page.select("data", "non_sensitive");
  expectPage(page, "custom", "compare_hosted");
  page.goTo("#private");
  expectPage(page, "private", "database_queue");
  await page.reload();
  expectPage(page, "private", "database_queue");
});

test("each Drizzle recipe starts hidden and has one pinned link", () => {
  const pinned = "https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/";
  for (const [id, path] of [
    ["drizzle-worker", "drizzle-report/README.md"],
    ["drizzle-pg-boss", "pg-boss-recovery/drizzle/README.md"],
  ]) {
    const recipe = html.match(new RegExp(`<details id="${id}" hidden>(.*?)</details>`, "s"))?.[1];
    assert.ok(recipe, id);
    assert.deepEqual([...recipe.matchAll(/href="([^"]+)"/g)].map(([, href]) => href), [`${pinned}${path}`]);
    assert.equal(html.split(path).length, 2, `${path} appears once`);
  }
});

test("sample orders start with checks only and use just the selected plan", async t => {
  const page = await openBuiltPage(t, { hash: "#orders" });
  const visible = (...ids) => {
    const panels = ["new", "next", "fit", "manual", "tanstack", "node", "test", "access", "driver"];
    assert.deepEqual(panels.filter(id => !page.element(`orders-${id}`).hidden), ids);
  };
  const prompt = page.element("prompt").textContent;
  visible();
  page.select("orders-start", "next");
  visible("new", "next");
  for (const root of ["app", "src/app"]) {
    for (const mount of ["reports", "api/reports"]) {
      const route = `${root}/${mount}`;
      const plan = mount === "reports" ? "PLAN_REPORTS" : "PLAN_API_REPORTS";
      assert.ok(html.includes(`<option value="${route}">${plan} · ${route}</option>`));
      page.select("orders-plan", route);
      visible("new", "next", "fit", "test", "access");
      assert.equal(page.element("orders-route").textContent, `${route}/[[...path]]/route.ts`);
    }
  }
  assert.equal(page.location.hash, "#orders");
  assert.equal(page.element("prompt").textContent, prompt);
  page.select("orders-plan", "stop");
  visible("new", "next");
  assert.equal(page.element("orders-route").textContent, "");
  page.select("orders-plan", "app/reports");
  page.select("orders-start", "check");
  visible();
  page.select("orders-start", "next");
  visible("new", "next");
  page.select("orders-plan", "src/app/reports");
  page.goTo("#private");
  visible();
  assert.equal(page.element("orders-plan").value, "stop");
  for (const setup of ["tanstack", "node"]) {
    page.select("orders-start", setup);
    visible("new", "manual", setup, "test", "driver");
  }
});

test("the optional Next.js prompt carries only the current plan and never runs setup", async t => {
  const clipboard = fakeClipboard();
  const page = await openBuiltPage(t, { hash: "#orders", clipboard });
  assert.match(html, /<button id="copy-orders" type="button">Copy Next\.js prompt<\/button>/);
  assert.match(html, /<span id="orders-status" role="status"><\/span>/);
  assert.match(html, /<pre id="orders-prompt" tabindex="0">/);
  const panel = page.element("orders-check");
  const prompt = page.element("orders-prompt");
  const button = page.element("copy-orders");
  const status = page.element("orders-status");
  assert.ok(panel.hidden && button.disabled && !prompt.textContent);
  page.select("orders-start", "next");
  assert.ok(!panel.hidden && !button.disabled);
  const command = CLI.replace(version, fitVersion) + " --plan-next-report";
  assert.ok(prompt.textContent.endsWith(command));
  assert.match(prompt.textContent, /Do not read files.*save is uncertain.*stop.*postgres-worker.*REFUSED_.*approval before any npm download/s);
  assert.doesNotMatch(prompt.textContent, /--init|--fit-app|route\.ts/);
  assert.equal(clipboard.writes.length, 0);
  page.select("orders-plan", "src/app/api/reports");
  assert.ok(prompt.textContent.includes("PLAN_API_REPORTS"));
  assert.ok(prompt.textContent.includes("Route src/app/api/reports/[[...path]]/route.ts"));
  button.dispatchEvent(new Event("click"));
  assert.equal(clipboard.writes[0].text, prompt.textContent);
  page.select("orders-plan", "app/reports");
  clipboard.writes[0].resolve();
  await nextTurn();
  assert.match(status.textContent, /changed.*again/);
  assert.match(prompt.textContent, /PLAN_REPORTS.*Route app\/reports\//);
  assert.doesNotMatch(prompt.textContent, /src\/app|--init/);
  page.select("orders-plan", "stop");
  assert.doesNotMatch(prompt.textContent, /route\.ts/);
  assert.match(status.textContent, /Plan changed/);
  page.select("orders-start", "check");
  assert.ok(panel.hidden && button.disabled && !prompt.textContent && !status.textContent);
  assert.equal(page.location.hash, "#orders");
  assert.deepEqual(clipboard.reads, []);
});

test("the PostgreSQL setup has the supported commands and review link", () => {
  const setup = html.match(/<details id="postgres-setup" hidden>(.*?)<\/details>/s)?.[1];
  assert.ok(setup);
  assert.equal([...setup.matchAll(/<pre\b/g)].length, 5);
  assert.deepEqual([...setup.matchAll(/<pre(?: id="orders-command")? tabindex="0">(.*?)<\/pre>/gs)].map(([, command]) => command), [
    `${CLI.replace(version, fitVersion)} --plan-next-report`,
    `${CLI.replace(version, fitVersion)} --init --postgres --nextjs --fit-app`,
    `${CLI} --init --postgres --tanstack`,
    `${CLI} --init --postgres`,
    "node --test postgres-worker/server/route.test.mjs",
  ]);
  assert.ok(setup.includes("npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x"));
  for (const pin of [fitVersion, version]) {
    assert.ok(setup.includes(`href="https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/${pin}"`));
  }
});

test("only the PostgreSQL setup has the framework steps, with no nested toggle", () => {
  const next = "https://github.com/primitivesystemsdev/examples/blob/422754104dae0df7c689f46cec90ccb4b0da0347/examples/next-postgres/README.md";
  const guide = "https://github.com/primitivesystemsdev/examples/blob/90bf707ec5e8f54ed59480d97565cd7a82a7f5dc/examples/";
  const setup = html.match(/<details id="postgres-setup" hidden>(.*?)<\/details>/s)?.[1];
  assert.ok(setup);
  assert.ok(!setup.includes("<details"));
  assert.deepEqual([...setup.matchAll(/href="([^"]+)"/g)].map(([, href]) => href).filter(href => (href.startsWith(guide) || href.startsWith(next)) && href.includes("README.md#")), [
    `${next}#check-an-existing-report-in-your-app`,
    `${next}#add-one-app-router-route`,
    `${guide}tanstack-postgres/README.md#add-one-server-route`,
    `${guide}first-worker-package/README.md#start-a-postgresql-worker`,
    `${next}#connect-report-access`,
  ]);
  const outside = html.replace(setup, () => "");
  for (const text of ["src/app/", "--nextjs", "--tanstack", next, `${guide}tanstack-postgres/`]) assert.ok(!outside.includes(text), text);

  const mount = "https://github.com/primitivesystemsdev/examples/blob/90bf707ec5e8f54ed59480d97565cd7a82a7f5dc/examples/postgres-worker/route.md#keep-an-existing-reports-page";
  assert.ok(setup.includes(`href="${mount}"`));
  assert.ok(!outside.includes(mount));

  // Each location must come before the commands it applies to.
  const steps = [
    "POST /reports/requests/confirm",
    "POST /api/reports/requests/confirm",
    "Never resubmit",
    "Never run two installers",
    "from the app root",
    "apps/web",
    "--plan-next-report</pre>",
    "REFUSED_*",
    "worker missing",
    "templates stay inactive",
    "--postgres --nextjs --fit-app</pre>",
    "Keep the fitted imports",
    mount,
    "--postgres --tanstack</pre>",
    "Start in a new private directory",
    "--init --postgres</pre>",
    "before adding a driver",
    '<pre tabindex="0">node --test',
    "open no database and need no credentials",
    "connect report access",
    "install the driver",
  ].map(text => setup.indexOf(text));
  assert.ok(!steps.includes(-1));
  assert.deepEqual(steps, [...steps].sort((a, b) => a - b));
});

test("only the PostgreSQL setup covers saved approvals and long reports", () => {
  const pinned = "https://github.com/primitivesystemsdev/examples/blob/8ace752c2ad971720db350738067d478d43f908a/examples/";
  const setup = html.match(/<details id="postgres-setup" hidden>(.*?)<\/details>/s)?.[1];
  assert.ok(setup);
  const paragraphs = [...setup.matchAll(/<p>(.*?)<\/p>/gs)].map(([, body]) => body);
  const links = body => [...body.matchAll(/<a href="([^"]+)">(.*?)<\/a>/g)].map(([, href, label]) => [label, href]);
  const text = body => body.replace(/<[^>]+>/g, "");

  const approval = paragraphs.find(body => body.includes("Must an approval be saved with the request?"));
  assert.ok(approval);
  assert.deepEqual(links(approval), [
    ["node-postgres", `${pinned}approve-report/README.md`],
    ["Prisma 8", `${pinned}prisma-report/README.md`],
  ]);
  assert.match(text(approval), /Save both in one transaction with node-postgres or Prisma 8\./);
  assert.match(text(approval), /check the original draft first\. Never repeat an approval/);

  const long = paragraphs.find(body => body.includes("Could the report take over five minutes?"));
  assert.ok(long);
  const sample = setup.indexOf('<pre id="orders-command" tabindex="0">');
  assert.ok(sample > setup.indexOf(approval));
  assert.ok(sample > setup.indexOf(long));
  assert.deepEqual(links(long), [
    ["separate closed-month queue", `${pinned}next-postgres/README.md#run-a-15-minute-report-from-nextjs`],
  ]);
  assert.match(text(long), /Stop unless that month’s orders, payments and refunds are frozen for every account\./);
  assert.match(text(long), /up to 30 minutes, including the save\./);

  const outside = html.replace(setup, () => "");
  for (const path of ["approve-report", "prisma-report", "next-postgres"]) {
    assert.ok(!outside.includes(path), path);
  }
});

test("the terminal and setup commands retain their reviewed CLI versions", () => {
  const { recipe } = localReportSteps();
  const setup = html.match(/<details id="postgres-setup" hidden>(.*?)<\/details>/s)?.[1];
  const input = html.match(/<details id="input-check" hidden>(.*?)<\/details>/s)[1];
  const entry = html.match(/<details id="entry-check" hidden>(.*?)<\/details>/s)[1];
  const compare = html.match(/<details id="compare-local" hidden>(.*?)<\/details>/s)?.[1];
  const cherry = html.match(/<details id="cherry-disk" hidden>(.*?)<\/details>/s)?.[1];
  assert.ok(cherry);
  assert.ok(setup);
  assert.ok(compare);
  for (const [name, text, ...expected] of [
    ["PostgreSQL setup", setup, fitVersion, version],
    ["local function recipe", recipe, planVersion, compareVersion],
    ["input-only check", input, compareVersion],
    ["file-only check", entry, compareVersion],
    ["local comparison", compare, compareVersion],
    ["Cherry Studio", cherry, "0.67.0"],
    ["rest of the page", html.replace(setup, "").replace(recipe, "").replace(input, "").replace(entry, "").replace(compare, "").replace(cherry, ""), version],
    ["viewer.mjs", read("viewer.mjs"), version, compareVersion],
    ["README.md", read("README.md"), version, compareVersion],
  ]) {
    const pins = [...text.matchAll(/first-worker(?:@|\/v\/)([^\s"<)]+)/g)].map(([, pin]) => pin);
    assert.deepEqual([...new Set(pins)], expected, name);
  }
});
