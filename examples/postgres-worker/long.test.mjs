import assert from "node:assert/strict";
import { test } from "node:test";
import { setImmediate } from "node:timers/promises";
import { workLongReport, workOne } from "./queue.mjs";

const minute = 60_000;
const lease = ["alice", "november", "claim-token"];
const deadline = "2026-12-01T00:30:00.123456Z";
const row = value => ({ rows: [value] });
const empty = { rows: [] };
const claimed = row({ owner: lease[0], id: lease[1], claim_token: lease[2], status: "pending", deadline });

// Control reply order independently of the clock. The pool stands in for
// PostgreSQL's decisions about which claims are still valid.
async function attempt(t, options = {}) {
  const {
    worker = workLongReport, claim = claimed, read = row({ input: "42" }),
    renewal = row({ id: lease[1] }), finish,
  } = options;
  t.mock.timers.enable({ apis: ["Date", "setTimeout"] });
  t.mock.method(performance, "now", () => Date.now());
  async function advance(ms = 0) {
    t.mock.timers.tick(ms);
    await setImmediate();
  }

  const renewals = [];
  const writes = [];
  const pool = {
    async query(sql, values) {
      if (sql.includes("SKIP LOCKED")) return claim;
      assert.deepEqual(values.slice(0, 3), lease);
      if (sql.startsWith("SELECT input")) return read;
      if (sql.includes("LEAST(")) {
        renewals.push(values);
        return renewal;
      }
      writes.push(values);
      return finish ?? row({ status: values[3] === null ? "pending" : "succeeded" });
    },
  };

  const report = Promise.withResolvers();
  const calls = [];
  const done = worker(pool, (input, key) => {
    calls.push({ input, key });
    return report.promise;
  });
  await setImmediate();
  return { advance, report, calls, done, renewals, writes, get signal() { return calls[0].key.signal; } };
}

test("renew the original claim through a six-minute report and stop on success", async t => {
  const job = await attempt(t);
  assert.ok(job.signal instanceof AbortSignal);
  assert.deepEqual(job.calls, [{ input: 42, key: { owner: "alice", id: "november", signal: job.signal } }]);
  for (let i = 0; i < 3; i++) await job.advance(2 * minute);
  job.report.resolve(null);
  assert.deepEqual(await job.done, { status: "succeeded" });
  await job.advance(31 * minute);
  assert.equal(job.signal.aborted, false);
  assert.deepEqual(job.renewals, Array(3).fill([...lease, deadline]));
  assert.deepEqual(job.writes, [[...lease, "null"]]);
});

test("count from the claim request, then from each renewal reply", async t => {
  const claim = Promise.withResolvers();
  const renewal = Promise.withResolvers();
  const job = await attempt(t, { claim: claim.promise, renewal: renewal.promise });
  await job.advance(minute);
  claim.resolve(claimed);
  await job.advance();
  await job.advance(minute - 1);
  assert.equal(job.renewals.length, 0);
  await job.advance(1);
  assert.equal(job.renewals.length, 1);
  await job.advance(minute);
  renewal.resolve(row({ id: lease[1] }));
  await job.advance();
  await job.advance(2 * minute - 1);
  assert.equal(job.renewals.length, 1);
  await job.advance(1);
  assert.equal(job.renewals.length, 2);
  job.report.resolve(42);
  assert.deepEqual(await job.done, { status: "succeeded" });
});

test("an input reply delayed past the budget never starts a report", async t => {
  const read = Promise.withResolvers();
  const job = await attempt(t, { read: read.promise });
  await job.advance(30 * minute);
  read.resolve(row({ input: "42" }));
  assert.deepEqual(await job.done, { status: "lost" });
  assert.deepEqual(job.calls, []);
  assert.deepEqual(job.renewals, []);
  assert.deepEqual(job.writes, []);
});

