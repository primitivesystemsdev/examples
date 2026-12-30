import assert from "node:assert/strict";
import test from "node:test";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { overdueBills } from "../overdue.ts";
import { billingPool } from "./pool.ts";

test("a Drizzle primary pool recovers the approved statement without a second save", async t => {
  const primary = new Pool();
  t.after(() => primary.end());
  const calls = [];
  let row;
  primary.connect = () => assert.fail("unexpected database connection");
  primary.query = async (sql, values) => {
    calls.push([sql.split(" ")[0], ...values]);
    if (sql.startsWith("INSERT")) {
      row = { input: values[2], status: "pending" };
      throw new Error("reply lost after commit");
    }
    return { rows: [row] };
  };
  const db = drizzle({ client: primary });
  const pool = billingPool(db);
  assert.equal(pool, primary);
  const authorize = async id => id === "due-1"
    ? { owner: "alice", id, before: "2026-12-01" } : null;
  const startBills = id => overdueBills(pool, authorize, "start", id);
  const checkBills = id => overdueBills(pool, authorize, "check", id);

  assert.deepEqual(await checkBills("unapproved"), { status: "denied" });
  assert.deepEqual(await startBills("due-1"), { status: "unknown" });
  assert.deepEqual(await checkBills("due-1"), { status: "pending" });
  row.status = "succeeded";
  row.result = '{"overdue":2}';
  assert.deepEqual(await checkBills("due-1"), { status: "succeeded", overdue: 2 });
  assert.deepEqual(calls, [
    ["INSERT", "alice", "due-1", '{"before":"2026-12-01"}'],
    ["SELECT", "alice", "due-1"],
    ["SELECT", "alice", "due-1"],
  ]);
});

test("rejects a query client without a pool", () => {
  const db = drizzle({ client: { query() { assert.fail("unexpected query"); } } });
  assert.throws(() => billingPool(db), /node-postgres pool/);
});
