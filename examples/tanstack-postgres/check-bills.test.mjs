import assert from "node:assert/strict";
import { test } from "node:test";
import { savedCheck } from "../next-postgres/bills/saved.ts";
import { checkBills } from "./check-bills.ts";
import { startBills, checkBills as readBills } from "./bills.ts";

const checking = { status: "checking" };
const unknown = { status: "unknown" };
const json = (http, body) => Response.json(body, { status: http });

// One click through savedCheck, as in SavedBills. All replies are synthetic.
async function click(t, respond, id = "june-2026") {
  const { mock } = t.mock.method(globalThis, "fetch", async (...args) => respond(...args));
  const views = [];
  await savedCheck(() => checkBills(id), (view) => views.push(view)).check();
  mock.restore();
  return { views, calls: mock.calls.map((call) => call.arguments) };
}

test("sends one private GET and shows only a zero count", async (t) => {
  const { views, calls } = await click(t, () => json(200, { status: "succeeded", overdue: 0, owner: "private" }));
  assert.deepEqual(views, [checking, { status: "succeeded", overdue: 0 }]);
  assert.equal(calls.length, 1);
  const [url, { signal, ...options }] = calls[0];
  assert.equal(url, "/api/bills/june-2026");
  assert.ok(signal instanceof AbortSignal);
  assert.deepEqual(options, {
    method: "GET", mode: "same-origin", credentials: "same-origin",
    headers: { accept: "application/json" }, cache: "no-store", redirect: "error",
  });
});

test("accepts only matching HTTP and status pairs, without retrying", async (t) => {
  const pairs = { succeeded: 200, failed: 200, pending: 202, denied: 403, missing: 404, conflict: 409, unknown: 503 };
  for (const [status, http] of Object.entries(pairs)) {
    for (const actual of [200, 201, 202, 401, 403, 404, 409, 500, 503]) {
      const { views, calls } = await click(t, () => json(actual, { status, overdue: 2, error: "private" }));
      const shown = status === "succeeded" ? { status, overdue: 2 } : { status };
      assert.deepEqual(views, [checking, actual === http ? shown : unknown], `${actual} ${status}`);
      assert.equal(calls.length, 1);
    }
  }
});

test("treats ambiguous replies and errors as unknown", async (t) => {
  const replies = [
    () => { throw new TypeError("private network error"); },
    () => new Response("<h1>Sign in</h1>", { headers: { "content-type": "text/html" } }),
    () => new Response('{"status":"succeeded","overdue":77}', { headers: { "content-type": "text/html" } }),
    () => new Response(null, { status: 204 }),
    ...[401, 403, 404, 409, 500, 503].map((http) => () => json(http, { error: "private" })),
    ...[null, [], "succeeded", {}, { status: "succeeded" }, { status: "succeeded", overdue: "0" }]
      .map((body) => () => json(200, body)),
    () => json(202, { status: ["pending"] }),
  ];
  for (const respond of replies) {
    const { views, calls } = await click(t, respond);
    assert.deepEqual(views, [checking, unknown]);
    assert.equal(calls.length, 1);
  }
});

test("rejects invalid statement IDs before any request", async (t) => {
  const ids = ["", "-a", ".a", "a/b", "a?b", "a#b", "a%2Fb", "a b", "a\n", "é", "a".repeat(65), null, 42, ["a"]];
  for (const id of ids) {
    const { views, calls } = await click(t, () => json(202, { status: "pending" }), id);
    assert.deepEqual(views, [checking, { status: "denied" }]);
    assert.equal(calls.length, 0);
  }
  const longest = "a".repeat(64);
  const { calls } = await click(t, () => json(202, { status: "pending" }), longest);
  assert.equal(calls[0][0], `/api/bills/${longest}`);
});

test("times out before savedCheck allows another check", async (t) => {
  const controller = new AbortController();
  const timeout = t.mock.method(AbortSignal, "timeout", () => controller.signal);
  const done = click(t, (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason));
  }));
  controller.abort();
  assert.deepEqual((await done).views, [checking, unknown]);
  assert.ok(timeout.mock.calls[0].arguments[0] < 30_000);
});

test("a lost 202 and two clicks use the read handler once, then check the result", async (t) => {
  const origin = "https://app.example.com";
  const path = "/api/bills/june-2026";
  const calls = [];
  let saved;
  const access = {
    origin,
    async authorize(_request, id) {
      return { owner: "alice", id, before: "2026-07-01" };
    },
    pool: {
      async query(sql, [owner, id, input]) {
        calls.push([sql.split(" ")[0], owner, id]);
        if (sql.startsWith("INSERT ")) saved = { input, status: "pending" };
        return { rows: [saved] };
      },
    },
  };
  const start = new Request(origin + path + "/start", { method: "POST", headers: { origin } });
  const receipt = await startBills(start, access);
  assert.equal(receipt.status, 202);
  assert.equal(receipt.headers.get("location"), path);
  await receipt.body.cancel();

  t.mock.method(globalThis, "fetch", (url, init) => readBills(new Request(origin + url, init), access));
  const views = [];
  const { check } = savedCheck(() => checkBills("june-2026"), (view) => views.push(view));
  await Promise.all([check(), check()]);
  Object.assign(saved, { status: "succeeded", result: '{"overdue":0,"private":"omit"}' });
  await check();

  assert.deepEqual(calls, ["INSERT", "SELECT", "SELECT"].map((verb) => [verb, "alice", "june-2026"]));
  assert.deepEqual(views, [checking, { status: "pending" }, checking, { status: "succeeded", overdue: 0 }]);
});
