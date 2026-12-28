import assert from "node:assert/strict";
import { test } from "node:test";
import { savedCheck } from "./saved.ts";

const checking = { status: "checking" };
const unknown = { status: "unknown" };

function setup(views = []) {
  const requests = [];
  const control = savedCheck(() => {
    const request = Promise.withResolvers();
    requests.push(request);
    return request.promise;
  }, (view) => views.push(view));
  return { ...control, requests, views };
}

async function replyWith(reply) {
  const { check, requests, views } = setup();
  const done = check();
  requests[0].resolve(reply);
  await done;
  return views;
}

test("requests only on check and clears the old count before the next reply", async () => {
  const { check, requests, views } = setup();
  assert.equal(requests.length, 0);
  assert.deepEqual(views, []);

  const first = check();
  requests[0].resolve({ status: "succeeded", overdue: 2, owner: "private" });
  await first;
  assert.deepEqual(views, [checking, { status: "succeeded", overdue: 2 }]);

  const second = check();
  assert.deepEqual(views.at(-1), checking);
  requests[1].resolve({ status: "denied" }); // Permission was revoked between checks.
  await second;
  assert.deepEqual(views.at(-1), { status: "denied" });
});

test("accepts a zero count", async () => {
  assert.deepEqual(await replyWith({ status: "succeeded", overdue: 0 }), [checking, { status: "succeeded", overdue: 0 }]);
});

for (const status of ["denied", "missing", "conflict", "pending", "failed", "unknown"]) {
  test(`shows ${status} without other reply fields`, async () => {
    assert.deepEqual(await replyWith({ status, overdue: 2, error: "private" }), [checking, { status }]);
  });
}

test("treats bad replies as unknown", async () => {
  const bad = [
    undefined, null, "succeeded", [], {}, { status: "idle" }, { status: "checking" }, { status: ["pending"] },
    { status: "succeeded" },
    ...[null, "2", -1, 1.5, NaN, Infinity, 2 ** 53].map((overdue) => ({ status: "succeeded", overdue })),
  ];
  for (const reply of bad) assert.deepEqual(await replyWith(reply), [checking, unknown]);
});

test("can check again after a lost reply", async () => {
  const { check, requests, views } = setup();
  const lost = check();
  requests[0].reject(new Error("private server error"));
  await lost;
  assert.deepEqual(views, [checking, unknown]);

  const retry = check();
  requests[1].resolve({ status: "succeeded", overdue: 2 });
  await retry;
  assert.deepEqual(views.at(-1), { status: "succeeded", overdue: 2 });
});

test("handles a request that throws before returning a promise", async () => {
  const views = [];
  await savedCheck(() => { throw new Error("private"); }, (view) => views.push(view)).check();
  assert.deepEqual(views, [checking, unknown]);
});

test("ignores repeated clicks while checking", async () => {
  const { check, requests, views } = setup();
  const first = check();
  await Promise.all([check(), check()]);
  assert.equal(requests.length, 1);
  assert.deepEqual(views, [checking]);
  requests[0].resolve({ status: "pending" });
  await first;
  assert.deepEqual(views, [checking, { status: "pending" }]);
});

test("times out, then ignores the late reply during a newer check", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { check, requests, views } = setup();
  const first = check();
  t.mock.timers.tick(29_999);
  assert.deepEqual(views, [checking]);
  t.mock.timers.tick(1);
  assert.deepEqual(views, [checking, unknown]);

  const second = check();
  requests[0].resolve({ status: "succeeded", overdue: 9 });
  await first;
  await check(); // The late reply must not unlock the button either.
  assert.equal(requests.length, 2);
  assert.deepEqual(views, [checking, unknown, checking]);
  requests[1].resolve({ status: "succeeded", overdue: 2 });
  await second;
  assert.deepEqual(views.at(-1), { status: "succeeded", overdue: 2 });
});

test("clears a shown count on cancel", async () => {
  const { check, cancel, requests, views } = setup();
  const done = check();
  requests[0].resolve({ status: "succeeded", overdue: 2 });
  await done;
  cancel();
  assert.deepEqual(views.at(-1), { status: "idle" });
});

test("ignores cancelled replies and errors after the same control is reused", async () => {
  for (const settle of ["resolve", "reject"]) {
    const { check, cancel, requests, views } = setup();
    const old = check();
    cancel();
    const current = check();
    requests[0][settle]({ status: "succeeded", overdue: 9 });
    await old;
    await check();
    assert.equal(requests.length, 2);
    assert.deepEqual(views, [checking, { status: "idle" }, checking]);
    requests[1].resolve({ status: "succeeded", overdue: 2 });
    await current;
    assert.deepEqual(views.at(-1), { status: "succeeded", overdue: 2 });
  }
});

// Each context gets its own control, as a keyed remount does. This also covers one ID under two accounts.
test("ignores old replies across an A to B to A switch", async () => {
  const views = [];
  const oldA = setup(views);
  const oldCheck = oldA.check();
  oldA.cancel();
  const b = setup(views);
  const bCheck = b.check();
  b.cancel();
  const newA = setup(views);
  const newCheck = newA.check();
  const before = [...views];

  oldA.requests[0].resolve({ status: "succeeded", overdue: 9 });
  b.requests[0].resolve({ status: "succeeded", overdue: 8 });
  await Promise.all([oldCheck, bCheck]);
  assert.deepEqual(views, before);

  newA.requests[0].resolve({ status: "succeeded", overdue: 2 });
  await newCheck;
  assert.deepEqual(views.at(-1), { status: "succeeded", overdue: 2 });
});

test("cancelling a pending check releases its timer before any reply", async t => {
  const clear = t.mock.method(globalThis, "clearTimeout");
  const { check, cancel, requests, views } = setup();
  const waiting = check();
  cancel();
  assert.equal(clear.mock.callCount(), 1);
  assert.ok(clear.mock.calls[0].arguments[0]);
  requests[0].resolve({ status: "succeeded", overdue: 42 });
  await waiting;
  assert.deepEqual(views, [checking, { status: "idle" }]);
});
