import assert from "node:assert/strict";
import { test } from "node:test";
import { overdueBills } from "./overdue.ts";

const statement = { id: "due-1", owner: "alice", before: "2026-12-01" };
const input = JSON.stringify({ before: statement.before });

test("a lost save recovers by owner, ID and original cutoff without another INSERT", async () => {
  let row;
  const calls = [];
  const pool = {
    async query(sql, [owner, id, body]) {
      calls.push([sql.split(" ")[0], owner, id, body]);
      if (sql.startsWith("INSERT")) {
        row = { owner, id, input: body, status: "pending" };
        throw new Error("lost reply after saving private billing data");
      }
      return { rows: row?.owner === owner && row.id === id ? [row] : [] };
    },
  };
  const run = (action, approved = statement) =>
    overdueBills(pool, async () => approved, action, statement.id);

  assert.deepEqual(await run("start"), { status: "unknown" });
  assert.deepEqual(await run("check"), { status: "pending" });
  row.status = "succeeded";
  row.result = JSON.stringify({ overdue: 2, private: "never return this" });
  assert.deepEqual(await run("check"), { status: "succeeded", overdue: 2 });
  assert.deepEqual(await run("check", { ...statement, before: "2026-12-02" }), { status: "conflict" });
  assert.deepEqual(await run("check", { ...statement, owner: "bob" }), { status: "missing" });
  assert.deepEqual(calls, [
    ["INSERT", "alice", "due-1", input],
    ...Array(3).fill(["SELECT", "alice", "due-1", undefined]),
    ["SELECT", "bob", "due-1", undefined],
  ]);
});

test("a successful start requires start permission, then read permission", async () => {
  const checks = [];
  const pool = { async query() { return { rows: [{ status: "pending" }] }; } };
  const authorize = async (id, action) => {
    checks.push([id, action]);
    return statement;
  };
  assert.deepEqual(await overdueBills(pool, authorize, "start", "due-1"), { status: "pending" });
  assert.deepEqual(checks, [["due-1", "start"], ["due-1", "check"]]);
});

test("a caller cannot supply an owner or start work without a valid approval", async () => {
  let queries = 0;
  const pool = { async query() { queries++; return { rows: [] }; } };
  for (const [id, approved] of [
    [statement, statement], ["due-1", null], ["due-2", statement],
    ["due-1", { ...statement, before: "2026-02-29" }],
  ]) {
    assert.deepEqual(await overdueBills(pool, async () => approved, "start", id), { status: "denied" });
  }
  assert.deepEqual(await overdueBills(pool, async () => null, "check", "due-1"), { status: "denied" });
  assert.equal(queries, 0);
});

test("revocation or an account change while reading withholds the result", async () => {
  const pool = { async query() {
    return { rows: [{ input, status: "succeeded", result: '{"overdue":2}' }] };
  } };
  for (const current of [null, { ...statement, owner: "bob" }]) {
    const checks = [];
    const authorize = async (id, action) => {
      checks.push([id, action]);
      return checks.length === 1 ? statement : current;
    };
    assert.deepEqual(await overdueBills(pool, authorize, "check", "due-1"), { status: "denied" });
    assert.deepEqual(checks, [["due-1", "check"], ["due-1", "check"]]);
  }
});

test("only a valid count is displayed and errors remain private", async () => {
  let row = { input, status: "failed" };
  const pool = { async query() {
    if (!row) throw new Error("SELECT private billing details");
    return { rows: [row] };
  } };
  const check = () => overdueBills(pool, async () => statement, "check", "due-1");
  assert.deepEqual(await check(), { status: "failed" });
  row = { input, status: "succeeded", result: '{"overdue":0}' };
  assert.deepEqual(await check(), { status: "succeeded", overdue: 0 });
  row.result = '{"overdue":"private"}';
  assert.deepEqual(await check(), { status: "unknown" });
  row = null;
  assert.deepEqual(await check(), { status: "unknown" });
});
