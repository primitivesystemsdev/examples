// A lost browser reply after the server saved its receipt. Never call approve.
import assert from "node:assert/strict";
import { hash } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";

if (import.meta.main) test("check the same report after a lost reply", async t => {
  assert.equal(process.argv.length, 2, "This rehearsal takes no input.");
  const sdk = import.meta.resolve("@primitivesystemsdev/sdk");
  assert.ok(sdk === new URL("./node_modules/@primitivesystemsdev/sdk/index.mjs", import.meta.url).href,
    "Install the SDK beside this rehearsal. Leave the app dependency alone.");
  assert.equal(hash("sha256", readFileSync(new URL(sdk))),
    "10963e6ebf49c100947418a0f62e0f9b855dcc8266793b9b912bbaca1cb5e4ee",
    "Use the reviewed @primitivesystemsdev/sdk 0.2.4 for this rehearsal.");

  // Simulate only the saved state and the remote reads. No app, keys or network.
  const owner = "demo-alice", id = "sales-1", input = { cents: [125, 250, 375] };
  const result = { totalCents: input.cents.reduce((sum, value) => sum + value, 0) };
  const digest = value => hash("sha256", JSON.stringify(value));
  const scope = {
    baseUrl: "https://primitivesystems.dev", environment: "development", backend: "aws",
    workspaceId: "ws_" + "1".repeat(32), projectId: "prj_" + "2".repeat(32),
    versionId: "ver_" + "3".repeat(32), digest: "4".repeat(64), name: "sales",
    timeoutSeconds: 30, maxAttempts: 1, reservedSeconds: 90, maxCreditMicroUsd: 9000,
  };
  const plan = { owner, id, scope, key: "00000000-0000-4000-8000-000000000001",
    inputSha256: digest(input), resultSha256: digest(result) };
  const runId = "run_" + "5".repeat(32), createdAt = "2026-01-01T00:00:00Z";
  const reviewSha256 = digest(plan);
  // Simulate a separate approval kept before the server saved the receipt.
  const approval = { owner, workspaceId: scope.workspaceId, projectId: scope.projectId, reviewSha256 };
  const receipt = JSON.stringify({ status: "accepted", plan, reviewSha256, runId, createdAt,
    binding: digest([reviewSha256, runId, createdAt]) });
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(readFileSync(new URL("../next-hosted-report/schema.sql", import.meta.url), "utf8"));
  db.prepare("INSERT INTO report_trials VALUES (?,?,?,?,?)")
    .run(owner, id, Buffer.from(JSON.stringify(input)), JSON.stringify(result), receipt);
  db.exec("PRAGMA query_only = ON");
  const query = (sql, [account, request]) => ({
    rows: db.prepare(sql).all({ $1: account, $2: request }),
  });

  const path = "/v1/runs/" + runId;
  const run = { id: runId, job: scope.name, versionId: scope.versionId, createdAt,
    statusUrl: path, lineage: null };
  const done = { status: "succeeded", costMicroUsd: 6000, artifacts: [],
    usage: { reservedSeconds: 90, settlementCount: 1, settledAt: "2026-01-01T00:00:11Z" },
    attempts: [{ id: "attempt-1", launched: true, status: "succeeded", exitCode: 0 }] };
  const calls = [];
  let pending = true;
  t.mock.method(globalThis, "fetch", async (url, init) => {
    const request = new Request(url, init);
    calls.push(request.method + " " + url);
    assert.equal(request.method, "GET");
    if (url === scope.baseUrl + "/v1/me") return Response.json({
      workspaceId: scope.workspaceId, projectId: scope.projectId, backend: scope.backend,
      environment: scope.environment, expiresAt: null, scopes: ["read"],
    });
    if (url === scope.baseUrl + path) return Response.json(pending
      ? { ...run, status: "running", finishedAt: null }
      : { ...run, ...done, error: null, finishedAt: "2026-01-01T00:00:10Z", output: result });
    if (url === scope.baseUrl + path + "/evidence") {
      return Response.json({ ...done, backend: scope.backend, runId, attemptCount: 1 });
    }
    throw Error("Unexpected request");
  });

  const { reportActions, checkRecorded } = await import("../next-hosted-report/report.mjs");
  // New action instance on each visit. Never take the owner from the browser.
  const check = account => reportActions(query, async (request, action) =>
    request === id && action === "check" ? { owner: account, apiKey: "fixture-only" } : null
  ).check(id);
  // Private operator check only. No staging files and no charge in the browser reply.
  const checkCharge = allowed => checkRecorded(query, async request =>
    allowed && request === id ? { ...approval, apiKey: "fixture-only" } : null, id);
  assert.deepEqual(await check("demo-bob"), { status: "missing" });
  assert.deepEqual(await checkCharge(false), { status: "unverified" });
  assert.deepEqual(calls, []);
  assert.deepEqual(await check(owner), { status: "pending" });
  assert.deepEqual(await checkCharge(true), { status: "pending" });
  pending = false;
  const answer = await check(owner);
  assert.deepEqual(answer, { status: "matched", result: { totalCents: 750 } });
  const settled = await checkCharge(true);
  assert.deepEqual(settled, { status: "matched", verifiedCostMicroUsd: 6000 });
  const me = "GET " + scope.baseUrl + "/v1/me", get = "GET " + scope.baseUrl + path;
  const complete = [me, get, get + "/evidence"];
  assert.deepEqual(calls, [me, get, me, get, ...complete, ...complete]);
  assert.equal(db.prepare("SELECT receipt FROM report_trials").get().receipt, receipt);
  t.diagnostic(`Other owner: missing. Original owner: pending, then matched. Sales total: ${answer.result.totalCents} cents. Zero submissions.`);
  const usd = micro => "$" + (micro / 1_000_000).toFixed(6);
  t.diagnostic(`Simulated operator check. Approved hold ${usd(scope.maxCreditMicroUsd)}. Settled cost ${usd(settled.verifiedCostMicroUsd)}.`);
});
