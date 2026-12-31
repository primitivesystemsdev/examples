// These tests cover the client's requests and replies only. The transport is fake.
import assert from "node:assert/strict";
import test from "node:test";
import { recoverAttemptedReport, startApprovedReport } from "./client.mjs";

const id = "spring";
const post = ["/reports/spring", { method: "POST", redirect: "error", cache: "no-store" }];
const get = ["/reports/spring", { method: "GET", redirect: "error", cache: "no-store" }];
const ready = { state: "ready", result: { years: 1000, stockouts: 379 } };
const pending = { state: "pending" };
const accepted = { state: "accepted" };
const unknown = { state: "unknown" };
const lost = null;
const handler = { "content-type": "application/json", "cache-control": "private, no-store" };
const gateway = { "content-type": "application/json" }; // API Gateway's own errors lack no-store.

// Strings, bytes and streams go out as they are. Other values become JSON.
function respond([status, body, headers = handler]) {
  const raw = typeof body === "string" || body instanceof Uint8Array || body instanceof ReadableStream;
  return new Response(raw ? body : JSON.stringify(body), { status, headers });
}

// Each reply is [status, body, headers] or a function. A lost or unexpected request throws.
function fake(...queue) {
  const calls = [], signals = [];
  async function transport(path, { signal, ...options }, ...rest) {
    calls.push([path, options, ...rest]);
    signals.push(signal);
    const next = queue.shift();
    if (!next) throw Error("private transport detail");
    return typeof next === "function" ? next() : respond(next);
  }
  return { calls, signals, transport };
}

async function check(action, queue, expected, requests) {
  const { calls, signals, transport } = fake(...queue);
  assert.deepEqual(await action(id, transport), expected);
  assert.deepEqual(calls, requests);
  assert.equal(new Set(signals).size, requests.length);
  assert.ok(signals.every(signal => signal instanceof AbortSignal && signal.aborted));
}

// Replies with the right status and state that still break the contract.
function broken(status, value) {
  const text = JSON.stringify(value);
  return [
    [status, text, { ...handler, "content-type": "text/html" }],
    [status, text, { "cache-control": "no-store" }],
    [status, text, { ...handler, "cache-control": "private" }],
    [status, text, gateway],
    [status, text.padEnd(1025)],
    [status, text.slice(0, -1)],
    [status, new Uint8Array([0xff])],
    [status, { ...value, runId: "private-run" }],
    () => new Response(null, { status, headers: handler }),
    () => Object.defineProperty(respond([status, text]), "redirected", { value: true }),
  ];
}

test("recover a ready report after losing the 202", async () => {
  await check(startApprovedReport, [lost, [200, ready]], ready, [post, get]);
});

test("lose the 202, then show the report to its owner only", async () => {
  const calls = [];
  let saved = false;
  const signedInAs = owner => async (path, { method }) => {
    calls.push(owner + " " + method + " " + path);
    if (method === "POST") {
      saved = true;
      throw Error("Lost 202");
    }
    return respond(saved && owner === "shop" ? [200, ready] : [404, { state: "missing" }]);
  };
  assert.deepEqual(await startApprovedReport(id, signedInAs("shop")), ready);
  assert.deepEqual(await recoverAttemptedReport(id, signedInAs("other")), { state: "missing" });
  assert.deepEqual(await recoverAttemptedReport(id, signedInAs("shop")), ready);
  assert.deepEqual(calls, [
    "shop POST /reports/spring", "shop GET /reports/spring",
    "other GET /reports/spring", "shop GET /reports/spring",
  ]);
});

test("follow an accepted, ambiguous or malformed start with one GET and no second POST", async () => {
  for (const reply of [
    [202, accepted],
    [409, { state: "check_status" }],
    [504, { message: "Endpoint request timed out" }, gateway],
    [404, { message: "Not Found" }, gateway],
    [502, "<html>bad gateway</html>", { "content-type": "text/html" }],
    [202, ""],
    [202, null],
    [202, { state: "surprise" }],
    [200, accepted],
    [202, ready],
    ...broken(202, accepted),
    ...broken(409, { state: "blocked" }),
  ]) {
    await check(startApprovedReport, [reply, [200, pending]], pending, [post, get]);
  }
});

test("stop after one GET when the outcome is still uncertain", async () => {
  await check(startApprovedReport, [lost, lost], unknown, [post, get]);
  await check(startApprovedReport, [lost, [409, unknown]], unknown, [post, get]);
  // A failed read does not erase an acceptance the client did receive.
  await check(startApprovedReport, [[202, accepted], lost], accepted, [post, get]);
  for (const reply of broken(200, ready)) {
    await check(startApprovedReport, [lost, reply], unknown, [post, get]);
    await check(startApprovedReport, [[202, accepted], reply], accepted, [post, get]);
  }
});

test("end the interaction on a definite start refusal or an unknown state", async () => {
  for (const [status, state] of [
    [400, "invalid"], [404, "missing"], [405, "unsupported"], [409, "blocked"], [409, "changed"],
    [409, "stopped"], [503, "unavailable"], [503, "unknown"],
  ]) {
    await check(startApprovedReport, [[status, { state }]], { state }, [post]);
  }
});

test("stop when sign-in or approval changes", async () => {
  const forbidden = { state: "forbidden" };
  for (const reply of [
    [401, { message: "Unauthorized" }, gateway], [403, { message: "Forbidden" }, gateway], [403, forbidden],
  ]) {
    await check(startApprovedReport, [reply], forbidden, [post]);
    await check(startApprovedReport, [[202, accepted], reply], forbidden, [post, get]);
    await check(recoverAttemptedReport, [reply], forbidden, [get]);
  }
  for (const [status, state] of [[404, "missing"], [409, "changed"]]) {
    await check(startApprovedReport, [lost, [status, { state }]], { state }, [post, get]);
  }
});

