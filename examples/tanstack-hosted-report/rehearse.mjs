// Run this file directly in the offline kit. Real forecast, handler and SDK.
// SQLite stands in for PostgreSQL. Sessions, deployment and all SDK replies are synthetic.
import assert from "node:assert/strict";
import { execFileSync, fork } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const checking = process.connected === true && process.argv[2] === "check";
const changedAnswer = !checking && process.argv[2] === "--changed-answer";
if (!import.meta.main || process.argv.length !== (checking || changedAnswer ? 3 : 2)) {
  throw Error("Run node examples/tanstack-hosted-report/rehearse.mjs with no arguments or only --changed-answer.");
}
const here = import.meta.dirname;
const id = "report-1", owner = "demo-alice", name = "forecast";
const expected = { trials: 10000, stockouts: 623, totalShortfall: 9774 };
const workspaceId = "ws_" + "1".repeat(32), projectId = "prj_" + "2".repeat(32);
const versionId = "ver_" + "3".repeat(32), digest = "4".repeat(64);
const target = { baseUrl: "https://primitivesystems.dev", environment: "development", projectId };
const timeoutSeconds = 120, reservedSeconds = 180, maxCreditMicroUsd = 18000;
const runId = "run_" + "5".repeat(32);
const run = { id: runId, versionId, job: name, status: "queued",
  statusUrl: "/v1/runs/" + runId, createdAt: "2026-01-01T00:00:00Z" };
const done = { status: "succeeded", costMicroUsd: 6000, artifacts: [],
  usage: { reservedSeconds, settlementCount: 1, settledAt: "2026-01-01T00:00:11Z" },
  attempts: [{ id: "attempt-1", launched: true, status: "succeeded", exitCode: 0 }] };

// Replace fetch before loading the SDK in either process. No network fallback.
let submissions = 0, reads = 0, sdkRequests = 0;
globalThis.fetch = async (url, init) => {
  sdkRequests++; // Count even a failed preflight. The handler catches SDK errors.
  const req = new Request(url, init);
  assert.equal(new URL(url).origin, target.baseUrl);
  assert.equal(req.headers.get("authorization"), checking ? "Bearer mock-read" : "Bearer mock-run");
  if (checking) assert.equal(req.method, "GET");
  switch (req.method + " " + new URL(url).pathname) {
    case "GET /v1/me": return Response.json({ workspaceId, projectId, backend: "aws", environment: "development",
      expiresAt: null, scopes: checking ? ["read"] : ["read", "run"] });
    case "POST /v1/estimates": return Response.json({ reservedSeconds, maxCreditMicroUsd });
    case "GET /v1/usage": return Response.json({ currency: "USD", availableSeconds: 180, remainingProjectSeconds: 180 });
    case "GET /v1/jobs": return Response.json({ items: [{ name, activeVersionId: versionId,
      versions: [{ name, id: versionId, digest, active: true, timeoutSeconds, maxAttempts: 1 }] }] });
    case "POST /v1/jobs/forecast/runs":
      assert.equal(++submissions, 1);
      assert.deepEqual(await req.json(), { input: { seed: 2026, stock: 350, trials: 10000 } });
      return Response.json(run, { status: 202 });
    case "GET " + run.statusUrl:
      if (++reads === 1) return Response.json({ ...run, lineage: null, finishedAt: null });
      return Response.json({ ...run, ...done, lineage: null, error: null, finishedAt: "2026-01-01T00:00:10Z", output: expected });
    case "GET " + run.statusUrl + "/evidence":
      return Response.json({ ...done, backend: "aws", runId, attemptCount: 1 });
    default: throw Error("Unexpected SDK request in the rehearsal.");
  }
};
const fromHelper = createRequire(join(here, "../bring-a-job/hosted.mjs"));
// Use only a reviewed SDK in this checkout. The helper-local install wins.
const sdk = ["../bring-a-job", "../.."].map(dir => join(here, dir, "node_modules/@primitivesystemsdev/sdk"))
  .find(dir => existsSync(join(dir, "package.json")));
