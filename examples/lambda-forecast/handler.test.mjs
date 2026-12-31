// Each event runs in a fresh process. Only synthetic store and service data
// survive. The SDK uses the fixture below for every request.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { GetItemCommand, PutItemCommand } from "@aws-sdk/client-dynamodb";
import { approvalReader } from "./approval.mjs";
import { receiptStore } from "./store.mjs";

const gateway = { issuer: "https://issuer.invalid", apiId: "demo", stage: "test" };
const now = Date.parse("2030-01-01T00:00:00Z");
const id = "spring", owner = "shop";
const plan = {
  id, owner, input: { seed: 41, reserve: 100, years: 1000 },
  workspaceId: "ws_" + "1".repeat(32), projectId: "prj_" + "2".repeat(32),
  environment: "development", versionId: "ver_" + "3".repeat(32), digest: "4".repeat(64),
  maxCreditMicroUsd: 186000, startBefore: now + 120000,
};
const runId = "run_" + "5".repeat(32);
const statusUrl = "/v1/runs/" + runId;
const start = "POST /v1/jobs/stock-year/runs";

function event(method, sub = owner) {
  const scopes = [method === "GET" ? "reports:read" : "reports:start"];
  const jwt = { claims: { iss: gateway.issuer, sub }, scopes };
  const routeKey = method + " /reports/{id}";
  return {
    version: "2.0", routeKey, rawPath: "/reports/" + id, pathParameters: { id },
    rawQueryString: "", headers: {}, isBase64Encoded: false,
    requestContext: { apiId: gateway.apiId, stage: gateway.stage, routeKey, http: { method }, authorizer: { jwt } },
  };
}

function invoke(state, request, fault) {
  const result = JSON.parse(execFileSync(process.execPath, [import.meta.filename, "--invoke"], {
    input: JSON.stringify({ state, request, fault }), env: {}, timeout: 10000,
  }));
  if (request.requestContext.http.method === "GET") {
    assert.deepEqual(result.state, state);
    assert.equal(result.writes, 0);
    assert.ok(result.calls.every(call => call.startsWith("GET ")));
  }
  return result;
}

