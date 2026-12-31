// Closed, synthetic demo using a dedicated local PostgreSQL database. No HTTP listener.
import assert from "node:assert/strict";
import { lstatSync } from "node:fs";
import { join } from "node:path";
import { Pool } from "pg";
import { PDFDocument } from "pdf-lib/dist/pdf-lib.esm.js";
import { postgresStatementRoute } from "../postgres/route.mjs";
import { sharedStatementResponse } from "./response.mjs";
import { workOneStatement } from "./worker.mjs";

const [, , action, ...extra] = process.argv;
const { PGHOST: host, PGPORT: port, PGUSER: user, PGDATABASE: database } = process.env;
if (!["request", "check", "work"].includes(action) || extra.length ||
    database !== "primitive_statement_trial" || !host?.startsWith("/") || !user ||
    !/^[1-9][0-9]{0,4}$/.test(port ?? "") || Number(port) > 65535 ||
    !lstatSync(join(host, ".s.PGSQL." + port)).isSocket()) {
  throw new Error("Use request, check or work in the disposable local database. See shared/README.md.");
}

const pool = new Pool({ host, port: Number(port), user, database, ssl: false, max: 1,
  connectionTimeoutMillis: 3000, statement_timeout: 5000 });
const origin = "https://billing.example";
const path = "/statements/AC-00102/r1";

async function app() {
  // Fixed identity for the synthetic fixture only. A real app supplies live checks.
  const handle = postgresStatementRoute({
    client: pool, origin,
    readSession: async () => ({ viewerId: "reader", sessionId: "sample", accountId: "AC-00102" }),
    canSubmit: async () => true,
    statementResponse: sharedStatementResponse(pool),
  });
  const visit = method => handle(new Request(origin + path, { method, headers: { origin } }));
  if (action === "request") {
    if ((await visit("GET")).status !== 404) throw new Error("Use check on the existing request.");
    // Discard the reply. Only the original URL survives in the next process.
    await visit("POST");
    console.log("Reply discarded. Run check on", path);
    return;
  }
  const reply = await visit("GET");
  if (reply.status === 200) {
    assert.equal(reply.headers.get("content-type"), "application/pdf");
    const pdf = await PDFDocument.load(await reply.arrayBuffer());
    assert.equal(pdf.getPageCount(), 2);
    console.log("GET", path, "200 original two-page PDF");
  } else if (reply.status === 202 || reply.status === 404) {
    console.log("GET", path, reply.status, reply.status === 202 ? "pending" : "missing or access denied");
  } else {
    throw new Error("Check failed (" + reply.status + "). Stop and inspect the original request.");
  }
}

try {
  if (action === "work") {
    const result = await workOneStatement(pool);
    console.log("Worker", result.status);
    if (result.status !== "succeeded") process.exitCode = 1;
  } else {
    await app();
  }
} finally {
  await pool.end();
}
