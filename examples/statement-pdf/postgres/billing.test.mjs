// From examples/statement-pdf with the renderer and postgres/ dependencies installed.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { render } from "../jobs/statements.ts";
import { copyApprovedPages } from "../shared/billing.mjs";
import { sharedStatementResponse } from "../shared/response.mjs";
import { workOneStatement } from "../shared/worker.mjs";
import { postgresStatementRoute } from "./route.mjs";

test("refresh gets the approved PDF even after a correction, until access changes", async t => {
  const db = new PGlite("memory://");
  t.after(() => db.close());
  for (const file of ["./schema.sql", "../../postgres-worker/schema.sql"]) {
    await db.exec(readFileSync(new URL(file, import.meta.url), "utf8"));
  }
  await db.exec(`
    CREATE SCHEMA billing;
    CREATE TABLE billing.approved_usage (
      account text, revision text, month text, page integer, code text,
      received integer, picked integer, returns integer,
      PRIMARY KEY (account, revision, page)
    );
    INSERT INTO billing.approved_usage VALUES
      ('AC-00102','r1','2026-11',2,'WHX-001',440,1240,0),
      ('AC-00103','r1','2026-11',1,'WHX-002',900,1500,4),
      ('AC-00102','r1','2026-11',1,'WHX-002',493,1319,3);
  `);
  const account = "AC-00102";
  const approval = { account, month: "2026-11", revision: "r1", pageCount: 2 };
  await assert.rejects(copyApprovedPages(db, { ...approval, account: "AC-00103" }), /do not match/);
  await assert.rejects(copyApprovedPages(db, { ...approval, month: "2026-12" }), /do not match/);
  assert.deepEqual((await db.query("SELECT * FROM statement_pdf.approved_statements")).rows, []);
  await copyApprovedPages(db, approval);

  const origin = "https://billing.example";
  const handle = postgresStatementRoute({
    client: db, origin, statementResponse: sharedStatementResponse(db),
    readSession: async () => ({ sessionId: "s1", viewerId: "reader", accountId: account }),
    canSubmit: async () => true,
  });
  const visit = (method = "GET", id = account) => handle(new Request(
    origin + "/statements/" + id + "/r1", { method, headers: { origin } },
  ));
  assert.equal((await visit("POST")).status, 404); // Copying pages never grants access.
  assert.deepEqual((await db.query("SELECT id FROM primitive_reports.jobs")).rows, []);
  await db.exec(`INSERT INTO statement_pdf.site_access VALUES
    ('reader','AC-00102','WHX-001'), ('reader','AC-00102','WHX-002')`);
  await visit("POST"); // Discard the response.
  await db.exec(`INSERT INTO billing.approved_usage VALUES
    ('AC-00102','r2','2026-11',1,'WHX-002',499,1319,3)`);
  await copyApprovedPages(db, { ...approval, revision: "r2", pageCount: 1 });

  assert.equal((await visit()).status, 202);
  assert.equal((await workOneStatement(db)).status, "succeeded");
  const expected = await render({ account, month: approval.month, sites: [
    { code: "WHX-002", received: 493, picked: 1319, returns: 3 },
    { code: "WHX-001", received: 440, picked: 1240, returns: 0 },
  ] }, new AbortController().signal);
  for (let i = 0; i < 2; i++) {
    const reply = await visit();
    assert.equal(reply.status, 200);
    assert.deepEqual(new Uint8Array(await reply.arrayBuffer()), expected);
  }
  assert.equal((await visit("GET", "AC-00103")).status, 404);
  await db.exec("DELETE FROM statement_pdf.site_access WHERE code = 'WHX-002'");
  assert.equal((await visit()).status, 404);
  assert.deepEqual((await db.query("SELECT attempts FROM primitive_reports.jobs")).rows, [{ attempts: 1 }]);
});
