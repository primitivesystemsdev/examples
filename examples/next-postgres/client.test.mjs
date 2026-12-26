import assert from "node:assert/strict";
import { test } from "node:test";
import { handleReportRequest } from "../postgres-worker/route.mjs";
import { orderReport } from "./client.ts";

const id = "next-november";
const month = "2026-11";
const report = {
  month, ordersChecked: 2, overpaidCents: 0, underpaidCents: 50,
  exceptions: [{ orderId: "one", problem: "underpaid", differenceCents: -50 }],
};

test("lose the save reply, then confirm the same input in a new page", async t => {
  const calls = [], queries = [];
  let row;
  // Only the database is a stand-in. Use the real handler and queue.
  const pool = {
    async query(sql, [, , input]) {
      queries.push(sql);
      if (sql.startsWith("INSERT")) row = { input, status: "pending" };
      return { rows: row ? [row] : [] };
    },
  };
  t.mock.method(globalThis, "fetch", async (path, init) => {
    calls.push({ path, ...init });
    const request = new Request("https://app.example" + path, init);
    const reply = await handleReportRequest(request, "test-owner", pool);
    if (calls.length === 1) throw new TypeError("Lost the reply");
    return reply;
  });
  const first = orderReport(id, month);
  const saving = first.saveOnce();
  await assert.rejects(first.saveOnce(), /confirm/);
  assert.deepEqual(await saving, { status: "unknown" });

  const reopened = orderReport(id, month);
  assert.deepEqual(await reopened.confirm(), { status: "pending", retryAfter: "2" });
  await assert.rejects(reopened.saveOnce(), /confirm/);
  assert.deepEqual(await orderReport(id, "2026-12").confirm(), { status: "conflict" });
  row.status = "succeeded";
  row.result = JSON.stringify(report);
  assert.deepEqual(await reopened.confirm(), { status: "succeeded", result: report });
  assert.equal(queries.filter(sql => sql.startsWith("INSERT")).length, 1);
  assert.deepEqual(calls.map(call => call.path), ["/reports", ...Array(3).fill("/reports/requests/confirm")]);
  assert.equal(calls[0].body, calls[1].body);
  for (const call of calls) {
    assert.equal(call.redirect, "error");
    assert.equal(call.cache, "no-store");
    assert.equal(call.mode, "same-origin");
  }
});

test("a failed, missing or rejected report is different from an unreadable reply", async t => {
  const headers = { location: "/reports/" + id };
  const done = result => Response.json({ status: "succeeded", result }, { headers });
  let reply;
  t.mock.method(globalThis, "fetch", async () => reply);
  const { confirm } = orderReport(id, month);
  for (const [response, expected] of [
    [Response.json({ status: "failed" }, { headers }), { status: "failed" }],
    [Response.json({ status: "missing" }, { status: 404 }), { status: "missing" }],
    [Response.json({ error: "unauthenticated" }, { status: 401 }), { status: "rejected", code: 401 }],
    [Response.json({ status: "unknown" }, { status: 503 }), { status: "unknown" }],
    [new Response("Sign in"), { status: "unknown" }],
    [Response.json({ status: "pending" }, { status: 202 }), { status: "unknown" }],
    [done({ ...report, month: "2026-12" }), { status: "unknown" }],
    [done({ ...report, underpaidCents: 0 }), { status: "unknown" }],
  ]) {
    reply = response;
    assert.deepEqual(await confirm(), expected);
  }
});

test("do not send invalid requests or display late replies after cancellation", async t => {
  const controller = new AbortController();
  const fetch = t.mock.method(globalThis, "fetch", async () => {
    controller.abort();
    return Response.json({ status: "failed" }, { headers: { location: "/reports/" + id } });
  });
  assert.throws(() => orderReport("../other", month), TypeError);
  assert.throws(() => orderReport(id, "2026-13"), TypeError);
  await assert.rejects(orderReport(id, month).confirm(controller.signal), { name: "AbortError" });
  await assert.rejects(orderReport(id, month).saveOnce(controller.signal), { name: "AbortError" });
  assert.equal(fetch.mock.callCount(), 1);
});
