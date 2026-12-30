// Exercise the worker's confirm() and the complete MCP reply with a synthetic database.
import assert from "node:assert/strict";
import test from "node:test";
import { checkReport } from "./report-tool.mts";
import type { QueryPool } from "../postgres-worker/queue.mjs";

const original = { member: "user-17", owner: "shop-24", id: "orders-42", month: "2026-11" };
const input = JSON.stringify({ month: original.month });
const result = JSON.stringify({ ...original, order: "private-order" });
const row = { input, status: "succeeded", result };
const authorized = async () => original;
const expected = (status: string) => ({
  content: [{ type: "text", text: JSON.stringify({ status }) }],
  structuredContent: { status },
});
const hidden = expected("unknown");

test("the tool returns just the status in both channels, including on failure", async () => {
  for (const status of ["pending", "succeeded", "failed"]) {
    const calls: unknown[] = [];
    const pool: QueryPool = { async query(sql, values) {
      calls.push([sql.startsWith("SELECT "), values]);
      return { rows: [{ ...row, ...original, status }] };
    } };
    assert.deepEqual(await checkReport(pool, authorized), expected(status));
    assert.deepEqual(calls, [[true, [original.owner, original.id]]]);
  }
});

test("deny before SQL and recheck membership and request after SQL", async () => {
  let queries = 0;
  const pool: QueryPool = { async query() { queries++; return { rows: [row] }; } };
  assert.deepEqual(await checkReport(pool, async () => null), hidden);
  assert.equal(queries, 0);
  for (const change of [null, { member: "user-18" }, { owner: "shop-25" }, { id: "other" }, { month: "2026-12" }]) {
    let reads = 0;
    const next = change && { ...original, ...change };
    assert.deepEqual(await checkReport(pool, async () => (++reads === 1 ? original : next)), hidden);
    assert.equal(reads, 2);
  }
  assert.equal(queries, 5);
});

test("hide missing rows, conflicting input, malformed results and disconnections", async () => {
  for (const rows of [[], [{ ...row, input: '{"month":"2026-10"}' }],
    [{ ...row, status: "unexpected" }], [{ ...row, result: "broken" }]]) {
    assert.deepEqual(await checkReport({ query: async () => ({ rows }) }, authorized), hidden);
  }
  const disconnected = async () => { throw new Error("Disconnected while reading " + result); };
  assert.deepEqual(await checkReport({ query: disconnected }, authorized), hidden);
  assert.deepEqual(await checkReport({ query: disconnected }, disconnected), hidden);
});
