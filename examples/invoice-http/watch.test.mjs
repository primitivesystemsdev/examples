import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { guardSession, tellTabs, watchInvoice } from "./watch.mjs";

const CONNECTING = 0;
const CLOSED = 2;
let sources, seen, stop, maxLive;

const live = () => sources.filter((source) => source.readyState !== CLOSED).length;
const show = (state) => seen.push(state);

globalThis.EventSource = class {
  static CLOSED = CLOSED;
  readyState = CONNECTING;
  constructor(url) {
    assert.ok(live() < maxLive, "Close the old source before opening another");
    this.url = url;
    sources.push(this);
  }
  close() {
    this.readyState = CLOSED;
  }
  // These still call the handlers after close(), like a late event.
  say(data) {
    this.onmessage({ data });
  }
  fail(readyState) {
    this.readyState = readyState;
    this.onerror();
  }
};

globalThis.location = { origin: "https://app.example" };
const page = new EventTarget();
globalThis.document = new EventTarget();
globalThis.addEventListener = page.addEventListener.bind(page);
globalThis.removeEventListener = page.removeEventListener.bind(page);
const fire = (type, persisted) => page.dispatchEvent(Object.assign(new Event(type), { persisted }));

beforeEach(() => {
  maxLive = 1;
  sources = [];
  seen = [];
});
afterEach(() => stop?.());

test("keeps pending through a reconnect and closes on ready", () => {
  stop = watchInvoice("november", show);
  fire("pageshow", false);
  assert.deepEqual(sources.map(({ url }) => url), ["https://app.example/invoices/november/events"]);

  sources[0].say("pending");
  sources[0].fail(CONNECTING);
  assert.deepEqual(seen, ["checking", "pending"]);
  assert.equal(live(), 1);

  sources[0].say("ready");
  assert.equal(live(), 0);
  sources[0].say("pending");
  sources[0].fail(CLOSED);
  fire("pageshow", false);
  assert.deepEqual(seen, ["checking", "pending", "ready"]);
  assert.equal(sources.length, 1);
});

for (const [name, end] of [
  ["a CLOSED error", (source) => source.fail(CLOSED)],
  ["an unexpected message", (source) => source.say("other")],
]) {
  test(`${name} ends as unknown`, () => {
    stop = watchInvoice("november", show);
    sources[0].say("pending");
    end(sources[0]);
    sources[0].say("ready");
    assert.deepEqual(seen, ["checking", "pending", "unknown"]);
    assert.equal(live(), 0);
  });
}

test("clears on pagehide and checks again after a back-forward restore", () => {
  stop = watchInvoice("november", show);
  sources[0].say("pending");
  fire("pagehide", true);
  assert.equal(live(), 0);
  sources[0].say("ready");
  assert.deepEqual(seen, ["checking", "pending", null]);

  fire("pageshow", true);
  sources[0].say("ready");
  sources[0].fail(CLOSED);
  assert.deepEqual(seen, ["checking", "pending", null, "checking"]);
  assert.equal(live(), 1);

  // The account may have changed, so an earlier ready needs a new check too.
  sources[1].say("ready");
  fire("pagehide", true);
  fire("pageshow", true);
  assert.deepEqual(seen.slice(4), ["ready", null, "checking"]);
  assert.equal(sources.length, 3);
  assert.equal(live(), 1);
});

test("a new watcher replaces the old one", () => {
  const old = [];
  const stopOld = watchInvoice("november", (state) => old.push(state));
  stop = watchInvoice("december", show);
  sources[0].say("ready");
  stopOld();
  assert.deepEqual(old, ["checking", null]);
  assert.deepEqual(seen, ["checking"]);
  assert.equal(live(), 1);

  fire("pagehide", true);
  fire("pageshow", true);
  assert.deepEqual(old, ["checking", null]);
  assert.equal(sources.at(-1).url, "https://app.example/invoices/december/events");
  assert.equal(live(), 1);
});

test("two visible invoices reconnect independently and replacing one row leaves the other alone", (t) => {
  maxLive = 2;
  const first = {}, second = {};
  const other = [];
  const old = watchInvoice("november", show, first);
  t.after(old);
  sources[0].say("pending");
  const stopSecond = watchInvoice("december", (state) => other.push(state), second);
  t.after(stopSecond);
  assert.deepEqual(seen, ["checking", "pending"]);
  assert.equal(live(), 2);
  assert.throws(() => watchInvoice("december", show, null), TypeError);
  sources[1].say("pending");

  stop = watchInvoice("january", show, first);
  old();
  sources[0].say("ready");
  assert.deepEqual(seen, ["checking", "pending", null, "checking"]);
  assert.deepEqual(other, ["checking", "pending"]);
  assert.equal(live(), 2);

  fire("pagehide", true);
  assert.equal(live(), 0);
  fire("pageshow", true);
  assert.equal(live(), 2);
  sources[1].say("ready");
  assert.equal(other.at(-1), "checking");
  sources.findLast(s => s.url.endsWith("/december/events")).say("ready");
  assert.equal(other.at(-1), "ready");
  assert.equal(seen.at(-1), "checking");
  assert.equal(live(), 1);
  stopSecond();
  assert.equal(other.at(-1), null);
  sources.findLast(s => s.url.endsWith("/january/events")).say("ready");
  assert.equal(seen.at(-1), "ready");
  assert.equal(live(), 0);
});

