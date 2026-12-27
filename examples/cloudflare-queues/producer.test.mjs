import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { checkReport, requeue, saveAndSend } from "./producer.mjs";
import worker, { readReport } from "./worker.mjs";

const schema = readFileSync(new URL("./schema.sql", import.meta.url), "utf8");
const id = "a".repeat(32);
const input = { id, owner: "store", stock: 300 };
const result = { stock: 300, trials: 100000, stockouts: 49415, totalShortfall: 1319085 };

// Only the D1 methods used by the producer and the local worker path.
function d1(sqlite) {
  const prepare = (sql, args = []) => ({
    bind: (...values) => prepare(sql, values),
    async first() {
      const row = sqlite.prepare(sql).get(...args);
      return row ? { ...row } : null;
    },
    async run() {
      return { meta: { changes: Number(sqlite.prepare(sql).run(...args).changes) } };
    },
  });
  return { prepare };
}

function setup(t) {
  const sqlite = new DatabaseSync(":memory:");
  t.after(() => sqlite.close());
  sqlite.exec(schema);
  const sent = []; // every send attempt
  const pending = []; // messages the queue accepted
  const faults = []; // one entry per send, for example { copies: 0, error: "lost" }
  const REPORTS = {
    async send(body) {
      const { copies = 1, error } = faults.shift() ?? {};
      sent.push(body);
      for (let i = 0; i < copies; i++) pending.push(structuredClone(body));
      if (error) throw new Error(error);
    },
  };
  const env = { DB: d1(sqlite), REPORTS };

  // Deliver messages in order until the queue is empty. Return the delivery count.
  async function drain() {
    let deliveries = 0;
    while (pending.length) {
      assert.ok(++deliveries <= 20, "queue did not drain");
      const outcomes = [];
      const message = {
        body: pending.shift(),
        ack: () => outcomes.push("ack"),
        retry: () => outcomes.push("retry"),
      };
      await worker.queue({ messages: [message] }, env);
      assert.deepEqual(outcomes, ["ack"]);
    }
    return deliveries;
  }
  const rows = () => sqlite.prepare("SELECT * FROM reports ORDER BY id").all();
  return { sqlite, env, sent, pending, faults, drain, rows };
}

test("a lost first send stays saved until an explicit requeue", async (t) => {
  const { env, sent, pending, faults, drain } = setup(t);
  faults.push({ copies: 0, error: "send lost" });
  await assert.rejects(saveAndSend(env, input), /send lost/);

  // Neither a lookup nor a repeated save dispatches the stranded report.
  assert.deepEqual(await checkReport(env.DB, "store", id), { stock: 300, phase: "ready", trials: 0 });
  assert.equal(await checkReport(env.DB, "other", id), null);
  assert.equal(await saveAndSend(env, input), "exists");
  assert.equal(sent.length, 1);
  assert.equal(pending.length, 0);
  assert.equal(await readReport(env.DB, "store", id), null);

  assert.equal(await requeue(env, input), true);
  assert.deepEqual(pending, [{ id }]);
  assert.equal(await drain(), 4);
  assert.deepEqual(await checkReport(env.DB, "store", id), { stock: 300, phase: "done", trials: 100000 });
  assert.deepEqual(await readReport(env.DB, "store", id), result);
  assert.equal(await readReport(env.DB, "other", id), null);

  assert.equal(await requeue(env, input), false);
  assert.equal(pending.length, 0);
});

test("duplicate deliveries complete one row once", async (t) => {
  const { sqlite, env, pending, faults, drain, rows } = setup(t);
  sqlite.exec(`CREATE TABLE publications(id TEXT);
    CREATE TRIGGER published AFTER UPDATE ON reports WHEN NEW.phase='done'
    BEGIN INSERT INTO publications VALUES(NEW.id); END;`);

  // The queue stored two copies, but the producer saw an error and requeued.
  faults.push({ copies: 2, error: "send reply lost" });
  await assert.rejects(saveAndSend(env, input), /send reply lost/);
  assert.equal(await requeue(env, input), true);
  assert.deepEqual(pending, [{ id }, { id }, { id }]);
  assert.equal(await drain(), 6);

  // One more copy arrives after completion.
  const finished = rows();
  pending.push({ id });
  assert.equal(await drain(), 1);
  assert.deepEqual(rows(), finished);
  assert.equal(finished.length, 1);
  assert.equal(finished[0].phase, "done");
  assert.deepEqual(await readReport(env.DB, "store", id), result);
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM publications").get().n, 1);
});

