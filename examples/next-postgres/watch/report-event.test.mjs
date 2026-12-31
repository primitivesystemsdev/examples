import assert from "node:assert/strict";
import { test } from "node:test";
import { handleReportRequest } from "../../postgres-worker/route.mjs";
import { orderReport } from "../client.ts";
import { reportEvent } from "./report-event.ts";

const id = "next-november";
const month = "2026-11";
const origin = "https://app.example";
const watch = (path = "/reports/" + id + "?watch=1", init) => new Request(origin + path, init);
const pending = (seconds = 2) => `retry: ${seconds * 1000}\nevent: pending\ndata: pending\n\n`;
const check = "retry: 30000\nevent: check\ndata: check\n\n";

// Exact text also proves that no result, error, ID or user data was sent.
async function sent(response, expected) {
  assert.equal(response.status, 200);
  assert.deepEqual(Object.fromEntries(response.headers), {
    "cache-control": "no-store", "content-type": "text/event-stream",
  });
  assert.equal(await response.text(), expected);
}

test("watch a saved report through the real handler, then confirm its month", async t => {
  const queries = [];
  let owner = "test-owner";
  let row = { input: JSON.stringify({ month }), status: "pending" };
  // Only the database is a stand-in. Use the real handler and queue.
  const pool = { async query(sql, args) {
    queries.push({ sql, args });
    if (row instanceof Error) throw row;
    return { rows: row ? [row] : [] };
  } };
  const read = request => handleReportRequest(request, owner, pool);
  t.mock.method(globalThis, "fetch", (path, init) => read(new Request(origin + path, init)));

  await sent(await reportEvent(watch(), read), pending());
  // The same pending event would reach a page holding the wrong month. Only confirm() can tell.
  assert.deepEqual(await orderReport(id, "2026-12").confirm(), { status: "conflict" });
  assert.deepEqual(await orderReport(id, month).confirm(), { status: "pending", retryAfter: "2" });

  for (const next of [
    { ...row, status: "succeeded", result: JSON.stringify({ private: "result" }) },
    { ...row, status: "failed" },
    undefined,
    new Error("private database error"),
  ]) {
    row = next;
    await sent(await reportEvent(watch(), read), check);
  }
  assert.equal(queries.length, 7);
  for (const { sql, args } of queries) {
    assert.match(sql, /^SELECT /);
    assert.deepEqual(args, ["test-owner", id]);
  }

  owner = null;
  await sent(await reportEvent(watch(), read), check);
  assert.equal(queries.length, 7);
});

test("read once with the exact request and never retry sooner than the handler asks", async () => {
  for (const [mount, retryAfter, seconds] of [
    [undefined, "2", 2], ["/reports", "0", 2], ["/api/reports", "7", 7],
  ]) {
    const request = watch((mount ?? "/reports") + "/" + id + "?watch=1");
    const seen = [];
    const read = async original => {
      seen.push(original);
      return Response.json({ status: "pending" }, { status: 202, headers: { "retry-after": retryAfter } });
    };
    await sent(await reportEvent(request, read, mount), pending(seconds));
    assert.equal(seen.length, 1);
    assert.equal(seen[0], request);
  }
});

test("reject writes and ambiguous URLs without reading", async t => {
  const read = t.mock.fn();
  const path = "/reports/" + id;
  for (const [request, mount] of [
    ...["POST", "PUT", "DELETE", "HEAD"].map(method => [watch(undefined, { method })]),
    ...["", "?watch", "?watch=0", "?watch=1&watch=1", "?watch=1&id=other", "?w%61tch=1"].map(query => [watch(path + query)]),
    ...["/reports", "/reports/", "/reports/requests/confirm", "/reports/%6eext", "/reports/" + "a".repeat(65), "/api/reports/" + id]
      .map(other => [watch(other + "?watch=1")]),
    [watch(), "/api/reports"],
    [watch("/bad/" + id + "?watch=1"), "/bad"],
  ]) {
    const response = await reportEvent(request, read, mount);
    assert.equal(response.status, 400, request.method + " " + request.url);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.deepEqual(await response.json(), { error: "invalid_request" });
  }
  assert.equal(read.mock.callCount(), 0);
});

test("ask the page to confirm when a reply is not clearly pending", async () => {
  const headers = { "retry-after": "2" };
  const reply = (body, status = 202, extra = headers) => Response.json(body, { status, headers: extra });
  const saved = { status: "pending" };
  const redirected = Object.defineProperty(reply(saved), "redirected", { value: true });
  const used = reply(saved);
  await used.text();
  for (const read of [
    () => { throw new Error("private"); },
    async () => { throw new Error("private"); },
    async () => undefined,
    ...[
      redirected, used,
      Response.redirect(origin + "/login"),
      new Response("Sign in"),
      new Response(JSON.stringify(saved), { status: 202, headers }),
      new Response("{", { status: 202, headers: { ...headers, "content-type": "application/json" } }),
      reply(null), reply({ status: "succeeded" }), reply(saved, 200),
      reply(saved, 202, {}), reply(saved, 202, { "retry-after": "soon" }),
      reply({ error: "unauthenticated" }, 401), reply({ error: "forbidden" }, 403),
      reply({ status: "missing" }, 404), reply({ status: "unknown" }, 503),
    ].map(response => async () => response),
  ]) {
    await sent(await reportEvent(watch(), read), check);
  }
});
