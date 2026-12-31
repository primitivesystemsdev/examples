import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";

if (process.argv[2] !== "--cold") {
  test("cold start refuses a short POST and checks both tables on GET", () => {
    execFileSync(process.execPath, [import.meta.filename, "--cold"], {
      timeout: 10000,
      env: {
        AWS_EC2_METADATA_DISABLED: "true", AWS_REGION: "us-east-1",
        REPORT_ISSUER: "https://issuer.invalid", REPORT_API_ID: "demo", REPORT_STAGE: "test",
        REPORT_APPROVALS: "test-approvals", REPORT_RECEIPTS: "test-receipts",
        PRIMITIVE_REPORT_KEY: "fixture-only",
      },
    });
  });
} else {
  // Install the offline boundaries before the entry module creates its client.
  const calls = [];
  globalThis.fetch = async () => { calls.push("unexpected fetch"); throw Error("offline"); };
  const { DynamoDBClient, GetItemCommand } = await import("@aws-sdk/client-dynamodb");
  DynamoDBClient.prototype.send = async function (command) {
    const { TableName, Key, ConsistentRead } = command.input;
    calls.push([command instanceof GetItemCommand, TableName, Key, ConsistentRead]);
    if (TableName !== "test-approvals") return {};
    const grant = {
      id: "spring", owner: "shop", input: { seed: 41, reserve: 100, years: 1000 },
      workspaceId: "ws_" + "1".repeat(32), projectId: "prj_" + "2".repeat(32),
      environment: "development", versionId: "ver_" + "3".repeat(32), digest: "4".repeat(64),
      maxCreditMicroUsd: 186000, startBefore: 1,
    };
    return { Item: {
      pk: Key.pk, active: { BOOL: true }, enabled: { BOOL: false }, grant: { S: JSON.stringify(grant) },
    } };
  };
  const { handler } = await import("./entry.mjs");
  async function invoke(method) {
    const routeKey = method + " /reports/{id}";
    const scopes = [method === "GET" ? "reports:read" : "reports:start"];
    const jwt = { claims: { iss: "https://issuer.invalid", sub: "shop" }, scopes };
    const reply = await handler({
      version: "2.0", routeKey, rawPath: "/reports/spring", pathParameters: { id: "spring" },
      requestContext: { apiId: "demo", stage: "test", routeKey, http: { method }, authorizer: { jwt } },
    }, { getRemainingTimeInMillis: () => 3000 });
    return [reply.statusCode, JSON.parse(reply.body)];
  }
  assert.deepEqual(await invoke("POST"), [503, { state: "unavailable" }]);
  assert.deepEqual(calls, []);
  assert.deepEqual(await invoke("GET"), [404, { state: "missing" }]);
  assert.deepEqual(calls, [
    [true, "test-approvals", { pk: { S: "approval#spring" } }, true],
    [true, "test-receipts", { pk: { S: "forecast#spring" } }, true],
  ]);
}
