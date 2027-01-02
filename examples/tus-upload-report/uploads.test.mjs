import assert from "node:assert/strict";
import { hash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { buildReport } from "./report.mts";
import { initialize, finish, check } from "./uploads.mts";

const raw = Buffer.from("[[0, 1], [2, 2]]\n");
const ref = { owner: "demo", id: "a".repeat(32), sha256: hash("sha256", raw) };
const file = { id: ref.id, size: raw.length, offset: raw.length };
const store = {
  async getUpload() { return file; },
  async *read() { yield raw.subarray(0, 5); yield raw.subarray(5); },
};

function queue() {
  const counts = { writes: 0, reads: 0 };
  let copied;
  let value;
  function reply(id) {
    if (!copied) return { ok: false, outcome: "unknown" };
    if (!value) return { ok: true, receipt: { id, status: "pending" } };
    return { ok: true, receipt: { id, status: "succeeded" }, value };
  }
  return {
    counts,
    async requestJobChecked(id, bytes) {
      counts.writes++;
      assert.equal(id, "tus-" + ref.id);
      assert.deepEqual(bytes, raw);
      copied = Buffer.from(bytes);
      return reply(id);
    },
    async readJobChecked(id, bytes) {
      counts.reads++;
      assert.equal(id, "tus-" + ref.id);
      assert.deepEqual(bytes, raw);
      return reply(id);
    },
    work() { value = buildReport(JSON.parse(copied.toString())); },
  };
}

test("totals match a direct enumeration, even with a repeated observation", () => {
  let totals = [0];
  const weeks = [0, 2, 2];
  for (let i = 0; i < 8; i++) totals = totals.flatMap(t => weeks.map(n => t + n));
  totals.sort((a, b) => a - b);
  const exact = totals[Math.ceil(totals.length * 0.9) - 1];
  assert.deepEqual(buildReport([weeks, [0], [0, 1], Array(16).fill(500)]), [exact, 0, 6, 4000]);
  for (const invalid of [[], [[]], [[501]], [[-1]], [[1.1]], [["2"]], [Array(17).fill(1)]]) {
    assert.throws(() => buildReport(invalid));
  }
});

test("two finish hooks on separate connections submit once and preserve the uploaded bytes", async t => {
  const dir = mkdtempSync("./test-ledger-");
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const db = new DatabaseSync(dir + "/app.sqlite");
  const other = new DatabaseSync(dir + "/app.sqlite");
  t.after(() => { db.close(); other.close(); });
  initialize(db);
  const client = queue();
  const jobs = await Promise.all([finish(db, client, store, ref), finish(other, client, store, ref)]);
  assert.deepEqual(jobs, [{ status: "pending" }, { status: "pending" }]);
  assert.deepEqual(client.counts, { writes: 1, reads: 1 });
  client.work();
  assert.deepEqual(await check(other, client, ref), { status: "succeeded", totals: [6, 16] });
});

test("a lost reply survives closing the app database, without another upload read or submission", async t => {
  const dir = mkdtempSync("./test-reopen-");
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = dir + "/app.sqlite";
  const db = new DatabaseSync(path);
  initialize(db);
  const client = queue();
  const disconnected = {
    ...client,
    async requestJobChecked(...args) {
      await client.requestJobChecked(...args);
      return { ok: false, outcome: "unknown" };
    },
  };
  try { await assert.rejects(finish(db, disconnected, store, ref), /unknown/); }
  finally { db.close(); }
  const reopened = new DatabaseSync(path, { readOnly: true });
  t.after(() => reopened.close());
  assert.deepEqual(await check(reopened, client, ref), { status: "pending" });
  client.work();
  const missingStore = { getUpload() { assert.fail("Original input was already saved"); } };
  assert.deepEqual(await finish(reopened, client, missingStore, ref), { status: "succeeded", totals: [6, 16] });
  await assert.rejects(check(reopened, client, { ...ref, owner: "other" }), /No access/);
  await assert.rejects(check(reopened, client, { ...ref, sha256: "0".repeat(64) }), /changed/);
  assert.deepEqual(client.counts, { writes: 1, reads: 2 });
});

test("if the request never reached the worker, a second callback stops on unknown", async t => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  initialize(db);
  const client = queue();
  const offline = { ...client, async requestJobChecked() { throw Error("offline"); } };
  await assert.rejects(finish(db, offline, store, ref), /offline/);
  await assert.rejects(finish(db, client, store, ref), /unknown/);
  assert.deepEqual(client.counts, { writes: 0, reads: 1 });
});

test("reject unready, incomplete, oversized or changed uploads before creating a row", async t => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  initialize(db);
  const client = queue();
  for (const changed of [
    { offset: 0 }, { size: undefined }, { size: 262145, offset: 262145 },
    { needsCompletion: true }, { id: "b".repeat(32) },
  ]) {
    const wrong = { ...store, async getUpload() { return { ...file, ...changed }; } };
    await assert.rejects(finish(db, client, wrong, ref), /complete/);
  }
  for (const bytes of [raw.subarray(1), Buffer.concat([raw, raw]), Buffer.alloc(raw.length)]) {
    const wrong = { ...store, async *read() { yield bytes; } };
    await assert.rejects(finish(db, client, wrong, ref), /Short read|grew|changed/);
  }
  const decimal = Buffer.from("[[0.99999999999999999999]]");
  const malformed = {
    async getUpload() { return { ...file, size: decimal.length, offset: decimal.length }; },
    async *read() { yield decimal; },
  };
  await assert.rejects(finish(db, client, malformed, { ...ref, sha256: hash("sha256", decimal) }), /integer/);
  db.exec("BEGIN");
  await assert.rejects(finish(db, client, store, ref), /autocommit/);
  db.exec("ROLLBACK");
  await assert.rejects(check(db, client, ref), /No saved input/);
  assert.deepEqual(client.counts, { writes: 0, reads: 0 });
});

test("stop on a conflict, unexpected receipt or malformed saved result", async t => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  initialize(db);
  const client = queue();
  await finish(db, client, store, ref);
  const receipt = { id: "tus-" + ref.id, status: "succeeded" };
  for (const [reply, reason] of [
    [{ ok: false, outcome: "conflict" }, /conflict/],
    [{ ok: true, receipt: { ...receipt, id: "other" } }, /Unexpected job/],
    [{ ok: true, receipt: { ...receipt, status: "failed" }, value: [6, 16] }, /Unexpected status/],
    [{ ok: true, receipt, value: [6] }, /Unexpected report/],
    [{ ok: true, receipt, value: [6, "16"] }, /Unexpected report/],
  ]) {
    const broken = { ...client, async readJobChecked() { return reply; } };
    await assert.rejects(check(db, broken, ref), reason);
  }
  assert.equal(client.counts.writes, 1);
});
