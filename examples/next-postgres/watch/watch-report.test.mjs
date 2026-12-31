import assert from "node:assert/strict";
import { test } from "node:test";
import { setImmediate as turn } from "node:timers/promises";
import { reportPath } from "../client.ts";
import { watchReport } from "./watch-report.ts"; // Loads without window or EventSource, as in SSR.

const id = "next-november";
const month = "2026-11";
const result = { month, ordersChecked: 1, overpaidCents: 0, underpaidCents: 0, exceptions: [] };
const headers = { location: reportPath + "/" + id };

const pending = () => Response.json({ status: "pending" }, { status: 202, headers: { ...headers, "retry-after": "2" } });
const succeeded = () => Response.json({ status: "succeeded", result }, { headers });
const failed = () => Response.json({ status: "failed" }, { headers });
const missing = () => Response.json({ status: "missing" }, { status: 404 });
const conflict = () => Response.json({ status: "conflict" }, { status: 409 });
const signedOut = () => Response.json({ error: "unauthenticated" }, { status: 401 });
const lost = () => { throw new TypeError("Lost the reply"); };

const pendingReport = { status: "pending", retryAfter: "2" };
const watching = { report: pendingReport, watching: true };
const paused = { report: pendingReport, watching: false };
const finished = { report: { status: "succeeded", result }, watching: false };

// Let promise callbacks run without waiting on a clock.
async function settle() {
  for (let i = 0; i < 5; i++) await turn();
}

function setGlobal(t, name, value) {
  const original = Object.getOwnPropertyDescriptor(globalThis, name);
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, name, original);
    else delete globalThis[name];
  });
}

function start(t, replies, { useMonth = month, ...options } = {}) {
  const calls = [], sources = [], states = [];
  class StubEventSource extends EventTarget {
    CONNECTING = 0;
    readyState = 1;
    closed = false;
    constructor(url) {
      super();
      this.url = url;
      sources.push(this);
    }
    close() {
      this.closed = true;
      this.readyState = 2;
    }
  }
  const page = new EventTarget();
  setGlobal(t, "window", page);
  setGlobal(t, "EventSource", "EventSource" in options ? options.EventSource : StubEventSource);
  t.mock.timers.enable({ apis: ["setTimeout"] });
  t.mock.method(globalThis, "fetch", async (path, init) => {
    calls.push({ path, ...init });
    return replies.shift()(init);
  });

  const tick = ms => t.mock.timers.tick(ms);
  const hide = () => page.dispatchEvent(new Event("pagehide"));
  // The stub delivers events even after close(), to imitate the worst race.
  const emit = (type, data) => sources[0].dispatchEvent(new MessageEvent(type, { data }));
  const error = readyState => {
    sources[0].readyState = readyState;
    sources[0].dispatchEvent(new Event("error"));
  };
  const stop = watchReport(id, useMonth, state => states.push(state));

  // Call after the watch ends. Nothing late gets through and nothing was ever saved.
  async function assertQuiet() {
    const before = [states.length, calls.length, sources.length];
    if (sources.length) {
      assert.equal(sources[0].closed, true);
      emit("check", "check");
      emit("message", "late");
      error(2);
    }
    hide();
    tick(600_000);
    stop();
    stop();
    await settle();
    assert.deepEqual([states.length, calls.length, sources.length], before);
    assert.ok(sources.length <= 1, "one reader");
    assert.ok(calls.length <= 2, "two reads at most");
    for (const call of calls) {
      assert.equal(call.path, reportPath + "/requests/confirm");
      assert.equal(call.method, "POST");
      assert.deepEqual(JSON.parse(call.body), { id, input: { month: useMonth } });
      assert.equal(call.signal.aborted, true);
    }
  }
  return { calls, sources, states, tick, hide, emit, error, stop, assertQuiet };
}

test("reconnect on one reader, then confirm exactly once more", async t => {
  const app = start(t, [pending, succeeded]);
  await settle();
  assert.deepEqual(app.states, [watching]);
  assert.equal(app.sources[0].url, reportPath + "/" + id + "?watch=1");
  for (let i = 0; i < 3; i++) {
    app.emit("pending", "pending");
    app.error(0);
    app.sources[0].readyState = 1;
  }
  await settle();
  assert.deepEqual(app.states, [watching]);
  assert.equal(app.calls.length, 1);
  assert.equal(app.sources[0].closed, false);

  app.emit("check", "check");
  assert.equal(app.sources[0].closed, true);
  app.emit("check", "check");
  app.error(2);
  await settle();
  assert.deepEqual(app.states, [watching, finished]);
  assert.equal(app.calls.length, 2);
  await app.assertQuiet();
});