test("stop clears once and ignores everything later", () => {
  stop = watchInvoice("november", show);
  sources[0].say("pending");
  stop();
  stop();
  sources[0].say("ready");
  sources[0].fail(CLOSED);
  fire("pagehide", true);
  fire("pageshow", true);
  assert.deepEqual(seen, ["checking", "pending", null]);
  assert.equal(sources.length, 1);
  assert.equal(live(), 0);
});

test("only a confirmed ID can select the status path", () => {
  for (const id of ["", "May", "november/other", "a?x=1", "a#step", "a".repeat(65), null, ["may"]]) {
    assert.throws(() => watchInvoice(id, show), TypeError);
  }
  assert.throws(() => watchInvoice("may", null), TypeError);
  assert.deepEqual(sources, []);
  stop = watchInvoice("events", show);
  assert.equal(sources[0].url, "https://app.example/invoices/events/events");
});

test("the page can still offer the original GET without EventSource", () => {
  const original = globalThis.EventSource;
  try {
    delete globalThis.EventSource;
    stop = watchInvoice("may", show);
    assert.deepEqual(seen, ["unknown"]);
    assert.equal(live(), 0);
  } finally {
    globalThis.EventSource = original;
  }
  stop();
  fire("pageshow", true);
  assert.equal(sources.length, 0);
});

test("a tab change clears both rows, including an earlier GET still in flight", { timeout: 3000 }, async (t) => {
  maxLive = 2;
  const guard = guardSession();
  t.after(guard.stop);
  const other = [];
  const done = new Promise(resolve => guard.signal.addEventListener("abort", resolve));
  const delayed = Promise.withResolvers();
  let render;
  watchInvoice("november", (state, signal) => {
    seen.push(state);
    if (state === "ready") render = delayed.promise.then(value => {
      if (!signal.aborted) seen.push(value);
    });
  }, {}, guard.signal);
  watchInvoice("december", state => other.push(state), {}, guard.signal);
  sources[0].say("ready");
  sources[1].say("pending");
  assert.equal(live(), 1);

  assert.equal(tellTabs(), true);
  await done;
  delayed.resolve("old total");
  await render;
  sources[1].say("ready");
  guard.stop();
  assert.deepEqual(seen, ["checking", "ready", null]);
  assert.deepEqual(other, ["checking", "pending", null]);
  assert.equal(live(), 0);
});

test("a guarded page waits for fresh confirmation after Back or a hidden tab", (t) => {
  const row = {};
  for (const hide of ["pagehide", "visibilitychange"]) {
    const old = guardSession();
    t.after(old.stop);
    watchInvoice("november", show, row, old.signal);
    const previous = sources.at(-1);
    previous.say("pending");
    if (hide === "pagehide") fire("pagehide", true);
    else {
      document.hidden = true;
      document.dispatchEvent(new Event(hide));
      assert.equal(guardSession().signal.aborted, true);
      document.hidden = false;
    }
    fire("pageshow", true);
    document.dispatchEvent(new Event("visibilitychange"));
    assert.equal(live(), 0);
    assert.equal(seen.at(-1), null);

    // A different account has confirmed the same ID. Older replies can't replace it.
    const fresh = guardSession();
    t.after(fresh.stop);
    watchInvoice("november", show, row, fresh.signal);
    const current = sources.at(-1);
    watchInvoice("late", show, row, old.signal);
    previous.say("ready");
    old.stop();
    assert.equal(seen.at(-1), "checking");
    assert.equal(live(), 1);
    current.say("pending");
    assert.equal(seen.at(-1), "pending");
    fresh.stop();
    assert.equal(seen.at(-1), null);
  }
});

test("reusing a row cancels its result read but leaves the session active", (t) => {
  const { signal, stop } = guardSession();
  t.after(stop);
  const row = {};
  let read;
  watchInvoice("november", (state, current) => {
    if (state === "ready") read = current;
  }, row, signal);
  sources[0].say("ready");
  assert.equal(read.aborted, false);
  watchInvoice("december", show, row, signal);
  assert.equal(read.aborted, true);
  assert.equal(signal.aborted, false);
  assert.equal(live(), 1);
});

test("a missing or blocked BroadcastChannel leaves the guarded view off", (t) => {
  const channel = globalThis.BroadcastChannel;
  t.after(() => { globalThis.BroadcastChannel = channel; });
  for (const value of [undefined, class { constructor() { throw new Error("blocked"); } }]) {
    globalThis.BroadcastChannel = value;
    const { signal } = guardSession();
    assert.equal(signal.aborted, true);
    watchInvoice("november", show, {}, signal);
    assert.equal(tellTabs(), false);
    assert.deepEqual(seen, []);
    assert.equal(live(), 0);
  }
});
