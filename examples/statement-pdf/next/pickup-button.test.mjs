import assert from "node:assert/strict";
import test from "node:test";
import { mountPickup } from "./pickup-button.mjs";

const saved = { account: "AC-00102", revision: "r1", basePath: "/portal" };
const pdf = () => new Response("%PDF-1.7\n%%EOF", { headers: { "Content-Type": "application/pdf" } });

function fixture() {
  const files = new Map();
  const view = Object.assign(new EventTarget(), {
    URL: {
      createObjectURL(blob) { files.set("blob:local", blob); return "blob:local"; },
      revokeObjectURL(url) { assert.ok(files.delete(url)); },
    },
    setTimeout(fn, ms) { assert.equal(ms, 60_000); this.expire = fn; return 1; },
    clearTimeout() { this.expire = null; },
  });
  const doc = { defaultView: view, createElement: tag => ({
    tag,
    setAttribute(k, v) { this[k] = v; },
    hasAttribute(k) { return Object.hasOwn(this, k); },
    removeAttribute(k) { delete this[k]; },
    focus() { doc.activeElement = this; },
    remove() { host.children = host.children.filter(child => child !== this); },
  }) };
  const host = { ownerDocument: doc, children: [], append(...nodes) { this.children.push(...nodes); } };
  return { host, files, doc, view };
}

test("one GET per check, separate save, no stale file after another check", async () => {
  const { host, files, view } = fixture();
  const replies = [pdf(), new Response(null, { status: 409 }), new Response(null, { status: 503 })];
  const calls = [];
  const dispose = mountPickup(host, { ...saved, fetchImpl(url, init) {
    calls.push([init.method, url]);
    return replies.shift();
  } });
  const [check, status, save] = host.children;
  assert.equal(check.type, "button");
  assert.equal(status.role, "status");
  assert.ok(save.hidden);
  assert.equal(calls.length, 0);
  const first = check.onclick({});
  await check.onclick({});
  await first;
  await check.onclick({ detail: 2 });
  assert.deepEqual(calls, [["GET", "/portal/api/statements/AC-00102/r1/pdf"]]);
  assert.deepEqual([save.tag, save.hidden, save.download], ["a", false, "statement-AC-00102-r1.pdf"]);
  assert.equal(await files.get(save.href).text(), await pdf().text());
  save.onclick({ detail: 1, preventDefault: () => assert.fail("save blocked") });
  const second = check.onclick({});
  assert.ok(save.hidden && !save.href && !files.size && !view.expire);
  await second;
  assert.match(status.textContent, /do not start another run/i);
  await check.onclick({});
  assert.match(status.textContent, /could not verify/i);
  assert.ok(save.hidden && !files.size);
  assert.equal(calls.length, 3);
  dispose();
});

test("remount and logout cancel late replies and revoke the last local link", async () => {
  const { host, files, view } = fixture();
  const pending = Promise.withResolvers();
  let signal;
  const old = mountPickup(host, { ...saved, fetchImpl(_, init) {
    signal = init.signal;
    return pending.promise;
  } });
  const first = host.children[0].onclick({});
  const dispose = mountPickup(host, { ...saved, account: "AC-00103", revision: "r2", fetchImpl: pdf });
  assert.ok(signal.aborted);
  pending.resolve(pdf());
  await first;
  old();
  assert.ok(!files.size && host.children.length === 3);
  await host.children[0].onclick({});
  assert.equal(host.children[2].download, "statement-AC-00103-r2.pdf");
  dispose();
  assert.ok(!host.children.length && !files.size && !view.expire);
});

test("Back drops a ready PDF and ignores an old reply during a fresh check", async () => {
  const { host, files, view } = fixture();
  const history = type => view.dispatchEvent(Object.assign(new Event(type), { persisted: true }));
  const old = Promise.withResolvers();
  const fresh = Promise.withResolvers();
  const replies = [pdf(), old.promise, fresh.promise];
  const signals = [];
  const dispose = mountPickup(host, { ...saved, fetchImpl(url, init) {
    assert.equal(url, "/portal/api/statements/AC-00102/r1/pdf");
    assert.equal(init.method, "GET");
    signals.push(init.signal);
    return replies.shift();
  } });
  const [check, status, save] = host.children;

  await check.onclick({});
  assert.ok(files.has(save.href));
  history("pagehide");
  assert.ok(save.hidden && !save.href && !files.size && !view.expire);
  history("pageshow");
  assert.equal(signals.length, 1);

  const interrupted = check.onclick({});
  history("pagehide");
  history("pageshow");
  assert.ok(signals[1].aborted);
  assert.equal(signals.length, 2);
  const retry = check.onclick({});
  old.resolve(pdf());
  await interrupted;
  assert.ok(check.hasAttribute("aria-disabled") && !files.size);
  assert.match(status.textContent, /checking/i);
  fresh.resolve(pdf());
  await retry;
  assert.equal(signals.length, 3);
  assert.ok(!save.hidden && files.has(save.href));
  dispose();
});

test("timeout permits a manual recheck and the save link expires", async t => {
  const { host, files, view, doc } = fixture();
  const clock = new AbortController();
  const timeout = t.mock.method(AbortSignal, "timeout", () => clock.signal);
  const pending = Promise.withResolvers();
  const dispose = mountPickup(host, { ...saved, fetchImpl: () => clock.signal.aborted ? pdf() : pending.promise });
  const [check, status, save] = host.children;
  const first = check.onclick({});
  clock.abort(new DOMException("Timed out", "TimeoutError"));
  pending.resolve(pdf());
  await first;
  assert.match(status.textContent, /could not confirm/i);
  assert.ok(save.hidden && !files.size);
  timeout.mock.restore();
  await check.onclick({});
  save.focus();
  view.expire();
  assert.ok(save.hidden && !files.size && !view.expire);
  assert.equal(doc.activeElement, check);
  dispose();
});