if (process.argv[2] === "--invoke") {
  const { state, request, fault } = JSON.parse(readFileSync(0, "utf8"));
  const read = request.requestContext.http.method === "GET";
  Date.now = () => now + (read ? 600000 : 0); // A valid lookup outlives start permission.
  const calls = [], grants = [];
  const createdAt = new Date(now).toISOString(), attempts = [{ id: "attempt", exitCode: 0 }];
  let writes = 0;
  // The real adapter constructs commands. Only the service boundary is local.
  const tableName = "test-receipts";
  const client = {
    async send(command) {
      const q = command.input;
      if (q.TableName === "test-approvals") {
        assert.ok(command instanceof GetItemCommand);
        assert.equal(q.ConsistentRead, true);
        assert.equal(q.Key.pk.S, "approval#" + id);
        const active = fault !== "revoked" || grants.length === 1;
        return { Item: {
          pk: q.Key.pk, active: { BOOL: active }, enabled: { BOOL: !read }, grant: { S: JSON.stringify(plan) },
        } };
      }
      assert.equal(q.TableName, tableName);
      if (command instanceof GetItemCommand) {
        assert.equal(q.ConsistentRead, true);
        assert.equal(q.Key.pk.S, "forecast#" + id);
        return state.item ? { Item: state.item } : {};
      }
      assert.ok(command instanceof PutItemCommand);
      assert.equal(q.Item.pk.S, "forecast#" + id);
      if (state.item) {
        assert.equal(q.ExpressionAttributeValues[":previous"].S, state.item.etag.S);
        assert.notEqual(q.Item.etag.S, state.item.etag.S);
      } else {
        assert.match(q.ConditionExpression, /^attribute_not_exists/);
      }
      state.item = q.Item;
      writes++;
      if (fault === "lost-save" && writes === 2) throw Error("Lost storage acknowledgement");
      return {};
    },
  };
  const store = receiptStore({ client, tableName });
  globalThis.fetch = async (url, init) => {
    const req = new Request(url, init);
    const path = new URL(req.url);
    const call = req.method + " " + path.pathname;
    calls.push(call);
    assert.equal(path.origin, "https://primitivesystems.dev");
    assert.equal(req.headers.get("authorization"), read ? "Bearer fixture-read" : "Bearer fixture-run");
    const { workspaceId, projectId, environment, versionId, digest, maxCreditMicroUsd } = plan;
    const { name, timeoutSeconds, maxAttempts } = job;
    const version = { name, timeoutSeconds, maxAttempts, active: true, id: versionId, digest };
    switch (call) {
      case "GET /v1/me": return Response.json({ workspaceId, projectId, environment,
        backend: "aws", scopes: read ? ["read"] : ["read", "run"] });
      case "POST /v1/estimates": return Response.json({ reservedSeconds: 1860, maxCreditMicroUsd });
      case "GET /v1/usage": return Response.json({ availableSeconds: 2000, remainingProjectSeconds: 2000, currency: "USD" });
      case "GET /v1/jobs": return Response.json({ items: [{ name, activeVersionId: versionId, versions: [version] }] });
      case start: {
        assert.equal(req.headers.get("idempotency-key"), JSON.parse(state.item.payload.S).key);
        assert.deepEqual(await req.json(), { input: plan.input });
        state.output = await job.run(plan.input, { signal: new AbortController().signal });
        if (fault === "lost") throw Error("Lost reply from the synthetic service");
        return Response.json({ id: runId, job: name, versionId, createdAt, statusUrl, status: "queued" }, { status: 202 });
      }
      case "GET " + statusUrl: return Response.json({ id: runId, job: name, versionId, createdAt, statusUrl,
        status: "succeeded", output: state.output, error: null, lineage: null, artifacts: [], attempts,
        costMicroUsd: 6000, contentExpiresAt: new Date(now + 86400000).toISOString() });
      case "GET " + statusUrl + "/evidence": return Response.json({ runId, backend: "aws", status: "succeeded",
        costMicroUsd: 6000, attempts, attemptCount: 1, artifacts: [] });
      default: throw Error("Unexpected SDK request");
    }
  };
  const { default: job } = await import("../netlify-forecast/jobs/stock-year.ts");
  const { createForecastHandler } = await import("./handler.mjs");
  const readGrant = approvalReader({ client, tableName: "test-approvals" });
  const handler = createForecastHandler({
    ...gateway, store, apiKey: read ? "fixture-read" : "fixture-run",
    async loadApproval(query) {
      grants.push(query);
      return readGrant(query);
    },
  });
  const reply = await handler(request, {
    getRemainingTimeInMillis: () => (fault === "short" || (fault === "after-claim" && writes)) ? 100 : 60000,
  });
  assert.equal(reply.headers["cache-control"], "private, no-store");
  assert.doesNotMatch(reply.body, /fixture-|run_|ws_|prj_|ver_|"key"/);
  process.stdout.write(JSON.stringify({ state, calls, grants, writes, response: [reply.statusCode, JSON.parse(reply.body)] }));
} else {
  test("lose the HTTP 202, then recover only the owner's forecast from another process", () => {
    const { state, calls, writes, response } = invoke({}, event("POST"));
    assert.deepEqual(response, [202, { state: "accepted" }]); // Neither reader receives this reply.
    assert.equal(writes, 2);
    assert.equal(JSON.parse(state.item.payload.S).runId, runId);
    assert.equal(JSON.parse(state.item.payload.S).plan.owner, owner);
    assert.equal(calls.filter(call => call === start).length, 1);
    const other = invoke(state, event("GET", "other"));
    assert.deepEqual(other.response, [404, { state: "missing" }]);
    assert.deepEqual(other.calls, []);
    assert.deepEqual(other.grants, [{ id, owner: "other", action: "read" }]);
    const read = invoke(state, event("GET"));
    assert.deepEqual(read.calls, ["GET /v1/me", "GET " + statusUrl, "GET " + statusUrl + "/evidence"]);
    assert.deepEqual(read.response, [200, { state: "ready", result: { years: 1000, stockouts: 379 } }]);
  });

  test("recheck approval after claiming and before revealing the result", () => {
    const stopped = invoke({}, event("POST"), "revoked");
    assert.deepEqual(stopped.response, [409, { state: "blocked" }]);
    assert.equal(stopped.writes, 1);
    assert.equal(stopped.grants.length, 2);
    assert.ok(!stopped.calls.includes(start));
    const saved = invoke({}, event("POST"));
    assert.equal(saved.response[0], 202);
    const hidden = invoke(saved.state, event("GET"), "revoked");
    assert.deepEqual(hidden.response, [404, { state: "missing" }]);
    assert.equal(hidden.grants.length, 2);
  });

  test("recover a committed receipt when DynamoDB loses the write reply", () => {
    const saved = invoke({}, event("POST"), "lost-save");
    assert.deepEqual(saved.response, [503, { state: "unknown" }]);
    assert.equal(saved.calls.filter(call => call === start).length, 1);
    assert.equal(saved.writes, 2);
    const lookup = invoke(saved.state, event("GET"));
    assert.deepEqual(lookup.response, [200, { state: "ready", result: { years: 1000, stockouts: 379 } }]);
    const duplicate = invoke(saved.state, event("POST"));
    assert.deepEqual(duplicate.response, [202, { state: "accepted" }]);
    assert.deepEqual(duplicate.calls, []);
    assert.equal(duplicate.writes, 0);
  });

  test("lose the service reply after acceptance and never resubmit the claim", () => {
    const lost = invoke({}, event("POST"), "lost");
    assert.deepEqual(lost.response, [503, { state: "unknown" }]);
    assert.equal(lost.state.output.stockouts, 379);
    assert.equal(JSON.parse(lost.state.item.payload.S).runId, null);
    assert.equal(lost.calls.filter(call => call === start).length, 1);
    for (const method of ["GET", "POST"]) {
      const check = invoke(lost.state, event(method));
      assert.deepEqual(check.response, [409, { state: method === "GET" ? "unknown" : "blocked" }]);
      assert.deepEqual(check.calls, []);
      assert.equal(check.writes, 0);
    }
  });

  test("reject caller input, missing gateway identity or scope, and exhausted start budgets", () => {
    const anonymous = event("POST");
    delete anonymous.requestContext.authorizer;
    anonymous.headers["x-owner"] = owner;
    const wrong = event("POST"), issuer = event("POST"), gatewayMismatch = event("POST");
    wrong.requestContext.authorizer.jwt.scopes = ["reports:read"];
    issuer.requestContext.authorizer.jwt.claims.iss = "https://other.invalid";
    gatewayMismatch.requestContext.apiId = "other";
    for (const [request, status, fault] of [
      [anonymous, 403], [wrong, 403], [issuer, 403], [gatewayMismatch, 403],
      [{ ...event("POST"), body: JSON.stringify(plan.input) }, 400],
      [{ ...event("POST"), headers: { "x-forecast-action": "retry" } }, 400], [event("POST"), 503, "short"],
    ]) {
      const rejected = invoke({}, request, fault);
      assert.equal(rejected.response[0], status);
      assert.deepEqual(rejected.grants, []);
      assert.deepEqual(rejected.calls, []);
      assert.equal(rejected.writes, 0);
    }
    const late = invoke({}, event("POST"), "after-claim");
    assert.deepEqual(late.response, [409, { state: "blocked" }]);
    assert.equal(late.writes, 1);
    assert.ok(!late.calls.includes(start));
  });
}
