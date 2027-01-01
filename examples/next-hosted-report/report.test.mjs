// Real local comparison, SDK and SQLite. Simulated deployment, auth and HTTP.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { hash } from "node:crypto";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { checkOriginal, checkRecorded, parseSavedAnswer, prepareReport, recoverReview, reportActions, reviewFromHandoff } from "./report.mjs";

const socket = process.env.NEXT_REPORT_TEST_SOCKET;
const rehearse = process.argv[2] === "--rehearse";
if (import.meta.main && process.argv.length > 2 && (!rehearse || process.argv.length !== 3)) {
  throw Error("Run this file with --rehearse or without arguments.");
}
if (rehearse && socket !== undefined) throw Error("Unset NEXT_REPORT_TEST_SOCKET for the SQLite rehearsal.");

const id = "report-1", owner = "demo-alice";
const workspaceId = "ws_" + "1".repeat(32), projectId = "prj_" + "2".repeat(32);
const versionId = "ver_" + "3".repeat(32), planId = "plan_" + "4".repeat(32);
const target = { baseUrl: "https://primitivesystems.dev", environment: "development", projectId };
const digest = "5".repeat(64);
const originalBytes = readFileSync(new URL("../own-function/sample.json", import.meta.url));

function localMatch(name = "measure", timeoutSeconds = 120, { csv = false } = {}) {
  const cwd = mkdtempSync(join(tmpdir(), "next-report-"));
  try {
    const source = csv ? "../bring-a-job/small-balances.mts" : "../own-function/src/report.ts";
    const input = csv ? Buffer.from('{"month":"2026-11","maxCents":26}\n') : originalBytes;
    copyFileSync(new URL(source, import.meta.url), join(cwd, "report.ts"));
    const cli = join(import.meta.dirname, "../first-worker.mjs"), worker = "first-job/worker.mjs";
    const run = (...args) => execFileSync(process.execPath, args, { cwd, input, env: {}, timeout: 15000 });
    run(cli, "--init", "--from", csv ? "./report.ts#smallBalances" : "./report.ts#buildReport");
    run(worker, "request", id);
    run(worker, "work-next", "--id", id);
    const savedResult = parseSavedAnswer(run(worker, "result-checked", id));
    const limit = timeoutSeconds === 30 ? [] : ["--timeout-seconds", String(timeoutSeconds)];
    run(cli, "--stage-job", id, name, "review", ...limit);
    run(cli, "--compare-job", "review", ...limit);
    const comparison = JSON.parse(readFileSync(join(cwd, "review/comparison.json")));
    const files = [[name + ".ts", "entry"], [name + ".json", "manifest"], ["calculation.ts", "source"]]
      .map(([file, key]) => ({ file: "jobs/" + file, digest: comparison[key + "Sha256"] }));
    const common = { schemaVersion: 1, operation: "deploy", name, planId, digest };
    const reservedSeconds = timeoutSeconds + 60;
    const preview = { ...common, mode: "offline", backend: "local-process", status: "preview", target, files,
      entry: "jobs/" + name + ".ts", timeoutSeconds, maxAttempts: 1, priceRevision: "usage-usd-1",
      reservedSeconds, maxCreditMicroUsd: reservedSeconds * 100, maxIncrementalMicroUsd: 0 };
    const deployed = { ...common, mode: "hosted", backend: "aws", status: "active", versionId,
      scope: { ...target, backend: "aws" } };
    const staged = { owner, id, workspaceId, projectId, originalBytes: input, comparison, savedResult, preview, deployed };
    if (csv) {
      writeFileSync(join(cwd, "sample.json"), input);
      run("first-job/save-text.mjs", id, "sample.json", "report.csv");
      staged.file = readFileSync(join(cwd, "report.csv"));
    }
    return staged;
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}
const sample = localMatch();

function sqlite(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
  const query = (sql, args) => ({ rows: db.prepare(sql).all(Object.fromEntries(args.map((v, i) => ["$" + (i + 1), v]))) });
  const receipt = () => JSON.parse(db.prepare("SELECT receipt FROM report_trials").get().receipt);
  return { query, receipt };
}

function fixture(t, { query, receipt } = sqlite(t), trial = sample) {
  const { name, timeoutSeconds, reservedSeconds, maxCreditMicroUsd } = trial.preview;
  const state = { owner, calls: [], posts: [], output: trial.savedResult };
  const actions = (run = query) => reportActions(run, async (_, action) => ({ owner: state.owner, apiKey: "fake-" + action }));
  const runId = "run_" + "6".repeat(32);
  const run = { id: runId, versionId, job: name, createdAt: "2026-01-01T00:00:00Z",
    status: "queued", statusUrl: "/v1/runs/" + runId };
  const done = { status: "succeeded", costMicroUsd: 6000, artifacts: [],
    usage: { reservedSeconds, settlementCount: 1, settledAt: "2026-01-01T00:00:11Z" },
    attempts: [{ id: "attempt-1", launched: true, status: "succeeded", exitCode: 0 }] };
  t.mock.method(globalThis, "fetch", async (url, init) => {
    const request = new Request(url, init);
    assert.equal(request.redirect, "error");
    assert.equal(new URL(url).origin, target.baseUrl);
    const key = request.headers.get("authorization");
    const path = request.method + " " + new URL(url).pathname;
    state.calls.push([path, key]);
    switch (path) {
      case "GET /v1/me": return Response.json({ workspaceId, projectId, environment: "development", backend: "aws",
        expiresAt: state.expiresAt ?? null, scopes: key === "Bearer fake-check" ? ["read"] : ["read", "run"] });
      case "POST /v1/estimates":
        assert.deepEqual(await request.json(), { timeoutSeconds, maxAttempts: 1 });
        return Response.json({ reservedSeconds, maxCreditMicroUsd: state.quote ?? maxCreditMicroUsd });
      case "GET /v1/usage": return Response.json({ currency: "USD", availableSeconds: reservedSeconds, remainingProjectSeconds: reservedSeconds });
      case "GET /v1/jobs":
        await state.beforeClaim?.();
        if (state.revoke) state.owner = null;
        return Response.json({ items: [{ name, activeVersionId: state.active ?? versionId, versions: [
          { name, id: versionId, digest, active: true, timeoutSeconds, maxAttempts: 1 }] }] });
      case "POST /v1/jobs/" + name + "/runs":
        state.posts.push([(await receipt()).status, request.headers.get("idempotency-key"), await request.json()]);
        if (state.lost) throw Error("lost upstream reply");
        return Response.json(run, { status: 202 });
      case "GET " + run.statusUrl:
        return Response.json(state.pending ? { ...run, lineage: null, finishedAt: null } :
          { ...run, ...done, lineage: null, error: null, finishedAt: "2026-01-01T00:00:10Z", output: state.output });
      case "GET " + run.statusUrl + "/evidence":
        if (state.revoke) state.owner = null;
        if (state.evidence === null) return Response.json({}, { status: 404 });
        return Response.json({ ...done, backend: "aws", runId, attemptCount: 1, ...state.evidence });
      default: throw Error("Unexpected HTTP request");
    }
  });
  return { actions, receipt, state, query };
}

// Compare the reviewed hold with the settled cost of the accepted run. All amounts are simulated.
async function checkCharge(t, query, state, review, runId) {
  const check = async () => {
    const start = state.calls.length;
    const result = await checkOriginal(query, sample, review.reviewSha256, "fake-check");
    const path = "GET /v1/runs/" + runId;
    assert.deepEqual(state.calls.slice(start).map(([url]) => url), ["GET /v1/me", path, path + "/evidence"]);
    return result;
  };
  const { status, verifiedCostMicroUsd } = await check();
  assert.deepEqual({ status, verifiedCostMicroUsd }, { status: "matched", verifiedCostMicroUsd: 6000 });
  assert.equal(review.maxCreditMicroUsd, 18000);
  // No evidence, evidence without a cost, then a cost that contradicts the run.
  for (const evidence of [null, { costMicroUsd: undefined }, { costMicroUsd: 7000 }]) {
    state.evidence = evidence;
    assert.deepEqual(await check(), { status: "unverified" });
  }
  delete state.evidence;
  assert.deepEqual(await check(), { status, verifiedCostMicroUsd });
  assert.equal(state.posts.length, 1);
  if (rehearse) {
    const amount = n => `${n} micro-USD ($${(n / 1_000_000).toFixed(6)})`;
    t.diagnostic(`Simulated charge. Reviewed hold ${amount(review.maxCreditMicroUsd)}. Verified settled cost ${amount(verifiedCostMicroUsd)}. Answer ${status}. Submitted requests ${state.posts.length}.`);
    t.diagnostic(`Missing or contradictory evidence returned unverified with no amount. Submitted requests still ${state.posts.length}.`);
  }
}

test("a named job staged with the default timeout keeps its smaller approval", async t => {
  const staged = localMatch("latency-audit", 30);
  const { preview } = staged;
  const { actions, state, query } = fixture(t, sqlite(t), staged);
  for (const changed of [
    { timeoutSeconds: 29, reservedSeconds: 89, maxCreditMicroUsd: 8900 },
    { maxCreditMicroUsd: 18000 }, { reservedSeconds: 180 }, { priceRevision: "other" },
    { maxIncrementalMicroUsd: 1 }, { timeoutSeconds: 121, reservedSeconds: 181, maxCreditMicroUsd: 18100 },
  ]) {
    await assert.rejects(prepareReport(query, { ...staged, preview: { ...preview, ...changed } }));
  }
  const review = await prepareReport(query, staged);
  assert.deepEqual(await recoverReview(query, staged), review);
  assert.equal(review.name, "latency-audit");
  assert.equal(review.timeoutSeconds, 30);
  assert.equal(review.reservedSeconds, 90);
  assert.equal(review.maxCreditMicroUsd, 9000);
  assert.deepEqual(state.calls, []);
  assert.deepEqual(await actions().approve(id, review.reviewSha256), { status: "accepted" });
  assert.equal(state.posts.length, 1);
  assert.deepEqual(await actions().check(id), { status: "matched", result: staged.savedResult });
  // Even a mistaken CSV grant cannot turn a JSON object into a download.
  const reply = await reportActions(query, () => ({
    owner, apiKey: "fake-check", csvReviewSha256: review.reviewSha256,
  })).downloadCsv(id);
  assert.equal(reply.status, 409);
  assert.deepEqual(await reply.json(), { status: "unverified" });
});

test("download the matched inline CSV after losing the approval reply", async t => {
  const staged = localMatch("measure", 30, { csv: true });
  const { actions, state, query, receipt } = fixture(t, sqlite(t), staged);
  const { reviewSha256 } = await prepareReport(query, staged);
  await actions().approve(id, reviewSha256); // Drop the browser reply.
  const saved = receipt();
  assert.deepEqual(state.posts, [["unknown", saved.plan.key, { input: JSON.parse(staged.originalBytes) }]]);
  state.calls.length = 0;
  const download = (csvReviewSha256 = reviewSha256) => reportActions((sql, args) => {
    assert.match(sql, /^SELECT /);
    return query(sql, args);
  }, async (key, action) => key === id && action === "csv"
    ? { owner: state.owner, apiKey: "fake-check", csvReviewSha256 } : null).downloadCsv(id);
  async function refused(status, digest) {
    const reply = await download(digest);
    assert.equal(reply.status, status === "missing" ? 404 : 409);
    assert.equal(reply.headers.get("content-disposition"), null);
    assert.deepEqual(await reply.json(), { status });
  }
  state.owner = "another-account";
  await refused("missing");
  state.owner = owner;
  await refused("missing", null);
  await refused("missing", "0".repeat(64));
  query("UPDATE report_trials SET original=$1", [staged.originalBytes.subarray(0, -1)]);
  await refused("unverified");
  assert.deepEqual(state.calls, []);
  query("UPDATE report_trials SET original=$1", [staged.originalBytes]);
  state.pending = true;
  await refused("pending");
  state.pending = false;
  const reply = await download();
  assert.equal(reply.status, 200);
  assert.equal(reply.headers.get("content-disposition"), 'attachment; filename="report.csv"');
  assert.equal(reply.headers.get("content-type"), "text/csv; charset=utf-8");
  assert.equal(reply.headers.get("cache-control"), "private, no-store");
  assert.equal(staged.file.length, 61049);
  assert.deepEqual(Buffer.from(await reply.arrayBuffer()), staged.file);
  state.output = staged.savedResult.replace("alice", "other");
  await refused("different");
  state.output = staged.savedResult;
  state.revoke = true; // Access lost while checking evidence.
  await refused("missing");
  assert.ok(state.calls.every(([path, key]) => path.startsWith("GET ") && key === "Bearer fake-check"));
  assert.deepEqual(receipt(), saved);
  assert.equal(state.posts.length, 1);
});

test("two approvals, one submission, lost browser reply, new action instance", async t => {
  const { actions, receipt, state, query } = fixture(t);
  const review = await prepareReport(query, sample);
  const { reviewSha256 } = review;
  await assert.rejects(prepareReport(query, sample));
  const approve = () => actions().approve(id, reviewSha256);
  const replies = await Promise.all([approve(), approve()]);
  assert.deepEqual(replies.map(r => r.status).sort(), ["accepted", "check"]);
  assert.deepEqual(state.posts, [["unknown", receipt().plan.key, { input: JSON.parse(originalBytes) }]]);
  assert.ok(state.calls.every(([, key]) => key === "Bearer fake-approve"));
  // A fresh action gets only the original request ID. Neither approval reply is used.
  const saved = receipt();
  assert.equal(saved.status, "accepted");
  const check = () => actions((sql, args) => {
    assert.match(sql, /^SELECT /);
    return query(sql, args);
  }).check(id);
  state.calls.length = 0;
  state.pending = true;
  const first = await check();
  assert.deepEqual(first, { status: "pending" });
  state.pending = false;
  const recovered = await check();
  assert.deepEqual(recovered, { status: "matched", result: sample.savedResult });
  assert.deepEqual(receipt(), saved);
  assert.equal(state.posts.length, 1);
  assert.equal(state.calls.filter(([path]) => path === "GET /v1/runs/" + saved.runId).length, 2);
  assert.deepEqual(await approve(), { status: "check" });
  state.output = { changed: true };
  assert.deepEqual(await actions().check(id), { status: "different" });
  state.output = sample.savedResult;
  if (rehearse) {
    t.diagnostic(`Lost browser reply for ${saved.plan.id}. ${replies.length} approval attempts, ${state.posts.length} run sent to the local stub.`);
    t.diagnostic(`Receipt ${saved.status}. Read-only checks of that run returned ${first.status}, then ${recovered.status}.`);
    t.diagnostic(`Local report ${JSON.stringify(recovered.result)}`);
  }
  await checkCharge(t, query, state, review, saved.runId);
  state.revoke = true;
  assert.deepEqual(await actions().check(id), { status: "missing" });
  // Same owner, but the app withdraws only the key while the evidence is read.
  state.owner = owner;
  const keyOnly = reportActions(query, () => ({ owner, apiKey: state.owner && "fake-check" }));
  assert.deepEqual(await keyOnly.check(id), { status: "missing" });
  assert.equal(state.calls.at(-1)[0], "GET /v1/runs/" + saved.runId + "/evidence");
  assert.equal(state.owner, null);
  assert.equal(state.posts.length, 1);
  assert.deepEqual(receipt(), saved);
  assert.ok(state.calls.every(([path, key]) => path.startsWith("GET ") && key === "Bearer fake-check"));
});

test("verify the operator's charge after losing the local staging files", async t => {
  const { actions, state, query, receipt } = fixture(t);
  const { reviewSha256 } = await prepareReport(query, sample);
  const grant = { owner, workspaceId, projectId, reviewSha256, apiKey: "fake-check" };
  const reads = [];
  const check = (authorize = () => grant) => checkRecorded((sql, values) => {
    reads.push(sql);
    return query(sql, values);
  }, authorize, id);
  const stop = { status: "unverified" };
  assert.deepEqual(await check(() => null), stop);
  assert.deepEqual(reads, []);
  assert.deepEqual(await check(), stop); // Prepared only.
  assert.deepEqual(state.calls, []);
  await actions().approve(id, reviewSha256); // Drop the browser reply.
  const saved = receipt();
  assert.equal(saved.status, "accepted");
  state.calls.length = 0;
  for (const change of [{ owner: "other" }, { projectId: "prj_" + "7".repeat(32) },
    { reviewSha256: undefined }, { reviewSha256: "0".repeat(64) }]) {
    assert.deepEqual(await check(() => ({ ...grant, ...change })), stop);
  }
  query("UPDATE report_trials SET original=$1", [Buffer.from("{}")]);
  assert.deepEqual(await check(), stop);
  query("UPDATE report_trials SET original=$1", [originalBytes]);
  query("UPDATE report_trials SET answer=$1", ["{"]);
  assert.deepEqual(await check(), stop);
  query("UPDATE report_trials SET answer=$1", [JSON.stringify(sample.savedResult)]);
  assert.deepEqual(state.calls, []);

  state.pending = true;
  assert.deepEqual(await check(), { status: "pending" });
  state.pending = false;
  assert.deepEqual(await check(), { status: "matched", verifiedCostMicroUsd: 6000 });
  state.output = { changed: true };
  assert.deepEqual(await check(), { status: "different", verifiedCostMicroUsd: 6000 });
  state.evidence = { costMicroUsd: 7000 };
  assert.deepEqual(await check(), stop);
  delete state.evidence;
  state.revoke = true;
  assert.deepEqual(await check(() => state.owner && grant), stop);
  assert.equal(state.owner, null);
  assert.ok(reads.every(sql => sql.startsWith("SELECT ")));
  assert.ok(state.calls.every(([path, key]) => path.startsWith("GET ") && key === "Bearer fake-check"));
  assert.equal(state.posts.length, 1);
  assert.deepEqual(receipt(), saved);
});

test("the operator can check the original answer without replacing a changed row", async t => {
  const { actions, state, query, receipt } = fixture(t);
  const { reviewSha256 } = await prepareReport(query, sample);
  const reads = [];
  const check = (args = sample, digest = reviewSha256) =>
    checkOriginal((sql, values) => {
      reads.push(sql);
      return query(sql, values);
    }, args, digest, "fake-check");
  const unverified = { status: "unverified" };
  assert.deepEqual(await check(), unverified); // No accepted receipt yet.
  assert.deepEqual(state.calls, []);
  assert.deepEqual(await actions().approve(id, reviewSha256), { status: "accepted" });
  const saved = receipt();
  state.calls.length = 0;
  // Parsing this restored text first would silently discard the earlier value.
  const duplicate = '{"region":"other",' + JSON.stringify(sample.savedResult).slice(1);
  assert.deepEqual(JSON.parse(duplicate), sample.savedResult);
  assert.throws(() => parseSavedAnswer(Buffer.from(duplicate)), /original result\.json/);
  const restored = parseSavedAnswer(Buffer.from(JSON.stringify(sample.savedResult, null, 2)));
  for (const answer of [duplicate, '{"changed":true}']) {
    query("UPDATE report_trials SET answer=$1", [answer]);
    assert.deepEqual(await actions().check(id), unverified);
  }
  for (const changed of [
    { id: "other" }, { owner: "other" }, { originalBytes: Buffer.from("{}") },
    { savedResult: { changed: true } }, { projectId: "prj_" + "7".repeat(32) },
  ]) assert.deepEqual(await check({ ...sample, ...changed }), unverified);
  assert.deepEqual(await check(sample, "0".repeat(64)), unverified);
  assert.deepEqual(state.calls, []);

  state.pending = true;
  assert.deepEqual(await check(), { status: "pending" });
  state.pending = false;
  assert.deepEqual(await check({ ...sample, savedResult: restored }), { status: "matched", verifiedCostMicroUsd: 6000 });
  state.output = { changed: true };
  assert.deepEqual(await check(), { status: "different", verifiedCostMicroUsd: 6000 });
  assert.ok(state.calls.every(([path, key]) => path.startsWith("GET ") && key === "Bearer fake-check"));
  assert.equal(state.posts.length, 1);
  assert.ok(reads.every(sql => sql.startsWith("SELECT ")));
  assert.deepEqual(receipt(), saved);
  assert.deepEqual(await actions().check(id), unverified);
});

test("a dropped connection while saving the receipt still lets a new action check the run", async t => {
  for (const committed of [false, true]) {
    const { actions, state, query, receipt } = fixture(t);
    const { reviewSha256 } = await prepareReport(query, sample);
    const saves = [];
    const action = actions((sql, args) => {
      if (sql.startsWith("UPDATE ") && state.posts.length) {
        saves.push(args);
        if (saves.length === 1) {
          if (committed) query(sql, args);
          throw Error("connection dropped");
        }
      }
      return query(sql, args);
    });
    assert.deepEqual(await action.approve(id, reviewSha256), { status: "accepted" });
    assert.equal(saves.length, committed ? 1 : 2);
    if (!committed) assert.deepEqual(saves[1], saves[0]);
    assert.equal(receipt().status, "accepted");
    assert.deepEqual(await actions().check(id), { status: "matched", result: sample.savedResult });
    assert.equal(state.posts.length, 1);
  }
  if (rehearse) t.diagnostic("Connection dropped before or after the receipt committed. Each case matched with one run.");
});

test("never repeat a claim or overwrite a changed receipt after a database error", async t => {
  for (const lostClaim of [true, false]) {
    const { actions, state, query, receipt } = fixture(t);
    const { reviewSha256 } = await prepareReport(query, sample);
    const lead = "run_" + "7".repeat(32);
    let writes = 0;
    const action = actions((sql, args) => {
      if (!sql.startsWith("UPDATE ")) return query(sql, args);
      writes++;
      if (writes === 1) {
        const claim = query(sql, args);
        if (!lostClaim) return claim;
      } else {
        // Another writer recorded a lead while our connection was down.
        query("UPDATE report_trials SET receipt=$1 WHERE owner_id=$2 AND request_id=$3",
          [JSON.stringify({ ...receipt(), reconcileId: lead }), owner, id]);
      }
      throw Error("connection dropped");
    });
    assert.deepEqual(await action.approve(id, reviewSha256), { status: lostClaim ? "blocked" : "unknown" });
    assert.equal(writes, lostClaim ? 1 : 2);
    assert.equal(receipt().reconcileId, lostClaim ? undefined : lead);
    assert.deepEqual(await actions().check(id), { status: "unknown" });
    assert.deepEqual(await actions().approve(id, reviewSha256), { status: "check" });
    assert.equal(state.posts.length, lostClaim ? 0 : 1);
  }
});

test("a missing upstream receipt stays unknown, even after another click", async t => {
  const { actions, state, query } = fixture(t);
  const { reviewSha256 } = await prepareReport(query, sample);
  state.lost = true;
  assert.deepEqual(await actions().approve(id, reviewSha256), { status: "unknown" });
  state.calls.length = 0;
  assert.deepEqual(await checkOriginal(query, sample, reviewSha256, "fake-check"), { status: "unverified" });
  const checked = await actions().check(id);
  assert.deepEqual(checked, { status: "unknown" });
  // Even a truncated local answer must leave the stop-and-reconcile state visible.
  query("UPDATE report_trials SET answer=$1", ['{"region":']);
  assert.deepEqual(await actions().check(id), { status: "unknown" });
  assert.deepEqual(await actions().approve(id, reviewSha256), { status: "check" });
  assert.deepEqual(state.calls, []);
  assert.equal(state.posts.length, 1);
  if (rehearse) t.diagnostic(`Separate simulation, no run receipt. Check returned ${checked.status}. Stop without resubmitting.`);
});

test("wrong project, changed approval, revoked access or changed comparison data cannot submit", async t => {
  const { actions, state, query, receipt } = fixture(t);
  await assert.rejects(prepareReport(query, { ...sample, projectId: "prj_" + "7".repeat(32) }));
  const { reviewSha256 } = await prepareReport(query, sample);
  assert.deepEqual(await actions().approve(id, "wrong"), { status: "blocked" });
  state.owner = "other";
  assert.deepEqual(await actions().check(id), { status: "missing" });
  assert.deepEqual(await actions().approve(id, reviewSha256), { status: "missing" });
  assert.deepEqual(state.calls, []);
  state.owner = owner;
  // An old digest can be well formed. It still cannot authorize this row.
  const prior = await prepareReport(sqlite(t).query, sample);
  assert.deepEqual(await actions().approve(id, prior.reviewSha256), { status: "blocked" });
  assert.deepEqual(state.calls, []);
  for (const [key, value, last] of [
    ["expiresAt", "2000-01-01T00:00:00Z", "GET /v1/me"],
    ["quote", sample.preview.maxCreditMicroUsd + 1, "GET /v1/usage"],
    ["active", "ver_" + "7".repeat(32), "GET /v1/jobs"],
  ]) {
    state[key] = value;
    assert.deepEqual(await actions().approve(id, reviewSha256), { status: "blocked" });
    assert.equal(state.calls.at(-1)[0], last);
    assert.equal(state.posts.length, 0);
    delete state[key];
    state.calls.length = 0;
  }
  state.revoke = true;
  assert.deepEqual(await actions().approve(id, reviewSha256), { status: "check" });
  assert.equal(state.posts.length, 0);
  // Same owner, but the app withdraws only the key during preflight.
  const prepared = receipt();
  state.owner = owner;
  const keyOnly = reportActions(query, () => ({ owner, apiKey: state.owner && "fake-approve" }));
  assert.deepEqual(await keyOnly.approve(id, reviewSha256), { status: "check" });
  assert.equal(state.calls.at(-1)[0], "GET /v1/jobs");
  assert.equal(state.owner, null);
  assert.equal(state.posts.length, 0);
  assert.equal(prepared.status, "prepared");
  assert.deepEqual(receipt(), prepared);

  // The saved answer may already differ, or either value can change during preflight.
  for (const change of ["answer before", "answer during", "input during"]) {
    const trial = fixture(t);
    const review = await prepareReport(trial.query, sample);
    const editAnswer = () => trial.query("UPDATE report_trials SET answer=$1", ['{"different":true}']);
    if (change === "answer before") editAnswer();
    if (change === "answer during") trial.state.beforeClaim = editAnswer;
    if (change === "input during") {
      trial.state.beforeClaim = () => trial.query("UPDATE report_trials SET original=$1", [Buffer.from("{}")]);
    }
    const result = await trial.actions().approve(id, review.reviewSha256);
    assert.deepEqual(result, { status: change === "answer before" ? "blocked" : "check" });
    if (change === "answer before") assert.deepEqual(trial.state.calls, []);
    assert.equal(trial.state.posts.length, 0);
    assert.equal(trial.receipt().status, "prepared");
  }
});

const refused = { message: "No review recovered. Check the original arguments and database access. If approval was attempted, only check the request." };
function recovery(query) {
  const sql = [];
  const recover = args => recoverReview((text, values) => (sql.push(text), query(text, values)), args);
  return { recover, sql };
}

test("a review lost before approval is read back, then refused after approval", async t => {
  const { actions, receipt, state, query } = fixture(t);
  const { recover, sql } = recovery(query);
  await assert.rejects(recover(sample), refused);
  const original = await prepareReport(query, sample);
  const saved = receipt();
  const review = await recover(sample);
  assert.equal(JSON.stringify(review), JSON.stringify(original));
  assert.deepEqual(Object.keys(review).sort(), ["backend", "baseUrl", "digest", "environment", "inputSha256",
    "maxAttempts", "maxCreditMicroUsd", "name", "projectId", "reservedSeconds", "resultSha256", "reviewSha256",
    "timeoutSeconds", "versionId", "workspaceId"]);
  assert.deepEqual(receipt(), saved);
  assert.deepEqual(state.calls, []);
  assert.deepEqual(await actions().approve(id, review.reviewSha256), { status: "accepted" });
  const accepted = receipt();
  state.calls.length = 0;
  await assert.rejects(recover(sample), refused);
  assert.deepEqual(receipt(), accepted);
  assert.deepEqual(state.calls, []);
  assert.ok(sql.length === 3 && sql.every(text => text.startsWith("SELECT ")));
});

test("a read-only server without staging files needs the operator's original handoff", async t => {
  const { query, receipt, state } = fixture(t);
  const review = await prepareReport(query, sample);
  const { comparison, preview, deployed } = sample;
  const handoff = { owner, id, workspaceId, projectId, comparison, preview, deployed, reviewSha256: review.reviewSha256 };
  const saved = receipt(), reads = [];
  const read = (change, row) => reviewFromHandoff((sql, args) => {
    reads.push(sql);
    const result = query(sql, args);
    if (row) Object.assign(result.rows[0], row);
    return result;
  }, { ...handoff, ...change });
  assert.deepEqual(await read(), review);
  assert.equal(reads.length, 1);
  // A different preparation can have identical files, input, owner and ID.
  const other = sqlite(t);
  await prepareReport(other.query, sample);
  await assert.rejects(read({}, { receipt: JSON.stringify(other.receipt()) }), refused);
  for (const change of [
    { owner: "other" }, { id: "other" }, { projectId: "prj_" + "7".repeat(32) },
    { workspaceId: "ws_" + "7".repeat(32) }, { reviewSha256: undefined }, { reviewSha256: "0".repeat(64) },
    { comparison: { ...comparison, sourceSha256: digest } }, { preview: { ...preview, files: [] } },
    { deployed: { ...deployed, status: "inactive" } },
  ]) await assert.rejects(read(change), refused);
  assert.deepEqual(receipt(), saved);
  for (const change of [
    { original: originalBytes.toString() }, { original: Buffer.concat([originalBytes, Buffer.from("\n")]) },
    { answer: JSON.stringify(sample.savedResult) + " " }, { answer: "{private" },
    { receipt: JSON.stringify({ ...saved, status: "unknown" }) },
    { receipt: JSON.stringify({ ...saved, status: "accepted" }) },
  ]) await assert.rejects(read({}, change), refused);
  assert.deepEqual(await read(), review);
  assert.ok(reads.every(sql => sql.startsWith("SELECT ")));
  assert.deepEqual(state.calls, []);
});

test("changed arguments, changed records and an unknown submission return no review", async t => {
  const { actions, receipt, state, query } = fixture(t);
  const { recover, sql } = recovery(query);
  const original = await prepareReport(query, sample);
  const saved = receipt(), { plan } = saved;
  const { comparison, preview, deployed, savedResult } = sample;
  const sha = value => hash("sha256", value);
  const otherProject = "prj_" + "7".repeat(32), otherDigest = "8".repeat(64);
  const otherBytes = Buffer.concat([originalBytes, Buffer.from("\n")]), otherResult = { changed: true };
  for (const changed of [
    { owner: "other" }, { id: "report-2" }, { workspaceId: "ws_" + "7".repeat(32) }, { projectId: otherProject },
    // These agree with each other but not with the receipt.
    { projectId: otherProject, preview: { ...preview, target: { ...target, projectId: otherProject } },
      deployed: { ...deployed, scope: { ...deployed.scope, projectId: otherProject } } },
    { deployed: { ...deployed, versionId: "ver_" + "7".repeat(32) } },
    { preview: { ...preview, digest: otherDigest }, deployed: { ...deployed, digest: otherDigest } },
    { preview: { ...preview, timeoutSeconds: 60, reservedSeconds: 120, maxCreditMicroUsd: 12000 } },
    { originalBytes: otherBytes, comparison: { ...comparison, inputSha256: sha(otherBytes) } },
    { savedResult: otherResult, comparison: { ...comparison, resultSha256: sha(JSON.stringify(otherResult)) } },
  ]) {
    await assert.rejects(recover({ ...sample, ...changed }), refused);
  }

  const set = (column, value) => query("UPDATE report_trials SET " + column + "=$1", [value]);
  const extraPlan = { ...plan, extra: true };
  for (const [column, before, ...values] of [
    ["original", originalBytes, otherBytes],
    ["answer", JSON.stringify(savedResult), JSON.stringify(otherResult)],
    ["receipt", JSON.stringify(saved), plan.key, ...[
      { ...saved, status: "accepted" }, { ...saved, extra: true }, { ...saved, reviewSha256: otherDigest },
      { ...saved, plan: { ...plan, key: "00000000-0000-4000-8000-000000000000" } },
      { ...saved, plan: extraPlan, reviewSha256: sha(JSON.stringify(extraPlan)) },
    ].map(value => JSON.stringify(value))],
  ]) {
    for (const value of values) {
      set(column, value);
      await assert.rejects(recover(sample), refused);
    }
    set(column, before);
    assert.deepEqual(await recover(sample), original);
  }
  assert.deepEqual(receipt(), saved);
  assert.deepEqual(state.calls, []);

  state.lost = true;
  assert.deepEqual(await actions().approve(id, original.reviewSha256), { status: "unknown" });
  state.calls.length = 0;
  await assert.rejects(recover(sample), refused);
  assert.deepEqual(state.calls, []);
  assert.equal(receipt().status, "unknown");
  assert.equal(state.posts.length, 1);
  assert.ok(sql.every(text => text.startsWith("SELECT ")));
});

if (socket !== undefined) test("PostgreSQL race and read-only recovery", { timeout: 15000 }, async t => {
  assert.ok(socket.startsWith("/"), "Use a local PostgreSQL socket directory");
  const { Pool } = await import("pg");
  function connect(readOnly) {
    const pool = new Pool({
      host: socket, database: "primitive_next_report_demo", ssl: false,
      options: "-c search_path=public" + (readOnly ? " -c default_transaction_read_only=on" : ""),
      connectionTimeoutMillis: 3000, statement_timeout: 5000,
    });
    t.after(() => pool.end());
    return pool.query.bind(pool);
  }
  const write = connect(false), observe = connect(true);
  await write(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
  const receipt = async () => JSON.parse((await observe(
    "SELECT receipt FROM report_trials WHERE owner_id=$1 AND request_id=$2", [owner, id])).rows[0].receipt);
  const { actions, state } = fixture(t, { query: write, receipt });
  const review = await prepareReport(write, sample);
  const { reviewSha256 } = review;
  assert.deepEqual(await recoverReview(observe, sample), review);

  // Both requests must see the prepared row before either can claim it.
  const ready = Promise.withResolvers();
  let arrivals = 0;
  state.beforeClaim = () => {
    if (++arrivals === 2) ready.resolve();
    return ready.promise;
  };
  const approve = () => actions().approve(id, reviewSha256);
  const replies = await Promise.all([approve(), approve()]);
  assert.deepEqual(replies.map(r => r.status).sort(), ["accepted", "check"]);
  assert.equal(arrivals, 2);
  const saved = await receipt();
  assert.deepEqual(state.posts, [["unknown", saved.plan.key, { input: JSON.parse(originalBytes) }]]);

  // A new action has only the original ID. Neither browser reply is needed.
  state.calls.length = 0;
  await assert.rejects(recoverReview(observe, sample), refused);
  const resumed = actions(connect(true));
  state.owner = "demo-bob";
  assert.deepEqual(await resumed.check(id), { status: "missing" });
  assert.deepEqual(state.calls, []);
  state.owner = owner;
  assert.deepEqual(await resumed.check(id), { status: "matched", result: sample.savedResult });
  assert.equal(state.calls.length, 3);
  await checkCharge(t, observe, state, review, saved.runId);
  assert.ok(state.calls.every(([path, key]) => path.startsWith("GET ") && key === "Bearer fake-check"));
  assert.deepEqual(await receipt(), saved);
});