const version = sdk && JSON.parse(readFileSync(join(sdk, "package.json"))).version;
if (!(version === "0.2.4" || (version === "0.2.3" && process.versions.node.startsWith("24."))) ||
    !existsSync(join(sdk, "index.mjs")) ||
    fromHelper.resolve("@primitivesystemsdev/sdk") !== join(sdk, "index.mjs")) {
  throw Error("Check the rehearsal SDK. Use SDK 0.2.4 under examples/bring-a-job, or the original kit on Node 24.");
}
const { handleTrial, initialReview } = await import("./trials.server.mjs");
const { prepareReport } = await import("../next-hosted-report/report.mjs");

function forecast(root) {
  const cli = join(here, "../first-worker.mjs");
  execFileSync(process.execPath, [cli, "--init", "--forecast"], { cwd: root, env: {}, timeout: 15000 });
  const cwd = join(root, "forecast-worker");
  const originalBytes = readFileSync(join(cwd, "sample.json"));
  const call = (...args) => execFileSync(process.execPath, args, { cwd, env: {}, input: originalBytes, timeout: 15000 });
  const worker = "first-job/worker.mjs";
  call(worker, "request", id);
  call(worker, "work-checked", id);
  const savedResult = JSON.parse(call(worker, "result-checked", id));
  assert.deepEqual(savedResult, expected);
  const limit = ["--timeout-seconds", String(timeoutSeconds)];
  call(cli, "--stage-job", id, name, "review", ...limit);
  assert.deepEqual(JSON.parse(call(cli, "--compare-job", "review", ...limit)),
    { mode: "local", matchesSavedResult: true, job: name });
  const comparison = JSON.parse(readFileSync(join(cwd, "review/comparison.json")));
  const files = [[name + ".ts", "entry"], [name + ".json", "manifest"], ["calculation.ts", "source"]]
    .map(([file, key]) => ({ file: "jobs/" + file, digest: comparison[key + "Sha256"] }));
  const plan = { schemaVersion: 1, operation: "deploy", name, planId: "plan_" + "6".repeat(32), digest };
  const preview = { ...plan, mode: "offline", backend: "local-process", status: "preview", target, files,
    entry: "jobs/" + name + ".ts", timeoutSeconds, maxAttempts: 1, priceRevision: "usage-usd-1",
    reservedSeconds, maxCreditMicroUsd, maxIncrementalMicroUsd: 0 };
  const deployed = { ...plan, mode: "hosted", backend: "aws", status: "active", versionId,
    scope: { ...target, backend: "aws" } };
  return { id, owner, workspaceId, projectId, originalBytes, savedResult, comparison, preview, deployed };
}

