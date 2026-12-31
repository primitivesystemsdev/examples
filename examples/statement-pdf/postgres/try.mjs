// A private, disposable rehearsal. This never connects to your app's database.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { hash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { PDFDocument } from "pdf-lib/dist/pdf-lib.esm.js";
import { postgresStatementLoader } from "./load.mjs";
import { postgresStatementRoute } from "./route.mjs";

const account = "AC-00102";
const viewerId = "reader";
const origin = "https://billing.example";
const path = "/statements/" + account + "/r1";
const folder = fileURLToPath(new URL("../", import.meta.url));
const cli = fileURLToPath(new URL("../../first-worker.mjs", import.meta.url));
const temp = mkdtempSync(join(folder, ".statement-"));
try {
  // The temporary directory inherits the app's pdf-lib installation.
  mkdirSync(join(temp, "jobs"));
  for (const file of ["local.mts", "jobs/statements.ts"]) {
    copyFileSync(join(folder, file), join(temp, file));
  }
  execFileSync(process.execPath, [
    cli, "--init", "--from", "./local.mts#renderStatement", "--name", "statements",
  ], { cwd: temp, env: {}, timeout: 30_000 });
  const { statementResponse } = await import(pathToFileURL(join(temp, "local.mts")).href);
  const db = new PGlite("memory://");
  try {
    await db.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
    await db.exec(readFileSync(new URL("./sample.sql", import.meta.url), "utf8"));

    await db.exec(`
      CREATE ROLE statement_app NOLOGIN;
      GRANT USAGE ON SCHEMA statement_pdf TO statement_app;
      GRANT SELECT ON statement_pdf.approved_statements, statement_pdf.statement_pages,
        statement_pdf.site_access TO statement_app;
    `);
    const client = {
      query: (sql, values) => db.transaction(async tx => {
        await tx.exec("SET TRANSACTION READ ONLY");
        await tx.exec("SET LOCAL ROLE statement_app");
        return tx.query(sql, values);
      }),
    };

    // Only this closed demo uses a fixed identity. No HTTP server is started.
    let session = { sessionId: "demo", viewerId, accountId: account };
    const handle = postgresStatementRoute({
      client, origin, statementResponse,
      readSession: async () => session,
      canSubmit: async () => true,
    });
    const visit = method => handle(new Request(origin + path, { method, headers: { origin } }));
    const load = postgresStatementLoader(client, { viewerId, account, revision: "r1" });
    const approved = await load();
    assert.deepEqual(approved.sites.map(site => site.code), ["WHX-002", "WHX-001"]);

    await assert.rejects(
      db.exec("UPDATE statement_pdf.statement_pages SET picked = picked + 1 WHERE revision = 'r1'"),
      /approved statements are immutable/,
    );

    // Deliberately discard the submit response. Keep only the original path.
    await visit("POST");
    assert.equal((await visit("GET")).status, 202);
    console.log("GET", path, "202 pending");

    // A correction gets its own revision while the first statement is waiting.
    await db.exec(`
      BEGIN;
      INSERT INTO statement_pdf.approved_statements (account, revision, month, page_count)
        VALUES ('AC-00102', 'r2', '2026-11', 1);
      INSERT INTO statement_pdf.statement_pages
        (account, revision, page_count, page, code, received, picked, returns)
        VALUES ('AC-00102', 'r2', 1, 1, 'WHX-002', 499, 1319, 3);
      COMMIT;
    `);
    assert.deepEqual(await load(), approved);

    // Pick up exactly the approved input. A different request must stay untouched.
    const input = JSON.stringify(approved);
    const worker = join(temp, "first-job-statements", "worker.mjs");
    const receipt = JSON.parse(execFileSync(process.execPath, [
      worker, "work-checked", hash("sha256", input), "--timeout-ms", "30000",
    ], { cwd: temp, env: {}, input, encoding: "utf8", timeout: 45_000 }));
    assert.equal(receipt.status, "succeeded");
    const reply = await visit("GET");
    assert.equal(reply.status, 200);
    assert.equal(reply.headers.get("Content-Type"), "application/pdf");
    const pdf = await PDFDocument.load(await reply.arrayBuffer());
    assert.equal(pdf.getPageCount(), 2);
    console.log("GET", path, "200 original two-page PDF");

    session = { ...session, accountId: "AC-00002" };
    assert.equal((await visit("GET")).status, 404);
    session = { ...session, accountId: account };
    await db.query(
      "DELETE FROM statement_pdf.site_access WHERE viewer = $1 AND account = $2 AND code = $3",
      [viewerId, account, "WHX-002"],
    );
    const denied = await visit("GET");
    assert.equal(denied.status, 404);
    assert.equal(denied.body, null);
    console.log("GET", path, "404 after one site revoked");
  } finally {
    await db.close();
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
