// Offline only. The real SDK reads an in-memory fixture. No sender or hosted job.
import assert from "node:assert/strict";
import { hash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { Jobs } from "@primitivesystemsdev/sdk";
import { PDFDocument } from "pdf-lib/dist/pdf-lib.esm.js";
import { snapshot } from "../fixture.mjs";
import { reserveStatement, recordReceipt } from "./record.mjs";
import manifest from "../jobs/statements.json" with { type: "json" };
import { render } from "../jobs/statements.ts";
import { hostedPickup } from "./pickup.mjs";
import { postgresStatementRoute } from "./route.mjs";
import { nextStatementDownload } from "./next-download.mjs";
import { getStatement } from "../next/status.mjs";

const origin = "https://statements.invalid";
const me = { workspaceId: "ws_" + "a".repeat(32), projectId: "prj_" + "b".repeat(32),
  environment: "development", scopes: ["read"] };
const revision = "r7";
const versionId = "ver_" + "c".repeat(32);
const job = manifest.name;

// Stand in for the approval transaction. No SDK calls, even for estimates.
async function approve(db, input) {
  const { account, month, sites } = input;
  const pdf = await render(input, new AbortController().signal);
  const approval = {
    origin, workspaceId: me.workspaceId, projectId: me.projectId, versionId, revision,
    inputSha256: hash("sha256", JSON.stringify(input)), pdfSha256: hash("sha256", pdf), bytes: pdf.length,
    bundleSha256: "1".repeat(64), ceilingMicroUsd: 36000,
  };
  const active = { ...manifest, id: versionId, digest: approval.bundleSha256, active: true };
  const checks = {
    origin, me: { ...me, scopes: ["read", "run"] },
    target: { name: job, activeVersionId: versionId, versions: [active] },
    estimate: { reservedSeconds: 360, microUsdPerSecond: 100, maxCreditMicroUsd: 36000 },
    usage: { currency: "USD", availableSeconds: 400, remainingProjectSeconds: 360, microUsdPerSecond: 100 },
  };
  await db.transaction(async tx => {
    await tx.query("INSERT INTO statement_pdf.approved_statements VALUES ($1,$2,$3,$4)",
      [account, revision, month, sites.length]);
    await tx.query(`
      INSERT INTO statement_pdf.statement_pages
      SELECT $1, $2, $3, page, site->>'code', (site->>'received')::int,
             (site->>'picked')::int, (site->>'returns')::int
      FROM json_array_elements($4) WITH ORDINALITY AS t(site, page)`,
      [account, revision, sites.length, JSON.stringify(sites)]);
    await tx.query(`INSERT INTO statement_pdf.site_access
      SELECT 'reader', account, code FROM statement_pdf.statement_pages WHERE account = $1`, [account]);
  });
  const session = { accountId: account, viewerId: "reader" };
  const reserve = () => reserveStatement(db, approval, session, checks);
  await assert.rejects(reserveStatement(db, approval, { ...session, viewerId: "other" }, checks));
  await assert.rejects(reserveStatement(db, { ...approval, ceilingMicroUsd: 1 }, session, checks));
  const attempts = await Promise.all([reserve(), reserve()]);
  assert.equal(attempts.filter(Boolean).length, 1);
  const saved = attempts.find(Boolean);
  assert.deepEqual(saved.plan.params.input, input);
  assert.equal(await reserve(), null);
  return { pdf, saved };
}

test("pickup reads only the saved run and checks every site again before returning 50 pages", async t => {
  const db = new PGlite("memory://");
  t.after(() => db.close());
  for (const file of ["schema.sql", "receipt.sql"]) {
    await db.exec(readFileSync(new URL(file, import.meta.url), "utf8"));
  }
  const { account } = snapshot;
  const other = "AC-00103";
  const { pdf, saved } = await approve(db, snapshot);
  await approve(db, { ...snapshot, account: other, sites: snapshot.sites.slice(0, 1) });
  const id = "run_" + "d".repeat(32);
  const file = { id: "art_" + "e".repeat(32), name: "statements.pdf", contentType: "application/octet-stream",
    digest: hash("sha256", pdf), size: pdf.length, expiresAt: new Date(Date.now() + 60000).toISOString() };
  const run = { id, job, versionId, status: "queued" };
  const calls = [];
  let offline = true, revoke = false;
  t.mock.method(globalThis, "fetch", async (url, { method, body }) => {
    calls.push(method + " " + url);
    assert.equal(body, undefined);
    if (offline) throw new Error("Connection lost");
    if (url === origin + "/v1/me") return Response.json(me);
    if (url === origin + "/v1/runs/" + id) return Response.json(run);
    assert.equal(url, origin + "/v1/artifacts/" + file.id + "/download");
    if (revoke) await db.query("DELETE FROM statement_pdf.site_access WHERE account=$1 AND code=$2",
      [account, snapshot.sites.at(-1).code]);
    return new Response(pdf);
  });

  // Only the fixture above can write. Each app query sees current grants.
  const client = { query: (sql, args) => db.transaction(async tx => {
    await tx.exec("SET TRANSACTION READ ONLY");
    return tx.query(sql, args);
  }) };
  const reader = new Jobs({ baseUrl: origin, apiKey: "synthetic-reader", retries: 0, timeoutMs: 3000 });
  const visit = (accountId, target = accountId, method = "GET") => postgresStatementRoute({
    client, statementResponse: hostedPickup(client, reader),
    readSession: async () => ({ accountId, viewerId: "reader", sessionId: "s1" }),
  })(new Request("https://billing.example/statements/" + target + "/" + revision, { method }));

  // One explicit click. Pass the same Request to the mounted Next handler.
  const basePath = "/portal";
  let session = { accountId: account, viewerId: "reader", sessionId: "s1" };
  const GET = nextStatementDownload({
    client, readSession: () => session, statementResponse: hostedPickup(client, reader),
  });
  async function click(status, state, lost = false) {
    const requests = [];
    let attempts = 0;
    const result = await getStatement({ account, revision, basePath,
      async fetchImpl(path, init) {
        attempts++;
        const request = new Request(new URL(path, "https://billing.example"), init);
        const response = await GET(request, { params: Promise.resolve({ account, revision }) });
        requests.push([request.method, request.url, response.status, response.body === null,
          response.headers.get("cache-control")]);
        if (lost) throw new TypeError("Lost reply");
        return response;
      },
    });
    assert.equal(attempts, 1);
    assert.equal(typeof result.message, "string");
    assert.doesNotMatch(result.message, /run_|art_|%PDF-/);
    assert.deepEqual(requests, [["GET",
      `https://billing.example/portal/api/statements/${account}/${revision}/pdf`, status, status !== 200, "private, no-store"]]);
    assert.equal(result.state, state);
    if (state !== "ready") assert.deepEqual(Object.keys(result).sort(), ["message", "state"]);
    return result;
  }

  await click(409, "review"); // Outcome unknown, no receipt.
  const receipt = { id, versionId, job };
  await assert.rejects(recordReceipt(db, { ...saved, account: other }, receipt));
  await assert.rejects(recordReceipt(db, saved, { ...receipt, versionId: "ver_" + "9".repeat(32) }));
  assert.deepEqual(await recordReceipt(db, saved, receipt), receipt);
  await assert.rejects(recordReceipt(db, saved, receipt));
  assert.equal((await visit(other)).status, 409); // Same revision, different account.
  assert.equal((await visit(other, account)).status, 404);
  assert.equal((await visit(account, account, "POST")).status, 403);
  assert.deepEqual(calls, []);

  const lookup = ["GET " + origin + "/v1/me", "GET " + origin + "/v1/runs/" + id];
  await click(503, "unverified");
  assert.deepEqual(calls.splice(0), [lookup[0]]); // No retry after a lost GET.
  offline = false;
  await click(202, "unknown", true);
  assert.deepEqual(calls.splice(0), lookup);
  await click(202, "pending");
  assert.deepEqual(calls.splice(0), lookup);
  Object.assign(run, { status: "succeeded", finishedAt: new Date().toISOString(), artifacts: [file],
    output: { pages: 50, receipt: "commit-1", artifactId: file.id } });
  const download = [...lookup, "GET " + origin + "/v1/artifacts/" + file.id + "/download"];
  const { blob, filename } = await click(200, "ready");
  assert.equal(filename, `statement-${account}-${revision}.pdf`);
  assert.equal(blob.type, "application/pdf");
  const bytes = new Uint8Array(await blob.arrayBuffer());
  assert.deepEqual(bytes, pdf);
  assert.equal((await PDFDocument.load(bytes)).getPageCount(), 50);
  assert.deepEqual(calls.splice(0), download);

  revoke = true;
  await click(404, "unavailable"); // Access changed while fetching the PDF.
  assert.deepEqual(calls.splice(0), download);
  await click(404, "unavailable");
  session = null;
  await click(401, "signin");
  assert.deepEqual(calls, []);
});
