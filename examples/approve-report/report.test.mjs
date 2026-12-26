import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import { approveReport, confirmReport } from "./report.mjs";

const draft = ["demo-alice", "november", "2026-11"];
const input = '{"month":"2026-11"}';
const pending = { input, status: "pending" };

// Script pg replies at the connection boundary. Use the real queue encoder,
// INSERT conflict handling and confirmation logic without a database.
function transaction({ matched = true, existing, failAt, commit = "COMMIT" } = {}) {
  const trace = [];
  const client = new EventEmitter();
  const fault = new Error(`Lost ${failAt} reply`);
  client.query = async (sql, values) => {
    const command = sql.trim().split(/\s+/)[0].toUpperCase();
    trace.push(command);
    if (command === failAt) {
      if (command === "COMMIT") client.emit("error", fault);
      throw fault;
    }
    switch (command) {
      case "UPDATE":
        assert.deepEqual(values, draft);
        return { rowCount: matched ? 1 : 0 };
      case "INSERT":
        assert.deepEqual(values, [draft[0], draft[1], input]);
        return { rows: existing ? [] : [{ status: "pending" }] };
      case "SELECT":
        // An ordinary submit could read and accept a matching existing row.
        return { rows: [existing] };
      case "COMMIT":
        if (commit instanceof Error) throw commit;
        return { command: commit };
      default:
        return { command };
    }
  };
  client.release = discard => trace.push(discard ? "discard" : "release");
  const pool = {
    async connect() {
      trace.push("connect");
      return client;
    },
  };
  return { pool, trace, fault };
}

test("one connection commits the draft and its new job together", async () => {
  const { pool, trace } = transaction();
  assert.deepEqual(await approveReport(pool, ...draft), { status: "pending" });
  assert.deepEqual(trace, ["connect", "BEGIN", "UPDATE", "INSERT", "COMMIT", "release"]);
});

test("a draft that no longer matches cannot enqueue a job", async () => {
  const { pool, trace } = transaction({ matched: false });
  await assert.rejects(approveReport(pool, ...draft), { code: "APPROVAL_REFUSED" });
  assert.deepEqual(trace, ["connect", "BEGIN", "UPDATE", "ROLLBACK", "release"]);
});

test("even an identical pending job rolls back the approval", async () => {
  const { pool, trace } = transaction({ existing: pending });
  await assert.rejects(approveReport(pool, ...draft), { code: "APPROVAL_REFUSED" });
  assert.deepEqual(trace, ["connect", "BEGIN", "UPDATE", "INSERT", "ROLLBACK", "release"]);
});

test("a failed insert discards the open transaction and preserves the error", async () => {
  const { pool, trace, fault } = transaction({ failAt: "INSERT" });
  await assert.rejects(approveReport(pool, ...draft), error => error === fault);
  assert.deepEqual(trace, ["connect", "BEGIN", "UPDATE", "INSERT", "discard"]);
});

test("a failed rollback leaves the refusal intact and discards the client", async () => {
  const { pool, trace } = transaction({ existing: pending, failAt: "ROLLBACK" });
  await assert.rejects(approveReport(pool, ...draft), { code: "APPROVAL_REFUSED" });
  assert.deepEqual(trace, ["connect", "BEGIN", "UPDATE", "INSERT", "ROLLBACK", "discard"]);
});

test("a SQL error at commit is reported without retrying the transaction", async () => {
  const commit = Object.assign(new Error("Serialization failure"), { code: "40001" });
  const { pool, trace } = transaction({ commit });
  await assert.rejects(approveReport(pool, ...draft), { code: "APPROVAL_UNKNOWN", cause: commit });
  assert.deepEqual(trace, ["connect", "BEGIN", "UPDATE", "INSERT", "COMMIT", "discard"]);
});

test("a ROLLBACK command tag cannot be mistaken for a confirmed commit", async () => {
  const { pool, trace } = transaction({ commit: "ROLLBACK" });
  await assert.rejects(approveReport(pool, ...draft), { code: "APPROVAL_UNKNOWN" });
  assert.deepEqual(trace, ["connect", "BEGIN", "UPDATE", "INSERT", "COMMIT", "discard"]);
});

async function check(row) {
  let reads = 0;
  const query = async (sql, values) => {
    reads++;
    assert.match(sql, /^\s*SELECT\b/i);
    assert.doesNotMatch(sql, /\b(INSERT|UPDATE|DELETE|MERGE)\b/i);
    assert.match(sql, /primitive_reports\.jobs/);
    assert.match(sql, /"ReportDraft"/);
    assert.match(sql, /\bapproved\b/i);
    assert.deepEqual(values, draft);
    return { rows: row ? [row] : [] };
  };
  const result = await confirmReport({ query }, ...draft);
  assert.equal(reads, 1);
  return result;
}

test("after a lost COMMIT reply one read can find the saved job", async () => {
  const { pool, trace, fault } = transaction({ failAt: "COMMIT" });
  await assert.rejects(approveReport(pool, ...draft), { code: "APPROVAL_UNKNOWN", cause: fault });
  assert.deepEqual(await check(pending), { status: "pending" });
  assert.deepEqual(trace, ["connect", "BEGIN", "UPDATE", "INSERT", "COMMIT", "discard"]);
});

test("confirmation checks the original bytes before returning a result", async () => {
  const saved = { input, status: "succeeded", result: '{"ordersChecked":5}' };
  assert.deepEqual(await check(saved), { status: "succeeded", result: { ordersChecked: 5 } });
  assert.deepEqual(await check({ ...saved, input: '{"month": "2026-11"}' }), { status: "conflict" });
  assert.deepEqual(await check(undefined), { status: "missing" });
});
