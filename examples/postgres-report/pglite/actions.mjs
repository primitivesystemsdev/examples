// Exercise the installed Server Action bodies in a disposable app, without Next.js transport.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { installActions } from "../../next-postgres/bills/install-actions.mjs";
import { installBills } from "../install.mjs";

const cwd = process.cwd();
const dir = mkdtempSync(join(realpathSync(tmpdir()), "next-bills-"));
const file = path => pathToFileURL(join(dir, path)).href;
try {
  process.chdir(dir);
  writeFileSync("package.json", '{"type":"module"}');
  mkdirSync("src/app", { recursive: true });
  mkdirSync("src/lib");
  // Synthetic, initially signed out. This file stays in the scratch app.
  writeFileSync("src/lib/billing.ts", `
    export const session = {};
    export const verifiedBillingAccess = () => session.viewer;
    export const findApprovedStatement = (viewer, id) =>
      viewer === session.viewer && session.statement?.id === id ? session.statement : null;
    export const pool = { query: (...args) => session.query(...args) };
  `);
  installBills();
  installActions(["--write", "src/app/_bills"]);
  process.chdir(cwd);

  const { session } = await import(file("src/lib/billing.ts"));
  const actionURL = file("src/app/_bills/actions.ts");
  // Resolve only the two extensionless TypeScript imports normally handled by Next.js.
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (context.parentURL === actionURL && ["../../lib/billing", "./overdue"].includes(specifier)) {
        return next(specifier + ".ts", context);
      }
      return next(specifier, context);
    },
  });
  const { startBills, checkBills } = await import(actionURL).finally(() => hooks.deregister());
  const { workOne, reportSchema } = await import(file("postgres-worker/server/queue.mjs"));
  const { buildReport } = await import(file("postgres-worker/server/query.mts"));

  const db = new PGlite("memory://");
  try {
    await db.exec(readFileSync(join(dir, "postgres-worker/server/schema.sql"), "utf8"));
    await db.exec(`
      CREATE TABLE public.sample_bills (owner text, due date, paid boolean);
      INSERT INTO public.sample_bills VALUES
        ('alice','2026-11-10',false), ('alice','2026-11-20',false), ('bob','2026-11-20',false);
    `);
    let inserts = 0;
    let revoke = false;
    session.query = async (sql, values) => {
      const reply = await db.query(sql, values);
      if (sql.startsWith("INSERT")) {
        inserts++;
        throw new Error("Lost the committed reply");
      }
      if (revoke) session.viewer = null;
      return reply;
    };
    const id = "due-1";
    session.statement = { owner: "alice", id, before: "2026-12-01" };
    assert.deepEqual(await checkBills(id), { status: "denied" });
    session.viewer = { owner: "alice", canReadOverdue: true, canStartOverdue: false };
    assert.deepEqual(await startBills(id), { status: "denied" });
    assert.deepEqual(await checkBills(id), { status: "missing" });
    session.viewer.canStartOverdue = true;
    assert.deepEqual(await startBills(id), { status: "unknown" });
    assert.deepEqual(await checkBills(id), { status: "pending" });

    // Explicit worker pass. Neither action starts it.
    const worked = await workOne(db, (input, { owner }) => db.transaction(async tx => {
      await tx.exec("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY");
      return buildReport(tx, { input, owner });
    }));
    assert.equal(worked.status, "succeeded");
    const saved = await checkBills(id);
    assert.deepEqual(saved, { status: "succeeded", overdue: 2 });
    session.viewer.owner = "bob";
    assert.deepEqual(await checkBills(id), { status: "denied" });
    session.viewer.owner = "alice";
    revoke = true;
    const revoked = await checkBills(id);
    assert.deepEqual(revoked, { status: "denied" });
    assert.equal(inserts, 1);
    const { rows } = await db.query(`SELECT owner, id, attempts FROM ${reportSchema}.jobs`);
    assert.deepEqual(rows, [{ owner: "alice", id, attempts: 1 }]);
    console.log(JSON.stringify({ inserts, saved: saved.overdue, revoked: revoked.status }));
  } finally {
    await db.close();
  }
} finally {
  process.chdir(cwd);
  rmSync(dir, { recursive: true, force: true });
}
