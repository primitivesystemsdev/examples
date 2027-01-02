import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";

export const reportOrigin = "https://app.example";
export let pool, authorizedReportOwner;

function useAppImports(t) {
  const aliases = {
    "server-only": import.meta.url, "./report-access": import.meta.url,
    "../../../lib/report-access": import.meta.url,
    "../../../postgres-worker/server/route.mjs": new URL("../postgres-worker/route.mjs", import.meta.url).href,
  };
  const hooks = registerHooks({ resolve(name, context, next) {
    return Object.hasOwn(aliases, name) ? { url: aliases[name], shortCircuit: true } : next(name, context);
  } });
  t.after(() => hooks.deregister());
}

test("find a pending customer report after reopening the app with only the month", async t => {
  useAppImports(t);
  const root = mkdtempSync(join(tmpdir(), "saved-reports-"));
  const queries = [], posts = [];
  let owner = "alice", db, route;
  authorizedReportOwner = async () => owner;
  t.after(() => {
    db?.close();
    rmSync(root, { recursive: true, force: true });
  });

  async function open(page) {
    db?.close();
    db = new DatabaseSync(":memory:");
    db.prepare("ATTACH DATABASE ? AS primitive_reports").run(join(root, "reports.sqlite"));
    pool = { async query(sql, args) {
      queries.push(sql.split(" ")[0]);
      const params = Object.fromEntries(args.map((value, i) => ["$" + (i + 1), value]));
      // SQLite calls its bytewise collation BINARY.
      return { rows: db.prepare(sql.replace('COLLATE "C"', "COLLATE BINARY")).all(params) };
    } };
    route = await import(`./route.ts?${page}`);
    return import(`./client.ts?${page}`);
  }
  t.mock.method(globalThis, "fetch", async (path, init) => {
    posts.push(path);
    const request = new Request(reportOrigin + path, init);
    request.headers.set("origin", reportOrigin);
    return route.POST(request);
  });

  const first = await open("first");
  db.exec(`CREATE TABLE primitive_reports.jobs (
    owner TEXT, id TEXT, input TEXT, status TEXT DEFAULT 'pending', result TEXT, PRIMARY KEY (owner, id)
  )`);
  const month = "2026-11";
  assert.equal((await first.orderReport("customer-31", month).saveOnce()).status, "pending");

  const reopened = await open("reopened");
  const { findOrderReport } = await import("./find-order-report.ts");
  owner = "bob";
  assert.deepEqual(await findOrderReport(month), { match: "none" });
  owner = "alice";
  assert.deepEqual(await findOrderReport("2026-12"), { match: "none" });
  const saved = await findOrderReport(month);
  assert.deepEqual(saved, { match: "one", id: "customer-31", month });
  const { confirm } = reopened.orderReport(saved.id, saved.month);
  assert.deepEqual(await confirm(), { status: "pending", retryAfter: "2" });

  // A simulated worker finishes between checks. The lookup never supplies the result.
  const result = { month, ordersChecked: 1, overpaidCents: 0, underpaidCents: 0, exceptions: [] };
  db.prepare("UPDATE primitive_reports.jobs SET status = 'succeeded', result = ?").run(JSON.stringify(result));
  assert.deepEqual(await confirm(), { status: "succeeded", result });
  db.prepare(`INSERT INTO primitive_reports.jobs (owner, id, input, status)
              VALUES ('alice', 'another', ?, 'failed')`).run(JSON.stringify({ month }));
  assert.deepEqual(await findOrderReport(month), { match: "multiple" });
  assert.deepEqual(posts, ["/reports", "/reports/requests/confirm", "/reports/requests/confirm"]);
  assert.deepEqual(queries, ["INSERT", ...Array(6).fill("SELECT")]);
});

test("withhold IDs when access changes or the database is unavailable", async t => {
  useAppImports(t);
  const { findOrderReport } = await import("./find-order-report.ts");
  const month = "2026-11";
  let owner = null;
  authorizedReportOwner = async () => owner;
  pool = { query: t.mock.fn() };
  assert.deepEqual(await findOrderReport(month), { match: "denied" });
  assert.deepEqual(await findOrderReport("2026-13"), { match: "invalid" });
  assert.equal(pool.query.mock.callCount(), 0);
  owner = "alice";
  pool.query = async () => { owner = "bob"; return { rows: [{ id: "private" }] }; };
  assert.deepEqual(await findOrderReport(month), { match: "denied" });
  pool.query = async () => { throw new Error("private"); };
  assert.deepEqual(await findOrderReport(month), { match: "unknown" });
});
