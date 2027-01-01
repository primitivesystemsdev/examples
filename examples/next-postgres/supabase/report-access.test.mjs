import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";

// Each server client captures one request's identity. A cached client would keep Alice.
let identity;
export async function createClient() {
  const current = identity;
  return { auth: { getUser: async () => current } };
}
export class Pool { on() {} }

test("a new Supabase grant cannot transfer a saved order report", async t => {
  const aliases = {
    "server-only": import.meta.url, pg: import.meta.url, "@/lib/supabase/server": import.meta.url,
    "../../../lib/report-access": new URL("./report-access.ts", import.meta.url).href,
    "../../../postgres-worker/server/route.mjs": new URL("../../postgres-worker/route.mjs", import.meta.url).href,
  };
  const hooks = registerHooks({ resolve(name, context, next) {
    return Object.hasOwn(aliases, name) ? { url: aliases[name], shortCircuit: true } : next(name, context);
  } });
  t.after(() => hooks.deregister());
  const { GET, POST } = await import("../route.ts");
  const { pool, reportOrigin } = await import("./report-access.ts");

  // Execute the queue's insert and lookup SQL against an in-memory subset of the schema.
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(`ATTACH ':memory:' AS primitive_reports;
    CREATE TABLE primitive_reports.jobs (
      owner TEXT, id TEXT, input TEXT, status TEXT DEFAULT 'pending', result TEXT, PRIMARY KEY (owner, id)
    )`);
  let saves = 0;
  pool.query = async (sql, args) => {
    if (sql.startsWith("INSERT INTO")) saves++;
    const values = Object.fromEntries(args.map((value, i) => ["$" + (i + 1), value]));
    return { rows: db.prepare(sql).all(values) };
  };

  const alice = "11111111-1111-4111-8111-111111111111";
  const bob = "22222222-2222-4222-8222-222222222222";
  const signedIn = id => ({ data: { user: { id } }, error: null });
  const url = reportOrigin + "/reports";
  const read = () => GET(new Request(url + "/next-november"));
  const post = (path, month = "2026-11") => POST(new Request(url + path, {
    method: "POST", headers: { origin: reportOrigin, "content-type": "application/json" },
    body: JSON.stringify({ id: "next-november", input: { month } }),
  }));
  const confirm = month => post("/requests/confirm", month);
  for (const key of ["NODE_ENV", "REPORT_USER_ID"]) {
    const before = process.env[key];
    t.after(() => {
      if (before === undefined) delete process.env[key];
      else process.env[key] = before;
    });
  }
  process.env.NODE_ENV = "development";
  process.env.REPORT_USER_ID = alice;
  identity = signedIn(alice);
  assert.equal((await post("")).status, 202); // Discard the reply. Only read from here.
  assert.equal(db.prepare("SELECT owner FROM primitive_reports.jobs").get().owner, alice);

  identity = signedIn(bob);
  assert.equal((await read()).status, 401);
  assert.equal((await confirm()).status, 401);
  process.env.REPORT_USER_ID = bob;
  assert.equal((await read()).status, 404);
  assert.equal((await confirm()).status, 404);

  process.env.REPORT_USER_ID = alice;
  identity = { data: { user: null }, error: { name: "AuthSessionMissingError" } };
  assert.equal((await read()).status, 401);
  identity = { data: { user: { id: alice, is_anonymous: true } }, error: null };
  assert.equal((await read()).status, 401);
  identity = { ...signedIn(alice), error: { status: 503 } };
  assert.equal((await confirm()).status, 503);
  identity = signedIn(alice);
  assert.equal((await confirm("2026-12")).status, 409);
  assert.deepEqual(await (await confirm()).json(), { status: "pending" });
  assert.equal(saves, 1);
  process.env.NODE_ENV = "production";
  assert.equal((await read()).status, 401);
});