test("a lost save reply is recovered without a second row", async (t) => {
  const { env, sent, rows } = setup(t);
  const DB = {
    prepare: (sql) => ({
      bind: (...args) => ({
        async run() {
          await env.DB.prepare(sql).bind(...args).run();
          throw new Error("save reply lost");
        },
      }),
    }),
  };
  await assert.rejects(saveAndSend({ ...env, DB }, input), /save reply lost/);
  assert.equal(sent.length, 0);
  assert.equal((await checkReport(env.DB, "store", id)).phase, "ready");
  assert.equal(await requeue(env, input), true);
  assert.deepEqual(sent, [{ id }]);
  assert.equal(rows().length, 1);
});

test("repeated saves cannot send twice or change the row", async (t) => {
  const { env, sent, rows } = setup(t);
  const outcomes = await Promise.all([saveAndSend(env, input), saveAndSend(env, input)]);
  assert.deepEqual(outcomes.sort(), ["exists", "sent"]);
  const saved = rows();
  await assert.rejects(saveAndSend(env, { ...input, owner: "other" }), /does not match/);
  await assert.rejects(saveAndSend(env, { ...input, stock: 301 }), /does not match/);
  assert.equal(await saveAndSend(env, input), "exists");
  assert.deepEqual(rows(), saved);
  assert.deepEqual(sent, [{ id }]);
});

test("requeue refuses missing, changed, finished and hosted rows", async (t) => {
  const { sqlite, env, sent, rows } = setup(t);
  assert.equal(await requeue(env, input), false);
  const changes = [
    "owner='other'", "stock=301", "phase='unconfirmed'", "phase='waiting'",
    "phase='done'", "phase='failed'", "phase='revoked'", "run_id='run_fixture'",
    "workspace='ws', project='prj', version='ver', approved_until=unixepoch()+900",
  ];
  for (const [i, change] of changes.entries()) {
    const original = { ...input, id: String(i).padStart(32, "0") };
    sqlite.prepare("INSERT INTO reports(id, owner, stock) VALUES(?, 'store', 300)").run(original.id);
    sqlite.prepare(`UPDATE reports SET ${change} WHERE id=?`).run(original.id);
    const before = rows();
    assert.equal(await requeue(env, original), false, change);
    assert.deepEqual(rows(), before, change);
  }
  assert.equal(sent.length, 0); // Nothing here ever reaches the worker.
});

test("invalid input is neither saved nor sent, and hosted fields are ignored", async (t) => {
  const { env, sent, rows } = setup(t);
  const invalid = [
    { id: "A".repeat(32) }, { id: "a".repeat(31) }, { id: undefined }, { owner: "" },
    { owner: undefined }, { owner: "  " }, { stock: -1 }, { stock: 10001 }, { stock: 1.5 }, { stock: "300" },
  ];
  for (const change of invalid) {
    await assert.rejects(saveAndSend(env, { ...input, ...change }), TypeError);
    await assert.rejects(requeue(env, { ...input, ...change }), TypeError);
  }
  assert.equal(rows().length, 0);
  assert.equal(sent.length, 0);

  await saveAndSend(env, { ...input, workspace: "ws", project: "prj", version: "ver", approved_until: 1 });
  const [row] = rows();
  assert.deepEqual([row.workspace, row.project, row.version, row.approved_until], [null, null, null, null]);
  assert.deepEqual(sent, [{ id }]);
});

test("a hosted report cannot be mistaken for a local save", async (t) => {
  const { sqlite, env, sent, rows } = setup(t);
  sqlite.prepare(
    "INSERT INTO reports(id,owner,stock,workspace,project,version,approved_until) " +
    "VALUES(?,?,?,'ws','prj','ver',unixepoch()+900)",
  ).run(id, input.owner, input.stock);
  const before = rows();
  assert.equal(await checkReport(env.DB, input.owner, id), null);
  await assert.rejects(saveAndSend(env, input), /does not match/);
  assert.equal(await requeue(env, input), false);
  assert.deepEqual(sent, []);
  assert.deepEqual(rows(), before);
});
