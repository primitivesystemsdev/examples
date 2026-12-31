import assert from "node:assert/strict";
import test from "node:test";
import { GetItemCommand } from "@aws-sdk/client-dynamodb";
import { approvalReader } from "./approval.mjs";

const read = { id: "spring", owner: "shop", action: "read" };
const start = { ...read, action: "start" };
const plan = {
  id: read.id, owner: read.owner, input: { seed: 41, reserve: 100, years: 1000 },
  workspaceId: "ws_" + "1".repeat(32), projectId: "prj_" + "2".repeat(32),
  environment: "development", versionId: "ver_" + "3".repeat(32), digest: "4".repeat(64),
  maxCreditMicroUsd: 186000, startBefore: Date.parse("2030-01-01T00:02:00Z"),
};
const pk = { S: "approval#spring" };
const item = {
  pk, active: { BOOL: true }, enabled: { BOOL: true }, grant: { S: JSON.stringify(plan) },
};

function reader(current) {
  const tableName = "fixture-approvals";
  const client = {
    async send(command) {
      assert.ok(command instanceof GetItemCommand);
      assert.deepEqual(command.input, { TableName: tableName, Key: { pk }, ConsistentRead: true });
      return { Item: current() };
    },
  };
  return approvalReader({ client, tableName });
}

test("revoking starts preserves reads until the owner loses access", async () => {
  let row = item;
  const load = reader(() => row);
  const approved = await load(start);
  assert.deepEqual(approved, plan);
  assert.ok(Object.isFrozen(approved) && Object.isFrozen(approved.input));
  assert.equal(await load({ ...read, owner: "other" }), null);
  row = { ...item, enabled: { BOOL: false } };
  assert.equal(await load(start), null);
  assert.deepEqual(await load(read), plan);
  row = { ...item, active: { BOOL: false } };
  assert.equal(await load(read), null);
  assert.equal(await load(start), null);
});

test("deny absent, mismatched or malformed approvals for both actions", async () => {
  for (const row of [
    undefined, { ...item, pk: { S: "approval#other" } }, { ...item, active: { S: "true" } },
    { ...item, grant: { S: "{" } },
    ...[{ id: "other" }, { owner: "other" }, { retryBefore: plan.startBefore },
      { input: {} }, { digest: "" }, { action: "start" }]
      .map(change => ({ ...item, grant: { S: JSON.stringify({ ...plan, ...change }) } })),
  ]) {
    const load = reader(() => row);
    assert.equal(await load(read), null);
    assert.equal(await load(start), null);
  }
});

test("missing start permission never authorizes a launch", async () => {
  const grant = { S: JSON.stringify({ ...plan, retryBefore: null }) };
  const load = reader(() => ({ pk, active: { BOOL: true }, grant }));
  assert.equal(await load(start), null);
  assert.deepEqual(await load(read), { ...plan, retryBefore: null });
});

test("never look up retries, empty owners or invalid IDs", async () => {
  const load = reader(() => assert.fail("unexpected read"));
  for (const change of [{ action: "retry" }, { owner: " " }, { id: "spring/sale" }]) {
    assert.equal(await load({ ...start, ...change }), null);
  }
});
