import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { workOne } from "../../postgres-worker/queue.mjs";
import { buildReport } from "../../postgres-worker/report.mts";
import { orderReport } from "../client.ts";

// Test doubles for the session and pg driver. Never load an app or open a socket.
let session;
export const auth = async () => session;
export class Pool { on() {} }

test("return to the original organization after losing the November reply", async t => {
  const hooks = registerHooks({ resolve(spec, context, next) {
    const local = {
      "server-only": import.meta.url, "@repo/auth/server": import.meta.url, pg: import.meta.url,
      "../../../lib/report-access": new URL("./report-access.ts", import.meta.url).href,
      "../../../postgres-worker/server/route.mjs": new URL("../../postgres-worker/route.mjs", import.meta.url).href,
    };
    return Object.hasOwn(local, spec) ? { url: local[spec], shortCircuit: true } : next(spec, context);
  } });
  t.after(() => hooks.deregister());
  const { GET, POST } = await import("../route.ts");
  const { pool, reportOrigin } = await import("./report-access.ts");
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec("ATTACH ':memory:' AS primitive_reports");
  db.exec(readFileSync(new URL("./demo-access.sql", import.meta.url), "utf8"));
  db.exec("INSERT INTO primitive_reports.demo_access (owner, org_id, user_id) VALUES ('demo-alice', 'north', 'alice')");

  // Run the real permission query in SQLite. Model one PostgreSQL claim and two orders.
  let job, inserts = 0;
  pool.query = async (sql, [owner, id, input, result] = []) => {
    if (sql.includes("FROM primitive_reports.demo_access")) {
      return { rows: db.prepare(sql).all({ $1: owner, $2: id }) };
    }
    if (sql.startsWith("INSERT INTO")) {
      inserts++;
      job = { owner, id, input, status: "pending" };
      return { rows: [job] };
    }
    if (sql.startsWith("SELECT input, status")) {
      return { rows: job?.owner === owner && job.id === id ? [job] : [] };
    }
    if (sql.includes("WITH next_job AS")) return { rows: [{ ...job, claim_token: "lease" }] };
    if (sql.startsWith("SELECT input FROM")) return { rows: [job] };
    if (sql.includes("FROM primitive_reports.demo_orders")) {
      assert.deepEqual([owner, id], ["demo-alice", "2026-11-01"]);
      return { rows: [
        { order_id: "a", total_cents: 500, charge_cents: [500], refunded_cents: 0 },
        { order_id: "b", total_cents: 700, charge_cents: [500], refunded_cents: 0 },
      ] };
    }
    assert(sql.includes("WITH held AS") && input === "lease" && result);
    Object.assign(job, { status: "succeeded", result });
    return { rows: [job] };
  };

  const saves = [];
  t.mock.method(globalThis, "fetch", async (path, init) => {
    const request = new Request(reportOrigin + path, init);
    request.headers.set("origin", reportOrigin);
    const response = await POST(request);
    if (path === "/reports") {
      saves.push(response.status);
      throw new Error("Dropped the save reply");
    }
    return response;
  });
  const open = (month = "2026-11") => orderReport("next-november", month);
  const read = () => GET(new Request(reportOrigin + "/reports/next-november"));
  const alice = { userId: "alice", orgId: "north" };
  const save = origin => POST(new Request(reportOrigin + "/reports", {
    method: "POST", headers: { origin, "content-type": "application/json" },
    body: JSON.stringify({ id: "next-november", input: { month: "2026-11" } }),
  }));
  session = { ...alice, orgId: "south" };
  assert.equal((await save(reportOrigin)).status, 401);
  session = alice;
  assert.equal((await save("https://elsewhere.example")).status, 403);
  assert.equal(inserts, 0);

  assert.equal((await open().saveOnce()).status, "unknown");
  assert.deepEqual(saves, [202]);
  assert.equal((await open().confirm()).status, "pending");
  assert.equal((await open("2026-12").confirm()).status, "conflict");
  assert.equal((await workOne(pool, (input, key) => buildReport(pool, input, key))).status, "succeeded");

  for (const other of [{ ...alice, orgId: "south" }, { ...alice, userId: "bob" }, {}]) {
    session = other;
    assert.deepEqual(await open().confirm(), { status: "rejected", code: 401 });
    assert.equal((await read()).status, 401);
  }
  session = alice;
  const answer = await open().confirm();
  assert.equal(answer.status, "succeeded");
  assert.equal(answer.result.ordersChecked, 2);
  assert.equal(answer.result.underpaidCents, 200);
  db.exec("UPDATE primitive_reports.demo_access SET enabled = false");
  assert.deepEqual(await open().confirm(), { status: "rejected", code: 401 });
  assert.equal((await read()).status, 401);
  assert.equal((await save(reportOrigin)).status, 401);
  assert.equal(inserts, 1);
  assert.deepEqual(saves, [202]);
  t.diagnostic("One save. Recovered 2 orders, 200 cents short. Other organization and revoked grant denied.");
});
