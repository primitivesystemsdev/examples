import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { watchInvoice } from "./watch.mjs";

const CONNECTING = 0;
const CLOSED = 2;
let sources, seen, stop;

const live = () => sources.filter((source) => source.readyState !== CLOSED).length;
const show = (state) => seen.push(state);

globalThis.EventSource = class {
  static CLOSED = CLOSED;
  readyState = CONNECTING;
  constructor(url) {
    assert.equal(live(), 0, "Close the old source before opening another");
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
globalThis.addEventListener = page.addEventListener.bind(page);
globalThis.removeEventListener = page.removeEventListener.bind(page);
const fire = (type, persisted) => page.dispatchEvent(Object.assign(new Event(type), { persisted }));

beforeEach(() => {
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
