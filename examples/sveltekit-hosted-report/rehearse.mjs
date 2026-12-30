// node --no-global-search-paths examples/sveltekit-hosted-report/rehearse.mjs
// Real local calculation, receipt actions, SDK and reader. No SvelteKit server.
import assert from "node:assert/strict";
import { hash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

if (!import.meta.main || process.argv.length !== 2) throw Error("Run the rehearsal directly without arguments.");

const here = import.meta.dirname;
const read = file => readFileSync(join(here, file));
const sha = data => hash("sha256", data);
const owner = "demo-alice", id = "report-1", name = "latency";
const workspaceId = "ws_" + "1".repeat(32), projectId = "prj_" + "2".repeat(32);
const versionId = "ver_" + "3".repeat(32), digest = "4".repeat(64);
const target = { baseUrl: "https://primitivesystems.dev", environment: "development", projectId };
const timeoutSeconds = 30, reservedSeconds = 90, maxCreditMicroUsd = 9000;
const expected = { region: "São Paulo", requests: 20, p95Ms: 260, overBudget: 2 };
const originalBytes = read("../own-function/sample.json");

// Replace fetch before importing the SDK. Only the fixture routes below exist.
const runId = "run_" + "5".repeat(32);
const run = { id: runId, job: name, versionId, status: "queued",
  createdAt: "2026-01-01T00:00:00Z", statusUrl: "/v1/runs/" + runId };
const done = { status: "succeeded", costMicroUsd: 6000, artifacts: [],
  usage: { reservedSeconds, settlementCount: 1, settledAt: "2026-01-01T00:00:11Z" },
  attempts: [{ id: "attempt-1", status: "succeeded", launched: true, exitCode: 0 }] };
const identity = scopes => ({ projectId, workspaceId, backend: "aws", environment: "development",
  expiresAt: null, scopes });
const create = "POST /v1/jobs/latency/runs";
let replies = [], token, submissions = 0, calls = 0;
globalThis.fetch = async (url, init) => {
  calls++;
  const req = new Request(url, init);
  assert.ok(replies.length > 0, "Unexpected request");
  const [route, body, input] = replies.shift();
  assert.equal(url, target.baseUrl + new URL(url).pathname);
  assert.equal(req.method + " " + new URL(url).pathname, route);
  assert.ok(req.redirect === "error" && req.headers.get("authorization") === "Bearer " + token);
  if (input) assert.deepEqual(await req.json(), input);
  if (route === create) {
    assert.equal(++submissions, 1);
    assert.ok(req.headers.has("idempotency-key"));
  }
  return Response.json(body, { status: route === create ? 202 : 200 });
};

function sample(savedResult) {
  // A simulated CLI stage and deployment, with the actual input and answer digests.
  const comparison = { name, inputSha256: sha(originalBytes), resultSha256: sha(JSON.stringify(savedResult)),
    sourceSha256: sha(read("../own-function/src/report.ts")),
    entrySha256: sha("fixture entry"), manifestSha256: sha("fixture manifest") };
  const files = [{ file: "jobs/latency.ts", digest: comparison.entrySha256 },
    { file: "jobs/latency.json", digest: comparison.manifestSha256 },
    { file: "jobs/calculation.ts", digest: comparison.sourceSha256 }];
  const plan = { schemaVersion: 1, name, operation: "deploy", digest, planId: "plan_" + "6".repeat(32) };
  const preview = { ...plan, mode: "offline", backend: "local-process", status: "preview", target, files,
    entry: "jobs/latency.ts", timeoutSeconds, maxAttempts: 1, priceRevision: "usage-usd-1",
    reservedSeconds, maxCreditMicroUsd, maxIncrementalMicroUsd: 0 };
  const deployed = { ...plan, mode: "hosted", status: "active", backend: "aws", versionId,
    scope: { ...target, backend: "aws" } };
  return { owner, id, workspaceId, projectId, comparison, originalBytes, savedResult, preview, deployed };
}

// SQLite stands in for PostgreSQL. Each statement commits before the next call.
const queryFor = db => (sql, args) => ({
  rows: db.prepare(sql).all(Object.fromEntries(args.map((v, i) => ["$" + (i + 1), v]))),
});

async function approve(path) {
  const { buildReport } = await import("../own-function/src/report.ts");
  const { prepareReport, reportActions } = await import("../next-hosted-report/report.mjs");
  const saved = buildReport(JSON.parse(originalBytes));
  assert.deepEqual(saved, expected);
  const db = new DatabaseSync(path);
  try {
    db.exec(read("../next-hosted-report/schema.sql").toString());
    const query = queryFor(db);
    const review = await prepareReport(query, sample(saved));
    const actions = reportActions(query, (key, action) =>
      key === id && action === "approve" ? { owner, apiKey: "demo-approve" } : null);
    assert.equal(calls, 0);
    token = "demo-approve";
    replies = [
      ["GET /v1/me", identity(["read", "run"])],
      ["POST /v1/estimates", { reservedSeconds, maxCreditMicroUsd }, { timeoutSeconds, maxAttempts: 1 }],
      ["GET /v1/usage", { currency: "USD", availableSeconds: reservedSeconds, remainingProjectSeconds: reservedSeconds }],
      ["GET /v1/jobs", { items: [{ name, activeVersionId: versionId,
        versions: [{ id: versionId, name, digest, active: true, timeoutSeconds, maxAttempts: 1 }] }] }],
      [create, run, { input: JSON.parse(originalBytes) }],
    ];
    await actions.approve(id, review.reviewSha256); // Simulate losing the reply after the server saves the receipt.
    assert.equal(submissions, 1);
    assert.equal(replies.length, 0);
  } finally { db.close(); }
  console.log("Local calculation matched. Dropped the reply to one simulated approval of report-1.");
}

async function reopen(path) {
  token = "demo-read";
  const { latencyReader } = await import("./read.server.mjs");
  const db = new DatabaseSync(path, { readOnly: true });
  try {
    const check = account => latencyReader({
      query: queryFor(db),
      authorize: key => key === id ? { owner: account, apiKey: "demo-read" } : null,
    })(id);
    assert.deepEqual(await check("demo-bob"), { status: "missing" });
    assert.equal(calls, 5); // The other account made no SDK request.
    const me = ["GET /v1/me", identity(["read"])];
    const status = "GET " + run.statusUrl;
    replies = [
      me, [status, { ...run, lineage: null, finishedAt: null }],
      me, [status, { ...run, ...done, lineage: null, error: null, finishedAt: "2026-01-01T00:00:10Z", output: expected }],
      [status + "/evidence", { ...done, backend: "aws", runId, attemptCount: 1 }],
    ];
    assert.deepEqual(await check(owner), { status: "pending" });
    const answer = await check(owner);
    assert.deepEqual(answer, { status: "matched", requests: 20, p95Ms: 260, overBudget: 2 });
    assert.equal(submissions, 1);
    assert.equal(replies.length, 0);
    assert.equal(calls, 10);
    console.log("Another owner saw no report. The original owner saw pending, then", JSON.stringify(answer));
  } finally { db.close(); }
}

console.log("Offline demo. Synthetic approval, deployment and SDK replies. No upload or credit use.");
let step = "Check local SDK 0.2.4 under examples/bring-a-job or the checkout root.";
try {
  const helper = createRequire(join(here, "../bring-a-job/hosted.mjs"));
  const entry = helper.resolve("@primitivesystemsdev/sdk");
  assert.ok(["../bring-a-job", "../.."].some(dir =>
    entry === join(here, dir, "node_modules/@primitivesystemsdev/sdk/index.mjs")));
  assert.equal(JSON.parse(readFileSync(join(dirname(entry), "package.json"))).version, "0.2.4");
  assert.equal(sha(readFileSync(entry)), "10963e6ebf49c100947418a0f62e0f9b855dcc8266793b9b912bbaca1cb5e4ee");
  step = "Check the sample, local calculation and simulated approval.";
  const root = mkdtempSync(join(tmpdir(), "latency-"));
  try {
    const path = join(root, "trial.sqlite");
    await approve(path);
    step = "Check the original receipt, owner and run evidence. Do not submit again.";
    await reopen(path);
  } finally { rmSync(root, { recursive: true, force: true }); }
} catch {
  console.error("Rehearsal failed.", step);
  process.exitCode = 1;
}
