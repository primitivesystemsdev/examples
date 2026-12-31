import assert from "node:assert/strict";
import test from "node:test";
import { ConditionalCheckFailedException, GetItemCommand, PutItemCommand } from "@aws-sdk/client-dynamodb";
import { receiptStore } from "./store.mjs";

const id = "spring";
const tableName = "forecast-test";
const pk = { S: "forecast#spring" };
const claim = {
  plan: { id, owner: "shop", input: { seed: 41, reserve: 100, years: 1000 } },
  key: "72a706c1-1051-4a4e-aa1f-155a49b952cb", retried: false, runId: null,
};
const saved = { ...claim, runId: "run_" + "5".repeat(32), createdAt: "2030-01-01T00:00:00Z", stopped: false };
const storeWith = send => receiptStore({ client: { send }, tableName });
const read = store => store.getWithMetadata(id, { consistency: "strong", type: "json" });

test("strong reads and conditional writes round-trip the claim and receipt under one key", async () => {
  let item;
  const store = storeWith(async command => {
    const input = command.input;
    assert.equal(input.TableName, tableName);
    if (command instanceof GetItemCommand) {
      assert.deepEqual(input.Key, { pk });
      assert.equal(input.ConsistentRead, true);
      return item ? { Item: item } : {};
    }
    assert.ok(command instanceof PutItemCommand);
    const condition = input.ConditionExpression.replace(/#\w+/g, key => input.ExpressionAttributeNames[key])
      .replace(/\s+/g, "");
    if (!item) {
      assert.equal(condition, "attribute_not_exists(pk)");
    } else {
      const match = /^etag=(:\w+)$/.exec(condition);
      assert.ok(match, condition);
      assert.deepEqual(input.ExpressionAttributeValues[match[1]], item.etag);
    }
    assert.match(input.Item.etag.S, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    assert.deepEqual(input.Item, { pk, etag: { S: input.Item.etag.S }, payload: { S: JSON.stringify(item ? saved : claim) } });
    item = input.Item;
    return {};
  });

  assert.equal(await read(store), null);
  const first = await store.setJSON(id, claim, { onlyIfNew: true });
  assert.deepEqual(first, { modified: true, etag: item.etag.S });
  assert.deepEqual(await read(store), { data: claim, etag: first.etag });
  const next = await store.setJSON(id, saved, { onlyIfMatch: first.etag });
  assert.deepEqual(next, { modified: true, etag: item.etag.S });
  assert.notEqual(next.etag, first.etag);
  assert.deepEqual(await read(store), { data: saved, etag: next.etag });
});

test("only a failed write condition reports a conflict", async () => {
  const store = storeWith(async command => {
    assert.ok(command instanceof PutItemCommand);
    throw new ConditionalCheckFailedException({ $metadata: {}, message: "stale" });
  });
  assert.deepEqual(await store.setJSON(id, claim, { onlyIfNew: true }), { modified: false });
  assert.deepEqual(await store.setJSON(id, saved, { onlyIfMatch: claim.key }), { modified: false });
});

test("a lost write reply propagates and a fresh reader can find the original claim", async () => {
  let item;
  const lost = new Error("reply lost");
  const store = storeWith(async command => {
    assert.ok(command instanceof PutItemCommand);
    assert.equal(item, undefined);
    item = command.input.Item;
    throw lost;
  });
  await assert.rejects(store.setJSON(id, claim, { onlyIfNew: true }), error => error === lost);
  const fresh = storeWith(async command => {
    assert.ok(command instanceof GetItemCommand);
    return { Item: item };
  });
  assert.deepEqual(await read(fresh), { data: claim, etag: item.etag.S });
});

test("failed reads and malformed rows never look like a vacant key", async () => {
  const failure = new Error("read unavailable");
  await assert.rejects(read(storeWith(async () => { throw failure; })), error => error === failure);
  const etag = { S: claim.key };
  const payload = { S: JSON.stringify(claim) };
  for (const Item of [{}, { pk, etag }, { pk, payload }, { pk, etag, payload: { S: "{" } }]) {
    await assert.rejects(read(storeWith(async () => ({ Item }))));
  }
});
