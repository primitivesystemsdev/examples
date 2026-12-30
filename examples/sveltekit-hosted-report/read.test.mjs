// Real helper, SDK and buildReport. Synthetic receipt, stubbed database and HTTP.
import assert from "node:assert/strict";
import { hash } from "node:crypto";
import test from "node:test";
import { buildReport } from "../own-function/src/report.ts";
import { latencyReader } from "./read.server.mjs";

const digest = value => hash("sha256", JSON.stringify(value));
const id = "report-1", owner = "demo-alice", apiKey = "fake-read";
const report = buildReport({ region: "synthetic", budgetMs: 200, durationsMs: [84, 260, 120] });
const matched = { status: "matched", requests: 3, p95Ms: 260, overBudget: 1 };
const scope = {
  baseUrl: "https://primitivesystems.dev", environment: "development", backend: "aws",
  workspaceId: "ws_" + "1".repeat(32), projectId: "prj_" + "2".repeat(32),
  versionId: "ver_" + "3".repeat(32), digest: "5".repeat(64), name: "measure",
  timeoutSeconds: 30, maxAttempts: 1, reservedSeconds: 90, maxCreditMicroUsd: 9000,
};
const runId = "run_" + "6".repeat(32), createdAt = "2026-01-01T00:00:00Z";
const me = "/v1/me", statusUrl = "/v1/runs/" + runId, evidence = statusUrl + "/evidence";

function savedRow({ answer, saved }) {
  const plan = { owner, id, scope, key: "00000000-0000-4000-8000-000000000000",
    inputSha256: "7".repeat(64), resultSha256: digest(answer) };
  const reviewSha256 = digest(plan);
  const accepted = { runId, createdAt, binding: digest([reviewSha256, runId, createdAt]) };
  return { answer: JSON.stringify(answer),
    receipt: JSON.stringify({ status: saved, plan, reviewSha256, ...(saved === "accepted" && accepted) }) };
}

function setup(t) {
  const state = { access: { owner, apiKey }, answer: report, saved: "accepted", calls: [], lookups: [], sql: [] };
  const run = { id: runId, versionId: scope.versionId, job: scope.name, createdAt, statusUrl, status: "queued" };
  const done = { status: "succeeded", costMicroUsd: 6000, artifacts: [],
    usage: { reservedSeconds: 90, settlementCount: 1, settledAt: "2026-01-01T00:00:11Z" },
    attempts: [{ id: "attempt-1", launched: true, status: "succeeded", exitCode: 0 }] };
  t.mock.method(globalThis, "fetch", async (url, init) => {
    const request = new Request(url, init);
    state.calls.push([request.method, request.url, request.headers.get("authorization")]);
    switch (new URL(request.url).pathname) {
      case me: return Response.json({ workspaceId: scope.workspaceId, projectId: scope.projectId,
        environment: "development", backend: "aws", expiresAt: null, scopes: ["read"] });
      case statusUrl: return Response.json(state.pending ? { ...run, lineage: null, finishedAt: null } :
        { ...run, ...done, lineage: null, error: null, finishedAt: "2026-01-01T00:00:10Z",
          output: state.output ?? state.answer });
      case evidence:
        state.onEvidence?.();
        return Response.json({ ...done, backend: "aws", runId, attemptCount: 1 });
      default: throw Error("Unexpected HTTP request");
    }
  });
  const query = async (sql, values) => {
    state.sql.push(sql);
    return { rows: values[0] === owner && values[1] === id ? [savedRow(state)] : [] };
  };
  const authorize = async (...args) => {
    state.lookups.push(args);
    return state.access;
  };
  // A new reader each time stands in for an app restart.
  const check = (requestId = id, options) => latencyReader({ query, authorize, ...options })(requestId);
  return { state, check };
}

test("a new reader returns only the three numbers through read-only calls", async t => {
  const { state, check } = setup(t);
  for (let restart = 0; restart < 2; restart++) {
    state.calls.length = state.lookups.length = state.sql.length = 0;
    assert.deepEqual(await check(), matched);
    assert.deepEqual(state.calls,
      [me, statusUrl, evidence].map(path => ["GET", scope.baseUrl + path, "Bearer " + apiKey]));
    assert.deepEqual(state.lookups, [[id], [id]]);
    assert.equal(state.sql.length, 1);
    assert.match(state.sql[0], /^SELECT /);
  }
});

test("a matching answer with the wrong shape is unverified", async t => {
  const { state, check } = setup(t);
  const { region, ...noRegion } = report;
  for (const answer of [
    { ...report, extra: true }, noRegion, { ...report, region: " " }, [report], "text", null,
    { ...report, requests: 0 }, { ...report, requests: 3.5 }, { ...report, requests: "3" },
    { ...report, p95Ms: -1 }, { ...report, p95Ms: null },
    { ...report, overBudget: -1 }, { ...report, overBudget: 0.5 }, { ...report, overBudget: 4 },
  ]) {
    state.answer = answer;
    state.calls.length = 0;
    assert.deepEqual(await check(), { status: "unverified" }, JSON.stringify(answer));
    // A null output stops at the run. Other bad shapes make it through evidence.
    assert.equal(state.calls.length, answer === null ? 2 : 3);
  }
});

test("other states return only a status", async t => {
  const { state, check } = setup(t);
  for (const saved of ["prepared", "unknown"]) {
    state.saved = saved;
    assert.deepEqual(await check(), { status: saved });
  }
  assert.deepEqual(state.calls, []);
  state.saved = "accepted";
  state.pending = true;
  assert.deepEqual(await check(), { status: "pending" });
  state.pending = false;
  state.output = { ...report, requests: 4 };
  assert.deepEqual(await check(), { status: "different" });
});

test("missing or revoked access returns missing and errors return unverified", async t => {
  const { state, check } = setup(t);
  assert.deepEqual(await check("../report-1"), { status: "missing" });
  assert.deepEqual(state.lookups, []);
  for (const access of [null, { owner: "demo-bob", apiKey }]) {
    state.access = access;
    assert.deepEqual(await check(), { status: "missing" });
  }
  const fail = async () => { throw Error("private detail"); };
  state.access = { owner, apiKey };
  assert.deepEqual(await check(id, { query: fail }), { status: "unverified" });
  assert.deepEqual(await check(id, { authorize: fail }), { status: "unverified" });
  assert.deepEqual(state.calls, []);

  state.onEvidence = () => { state.access = null; };
  assert.deepEqual(await check(), { status: "missing" });
  assert.equal(state.calls.length, 3);
});