test("the final read decides, even when it is still pending or unreadable", async t => {
  for (const [reply, expected] of [
    [pending, paused],
    [failed, { report: { status: "failed" }, watching: false }],
    [lost, { report: { status: "unknown" }, watching: false }],
  ]) {
    await t.test(expected.report.status, async t => {
      const app = start(t, [pending, reply]);
      await settle();
      app.emit("check", "check");
      await settle();
      assert.deepEqual(app.states, [watching, expected]);
      assert.equal(app.calls.length, 2);
      await app.assertQuiet();
    });
  }
});

test("any first answer except pending opens no reader", async t => {
  for (const [reply, report] of [
    [succeeded, finished.report],
    [failed, { status: "failed" }],
    [missing, { status: "missing" }],
    [signedOut, { status: "rejected", code: 401 }],
    [lost, { status: "unknown" }],
  ]) {
    await t.test(report.status, async t => {
      const app = start(t, [reply]);
      await settle();
      assert.deepEqual(app.states, [{ report, watching: false }]);
      assert.equal(app.calls.length, 1);
      assert.equal(app.sources.length, 0);
      await app.assertQuiet();
    });
  }
});

test("the wrong month conflicts and opens no reader", async t => {
  const answer = ({ body }) => JSON.parse(body).input.month === month ? pending() : conflict();
  const app = start(t, [answer], { useMonth: "2026-12" });
  await settle();
  assert.deepEqual(app.states, [{ report: { status: "conflict" }, watching: false }]);
  assert.equal(app.sources.length, 0);
  await app.assertQuiet();
});

test("a bad event, closed stream, timeout or hidden page never means finished", async t => {
  for (const [name, end] of [
    ["untrusted check data", app => app.emit("check", JSON.stringify({ status: "succeeded", result }))],
    ["bad pending data", app => app.emit("pending", "")],
    ["unnamed event", app => app.emit("message", "check")],
    ["server event named error", app => app.emit("error", "check")],
    ["closed stream", app => app.error(2)],
    ["no event before the deadline", app => app.tick(60_000)],
    ["pagehide", app => app.hide()],
  ]) {
    await t.test(name, async t => {
      const app = start(t, [pending]);
      await settle();
      end(app);
      assert.deepEqual(app.states, [watching, paused]);
      await app.assertQuiet();
      assert.equal(app.calls.length, 1);
    });
  }
});

test("a missing or blocked EventSource leaves a manual check", async t => {
  class Blocked {
    constructor() { throw new Error("Blocked"); }
  }
  for (const [name, EventSource] of [["missing", undefined], ["blocked", Blocked]]) {
    await t.test(name, async t => {
      const app = start(t, [pending], { EventSource });
      await settle();
      assert.deepEqual(app.states, [paused]);
      await app.assertQuiet();
    });
  }
});

test("the deadline also ends a read that hangs", async t => {
  await t.test("first read", async t => {
    const late = Promise.withResolvers();
    const app = start(t, [() => late.promise]);
    await settle();
    app.tick(60_000);
    assert.equal(app.calls[0].signal.aborted, true);
    late.resolve(succeeded());
    await settle();
    assert.deepEqual(app.states, [{ report: { status: "unknown" }, watching: false }]);
    await app.assertQuiet();
  });
  await t.test("final read", async t => {
    const late = Promise.withResolvers();
    const app = start(t, [pending, () => late.promise]);
    await settle();
    app.emit("check", "check");
    app.tick(60_000);
    assert.equal(app.calls[1].signal.aborted, true);
    late.resolve(succeeded());
    await settle();
    assert.deepEqual(app.states, [watching, paused]);
    await app.assertQuiet();
  });
});

test("cleanup is silent at every stage", async t => {
  await t.test("first read", async t => {
    const late = Promise.withResolvers();
    const app = start(t, [() => late.promise]);
    late.resolve(pending()); // The reply is ready but not yet delivered.
    app.stop();
    await settle();
    assert.deepEqual(app.states, []);
    assert.equal(app.sources.length, 0);
    await app.assertQuiet();
  });
  await t.test("open stream", async t => {
    const app = start(t, [pending]);
    await settle();
    app.stop();
    assert.equal(app.sources[0].closed, true);
    await app.assertQuiet();
    assert.deepEqual(app.states, [watching]);
    assert.equal(app.calls.length, 1);
  });
  await t.test("final read", async t => {
    const late = Promise.withResolvers();
    const app = start(t, [pending, () => late.promise]);
    await settle();
    app.emit("check", "check");
    assert.equal(app.calls.length, 2);
    app.stop();
    assert.equal(app.calls[1].signal.aborted, true);
    late.resolve(succeeded());
    await settle();
    assert.deepEqual(app.states, [watching]);
    await app.assertQuiet();
  });
});