test("serialize renewals and drain a pending renewal before saving", async t => {
  const renewal = Promise.withResolvers();
  const job = await attempt(t, { renewal: renewal.promise });
  await job.advance(2 * minute);
  await job.advance(2 * minute);
  assert.equal(job.renewals.length, 1);
  job.report.resolve({ total: 7 });
  await job.advance();
  assert.deepEqual(job.writes, []);
  renewal.resolve(row({ id: lease[1] }));
  assert.deepEqual(await job.done, { status: "succeeded" });
  await job.advance(31 * minute);
  assert.equal(job.renewals.length, 1);
  assert.deepEqual(job.writes, [[...lease, '{"total":7}']]);
});

test("a lost renewal aborts even a report that ignores its signal", async t => {
  const job = await attempt(t, { renewal: empty });
  await job.advance(2 * minute);
  assert.deepEqual(await job.done, { status: "lost" });
  assert.equal(job.signal.aborted, true);
  job.report.resolve(42);
  await job.advance(31 * minute);
  assert.equal(job.renewals.length, 1);
  assert.deepEqual(job.writes, []);
});

test("a renewal error rejects even if a result is already waiting", async t => {
  const renewal = Promise.withResolvers();
  const job = await attempt(t, { renewal: renewal.promise });
  await job.advance(2 * minute);
  job.report.resolve(42);
  await job.advance();
  renewal.reject(new Error("renewal unavailable"));
  await assert.rejects(job.done, /renewal unavailable/);
  await job.advance(31 * minute);
  assert.equal(job.signal.aborted, true);
  assert.equal(job.renewals.length, 1);
  assert.deepEqual(job.writes, []);
});

test("a stuck report cannot keep renewing past 30 minutes", async t => {
  const job = await attempt(t);
  for (let i = 0; i < 14; i++) await job.advance(2 * minute);
  await job.advance(2 * minute - 1);
  assert.equal(job.signal.aborted, false);
  await job.advance(1);
  assert.deepEqual(await job.done, { status: "lost" });
  assert.equal(job.signal.aborted, true);
  job.report.reject(new Error("late cancellation"));
  await job.advance(31 * minute);
  assert.equal(job.renewals.length, 14);
  assert.deepEqual(job.writes, []);
});

test("a report finishing before overdue timers run still loses at the limit", async t => {
  const job = await attempt(t);
  t.mock.timers.setTime(30 * minute);
  job.report.resolve(42);
  assert.deepEqual(await job.done, { status: "lost" });
  assert.equal(job.signal.aborted, true);
  assert.deepEqual(job.writes, []);
});

test("a stuck renewal cannot outlive the watchdog and rearm the timer", async t => {
  const renewal = Promise.withResolvers();
  const job = await attempt(t, { renewal: renewal.promise });
  await job.advance(2 * minute);
  job.report.resolve(42);
  await job.advance(28 * minute);
  assert.deepEqual(await job.done, { status: "lost" });
  assert.equal(job.signal.aborted, true);
  renewal.resolve(row({ id: lease[1] }));
  await job.advance();
  await job.advance(31 * minute);
  assert.equal(job.renewals.length, 1);
  assert.deepEqual(job.writes, []);
});

test("a calculation error releases the claim as a failed attempt", async t => {
  const job = await attempt(t);
  job.report.reject(new Error("bad input"));
  assert.deepEqual(await job.done, { status: "pending" });
  await job.advance(31 * minute);
  assert.deepEqual(job.writes, [[...lease, null]]);
  assert.deepEqual(job.renewals, []);
});

test("an uncertain finish rejects, even if its reply comes after the watchdog", async t => {
  const finish = Promise.withResolvers();
  const job = await attempt(t, { finish: finish.promise });
  job.report.resolve(42);
  await job.advance();
  await job.advance(31 * minute);
  finish.reject(new Error("connection closed"));
  await assert.rejects(job.done, /connection closed/);
  assert.equal(job.signal.aborted, false);
  assert.deepEqual(job.writes, [[...lease, "42"]]);
  assert.deepEqual(job.renewals, []);
});

test("workOne still passes only the key and never renews", async t => {
  const job = await attempt(t, { worker: workOne, finish: empty });
  await job.advance(31 * minute);
  job.report.resolve(42);
  assert.deepEqual(await job.done, { status: "lost" });
  assert.deepEqual(job.calls, [{ input: 42, key: { owner: "alice", id: "november" } }]);
  assert.deepEqual(job.renewals, []);
});
