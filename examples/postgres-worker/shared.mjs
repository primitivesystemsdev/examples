// Two saves already in flight. A loses its 202 and B gets 503. Recover by
// confirming the original request from fresh processes without saving again.
// From the checkout setup in README.md, stop in server/ before loading SQL.
// Use an empty, private PostgreSQL 17 cluster over a local socket. Set PGHOST,
// PGPORT and PGUSER for that cluster. No other app or worker should use it.
// createdb -E UTF8 -T template0 primitive_shared_demo &&
//   PGDATABASE=primitive_shared_demo node shared.mjs --disposable
import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { Client } from "pg";
import { workOne } from "./queue.mjs";
import { buildReport } from "./report.mts";
import { handleReportRequest } from "./route.mjs";

const { PGHOST, PGUSER, PGPORT, PGDATABASE } = process.env;
const phase = process.argv[3];
if (process.argv[2] !== "--disposable" || process.argv.length !== (process.send ? 4 : 3) ||
    PGDATABASE !== "primitive_shared_demo" || !PGHOST?.startsWith("/") || !PGUSER) {
  throw Error("Use --disposable on a new primitive_shared_demo database with PGHOST (socket) and PGUSER.");
}
const db = new Client({
  host: PGHOST, user: PGUSER, database: PGDATABASE, connectionTimeoutMillis: 3000, statement_timeout: 5000,
});
const id = "november", path = "/reports/" + id, confirm = "/reports/requests/confirm";
const job = { id, input: { month: "2026-11" } };

async function check(url, body, code, expected, owner = "demo-alice", pool = db) {
  const request = new Request("https://demo.invalid" + url, body && {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
  const response = await handleReportRequest(request, owner, pool);
  assert.equal(response.status, code);
  assert.equal(response.headers.get("location"), body && response.ok ? path : null);
  assert.deepEqual(await response.json(), expected);
}

async function recover(done) {
  const code = done ? 200 : 202;
  const receipt = done ? { status: "succeeded", result: {
    month: "2026-11", ordersChecked: 5, overpaidCents: 2599, underpaidCents: 2500,
    exceptions: [
      { orderId: "order-1002", problem: "possible_duplicate", differenceCents: 2599 },
      { orderId: "order-1005", problem: "underpaid", differenceCents: -2500 },
    ],
  } } : { status: "pending" };
  // Even a redundant INSERT ... ON CONFLICT DO NOTHING would fail here.
  await db.query("BEGIN READ ONLY");
  await check(confirm, job, code, receipt);
  await check(path, undefined, code, receipt);
  await check(confirm, { id, input: { month: "2026-12" } }, 409, { status: "conflict" });
  await check(confirm, job, 404, { status: "missing" }, "demo-bob");
  await check(path, undefined, 404, { status: "missing" }, "demo-bob");
  await db.query("COMMIT");
}

async function otherProcess(step) {
  const child = fork(new URL(import.meta.url), ["--disposable", step], {
    env: { PGHOST, PGUSER, PGPORT, PGDATABASE }, execArgv: [], timeout: 15000,
  });
  assert.deepEqual(await once(child, "exit"), [0, null], step);
}

async function exercise() {
  const { rows } = await db.query(`
    SELECT current_database() AS name, inet_server_addr() IS NULL AS local,
           NOT EXISTS (SELECT FROM pg_namespace WHERE nspname NOT IN ('public', 'information_schema')
                       AND nspname !~ '^pg_') AND
           NOT EXISTS (SELECT FROM pg_class WHERE relnamespace = 'public'::regnamespace) AS empty`);
  assert.deepEqual(rows, [{ name: PGDATABASE, local: true, empty: true }], "Use a fresh private database.");
  for (const file of ["schema.sql", "demo-orders.sql"]) {
    await db.query(await readFile(new URL(file, import.meta.url), "utf8"));
  }

  // Hold A's insert until B's simultaneous save times out on the same key.
  // The harness checks A's 202 but never passes it to either recovering client.
  const held = {
    async query(...args) {
      await db.query("BEGIN");
      const inserted = await db.query(...args);
      await otherProcess("timeout");
      await db.query("COMMIT");
      return inserted;
    },
  };
  await check("/reports", job, 202, { status: "pending" }, "demo-alice", held);

  await recover(false);
  const worked = await workOne(db, async (input, key) => {
    await Promise.all([recover(false), otherProcess("pending")]);
    return buildReport(db, input, key);
  });
  assert.deepEqual(worked, { status: "succeeded" });
  await Promise.all([recover(true), otherProcess("done")]);
  const saved = await db.query("SELECT owner, id, status, attempts FROM primitive_reports.jobs");
  assert.deepEqual(saved.rows, [{ owner: "demo-alice", id, status: "succeeded", attempts: 1 }]);
  console.log("Lost 202 and lock timeout. One request, one attempt, five orders. Bob saw 404.");
}

await db.connect();
try {
  if (!process.send) await exercise();
  else if (phase === "timeout") {
    await db.query("SET lock_timeout = '250ms'");
    let failure;
    const observed = {
      query: (...args) => db.query(...args).catch(error => {
        failure = error.code;
        throw error;
      }),
    };
    await check("/reports", job, 503, { status: "unknown" }, "demo-alice", observed);
    assert.equal(failure, "55P03"); // PostgreSQL lock timeout, not a generic 503.
  } else {
    assert.ok(phase === "pending" || phase === "done");
    await recover(phase === "done");
  }
} finally {
  await db.end();
}