test("recover an earlier attempt with one GET only", async () => {
  await check(recoverAttemptedReport, [[200, ready]], ready, [get]);
  await check(recoverAttemptedReport, [lost], { state: "unknown" }, [get]);
  for (const [status, state] of [
    [200, "pending"], [404, "missing"], [409, "changed"], [409, "stopped"],
    [409, "unknown"], [409, "unverified"], [503, "unavailable"], [503, "unknown"],
  ]) {
    await check(recoverAttemptedReport, [[status, { state }]], { state }, [get]);
  }
});

test("reject replies outside the contract without returning their content", async () => {
  for (const reply of [
    ...broken(200, ready), ...broken(200, pending), ...broken(404, { state: "missing" }),
    [202, pending], [409, ready], [404, pending], [200, unknown], [200, accepted], [409, { state: "blocked" }],
    [500, unknown], [200, null], [200, []], [200, "\"ready\""], [200, { state: ["pending"] }],
    [200, { ...pending, result: ready.result }], [409, { state: "stopped", error: "private" }],
    () => undefined,
  ]) {
    await check(recoverAttemptedReport, [reply], unknown, [get]);
  }
});

test("reject malformed results and accept the stock-year limit", async () => {
  for (const result of [
    { years: 0, stockouts: 0 }, { years: 100_000_001, stockouts: 1 },
    undefined, null, {}, { years: 1000 }, { years: "1000", stockouts: 379 }, { years: 1000, stockouts: null },
    { years: 1000, stockouts: -1 }, { years: 1000, stockouts: 1001 }, { years: 1000, stockouts: 1.5 },
    { ...ready.result, token: "private-token" },
  ]) {
    await check(recoverAttemptedReport, [[200, { state: "ready", result }]], unknown, [get]);
  }
  const limit = { state: "ready", result: { years: 100_000_000, stockouts: 100_000_000 } };
  await check(recoverAttemptedReport, [[200, limit]], limit, [get]);
});

test("read a chunked body up to 1,024 bytes, then stop", async () => {
  const bytes = new TextEncoder().encode(JSON.stringify(ready).padEnd(1024));
  const chunked = new ReadableStream({
    start(controller) {
      for (let i = 0; i < bytes.length; i += 7) controller.enqueue(bytes.slice(i, i + 7));
      controller.close();
    },
  });
  await check(recoverAttemptedReport, [[200, chunked]], ready, [get]);

  let pulls = 0;
  const oversized = new ReadableStream({
    pull(controller) {
      controller.enqueue(new Uint8Array(512).fill(32));
      if (++pulls === 100) controller.close();
    },
  });
  await check(recoverAttemptedReport, [[200, oversized]], unknown, [get]);
  assert.ok(pulls < 10);
});

test("give each request and its body 30 seconds, then abort without another POST", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const flush = () => new Promise(setImmediate);
  const silent = () => new Promise(() => {});
  const stalled = method => respond([method === "POST" ? 202 : 200, new ReadableStream({
    start(controller) { controller.enqueue(new TextEncoder().encode('{"state":')); },
  })]);
  for (const [action, methods] of [[startApprovedReport, ["POST", "GET"]], [recoverAttemptedReport, ["GET"]]]) {
    for (const answer of [silent, stalled]) {
      const calls = [];
      let settled = false;
      const report = action(id, async (_, { method, signal }) => {
        calls.push({ method, signal });
        return answer(method);
      }).finally(() => { settled = true; });
      for (const [i, method] of methods.entries()) {
        await flush();
        assert.equal(calls.length, i + 1);
        assert.equal(calls[i].method, method);
        t.mock.timers.tick(29_999);
        await flush();
        assert.equal(settled, false);
        assert.equal(calls[i].signal.aborted, false);
        t.mock.timers.tick(1);
        await flush();
        assert.equal(calls[i].signal.aborted, true);
      }
      assert.deepEqual(await report, unknown);
      assert.deepEqual(calls.map(call => call.method), methods);
    }
  }
});

test("clear the timer after every outcome", async t => {
  const live = new Set();
  const set = t.mock.method(globalThis, "setTimeout", () => {
    const timer = {};
    live.add(timer);
    return timer;
  });
  t.mock.method(globalThis, "clearTimeout", timer => { live.delete(timer); });
  await check(startApprovedReport, [[202, accepted], [200, ready]], ready, [post, get]);
  await check(startApprovedReport, [lost, [200, "{"]], unknown, [post, get]);
  await check(recoverAttemptedReport, [[403, { message: "Forbidden" }, gateway]], { state: "forbidden" }, [get]);
  assert.equal(set.mock.callCount(), 5);
  assert.equal(live.size, 0);
});

test("refuse an invalid ID or missing transport before any request", async () => {
  for (const action of [startApprovedReport, recoverAttemptedReport]) {
    for (const bad of ["", "a/b", "../x", "a?b", "a b", "%61", "spring\n", "a".repeat(81), 7, null, undefined, [id]]) {
      const { calls, transport } = fake();
      assert.deepEqual(await action(bad, transport), { state: "invalid" });
      assert.deepEqual(calls, []);
    }
    await assert.rejects(action(id), TypeError);
  }
  const longest = "a".repeat(80), { calls, transport } = fake([200, ready]);
  assert.deepEqual(await recoverAttemptedReport(longest, transport), ready);
  assert.deepEqual(calls, [["/reports/" + longest, get[1]]]);
});