async function exercise(root) {
  const db = new DatabaseSync(join(root, "trial.sqlite"), { readOnly: checking });
  function query(sql, args) {
    const values = Object.fromEntries(args.map((v, i) => ["$" + (i + 1), v]));
    return { rows: db.prepare(sql).all(values) };
  }
  const reportOrigin = "https://shop.example";
  const visit = (account, body) => handleTrial(new Request(reportOrigin + "/api/report-trials", {
    method: "POST", headers: { origin: reportOrigin, "content-type": "application/json" }, body: JSON.stringify({ id, ...body }),
  }), {
    reportOrigin, query,
    async authorize(_request, key, action) {
      if (key !== id || action !== (checking ? "check" : "approve")) return null;
      return { owner: account, apiKey: checking ? "mock-read" : "mock-run" };
    },
  });
  try {
    if (checking) {
      const check = async account => (await visit(account, { action: "check" })).json();
      assert.deepEqual(await check("another-owner"), { status: "missing" });
      assert.deepEqual(await check(owner), { status: "pending" });
      const answer = await check(owner);
      assert.deepEqual(answer, { status: "matched", result: expected });
      assert.equal(submissions, 0);
      console.log("Another account saw no report. The original owner checked report-1 in a new process.");
      console.log("Read-only checks went from pending to matched.", JSON.stringify(answer.result));
      return;
    }
    db.exec(readFileSync(join(here, "../next-hosted-report/schema.sql"), "utf8"));
    const review = await prepareReport(query, forecast(root));
    const { reviewSha256 } = review;
    // Model only the administrator's grant column here, not the PostgreSQL trigger.
    db.exec("ALTER TABLE report_trials ADD COLUMN spend_review_sha256 TEXT");
    const request = new Request(reportOrigin + "/operator");
    const visitReview = (expected = reviewSha256, accounts = [owner, owner]) =>
      initialReview(request, {
        async authorize(req, key, operation) {
          if (req !== request || key !== id || operation !== "approve") return null;
          return { owner: accounts.shift(), apiKey: "mock-run" };
        },
        query(sql, args) {
          assert.match(sql, /^SELECT /);
          return query(sql, args);
        },
      }, id, expected);
    assert.equal(await visitReview(), null); // No grant yet.
    db.prepare("UPDATE report_trials SET spend_review_sha256=?").run(reviewSha256);
    assert.deepEqual(await visitReview(), { id, review });
    assert.equal(await visitReview(reviewSha256, ["other"]), null);
    assert.equal(await visitReview(reviewSha256, [owner, "other"]), null);
    assert.equal(await visitReview("0".repeat(64)), null);
    db.exec("SAVEPOINT changed");
    db.exec("UPDATE report_trials SET original=x'00'");
    assert.equal(await visitReview(), null);
    db.exec("ROLLBACK TO changed");
    db.exec("UPDATE report_trials SET receipt=json_set(receipt, '$.plan.scope.timeoutSeconds', 30)");
    assert.equal(await visitReview(), null);
    db.exec("ROLLBACK TO changed; RELEASE changed");
    assert.equal(sdkRequests, 0);
    if (changedAnswer) {
      const rows = () => db.prepare("SELECT original, answer, receipt FROM report_trials").all();
      const [before] = rows();
      const answer = JSON.parse(before.answer);
      const altered = JSON.stringify({ ...answer, stockouts: answer.stockouts + 1 });
      db.prepare("UPDATE report_trials SET answer=? WHERE owner_id=? AND request_id=?").run(altered, owner, id);
      assert.equal(await visitReview(), null);
      console.log("Local forecast saved and compared. Saved answer changed before approving report-1.");

      const response = await visit(owner, { action: "approve", reviewSha256 });
      const body = JSON.stringify(await response.json());
      const after = rows();
      // Fixed messages only. Never print the row or reply.
      assert.ok(sdkRequests === 0, "Changed answer reached the SDK. Check the saved answer hash in report.mjs.");
      assert.ok(response.status === 200 && body === '{"status":"blocked"}', "Expected a blocked approval.");
      assert.ok(after.length === 1 && altered !== before.answer && after[0].answer === altered, "The changed row was replaced.");
      assert.ok(after[0].receipt === before.receipt, "The recorded receipt changed.");
      assert.ok(Buffer.from(before.original).equals(after[0].original), "The original input changed.");
      console.log("Approval returned blocked. No SDK requests. Receipt and original input unchanged.");
      return; // Nothing was submitted, so there is no reply to recover.
    }
    console.log("Local forecast saved and compared. Simulating one approval for report-1.");
    await visit(owner, { action: "approve", reviewSha256 }); // Deliberately discard the reply.
    assert.equal(submissions, 1);
    assert.equal(await visitReview(), null);
    console.log("Approval reply dropped. One simulated submission. No retry.");
  } finally {
    db.close();
  }
  // No response, key or in-memory state is passed to the new process.
  const child = fork(import.meta.filename, ["check"], { cwd: root, env: {}, execArgv: [], timeout: 15000 });
  const [code] = await once(child, "exit");
  assert.equal(code, 0, "Could not recover the original request.");
}

if (checking) {
  await exercise(process.cwd());
} else {
  console.log("Offline rehearsal. Synthetic data only. No upload, network call or credit use.");
  const root = mkdtempSync(join(tmpdir(), "forecast-"));
  try { await exercise(root); }
  finally { rmSync(root, { recursive: true, force: true }); }
}
