import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { confirm, submit } from "../postgres-worker/queue.mjs";
import { approveReport, confirmReport } from "./report.mjs";

const alice = ["demo-alice", "november", "2026-11"];
const job = { owner: alice[0], id: alice[1], input: { month: alice[2] } };

// Exercise actual SQL and rollback without Prisma or a PostgreSQL server.
// SQLite reads JSON directly from text. It can't test PostgreSQL locking.
function trial(t) {
  const sql = new DatabaseSync(":memory:");
  t.after(() => sql.close());
  sql.exec(`
    ATTACH ':memory:' AS public;
    ATTACH ':memory:' AS primitive_reports;
    CREATE TABLE public."ReportDraft" (
      owner TEXT, id TEXT, month TEXT, approved INTEGER DEFAULT 0, PRIMARY KEY (owner, id)
    );
    CREATE TABLE primitive_reports.jobs (
      owner TEXT, id TEXT, input TEXT, status TEXT DEFAULT 'pending', result TEXT, PRIMARY KEY (owner, id)
    );
  `);
  sql.prepare('INSERT INTO public."ReportDraft" (owner, id, month) VALUES (?, ?, ?)').run(...alice);

  const raw = {
    sql(parts, ...values) {
      const text = parts.join("?").replace("j.input::json", "j.input");
      return { returnsRow: spec => ({ build: () => ({ text, values, spec }) }) };
    },
  };
  function query({ text, values, spec }) {
    const statement = sql.prepare(text);
    assert.deepEqual(statement.columns().map(c => c.name), Object.keys(spec));
    return statement.all(...values);
  }
  const ReportDraft = {
    where({ owner, id, month, approved }) {
      assert.equal(approved, false);
      return {
        updateAndCount(data) {
          assert.deepEqual(data, { approved: true });
          return sql.prepare(`UPDATE public."ReportDraft" SET approved = 1
            WHERE owner = ? AND id = ? AND month = ? AND approved = 0`).run(owner, id, month).changes;
        },
      };
    },
  };
  const db = {
    raw,
    query(plan) {
      assert.equal(sql.isTransaction, false);
      assert.match(plan.text, /^\s*SELECT /);
      return query(plan);
    },
    async transaction(write) {
      sql.exec("BEGIN");
      try {
        const result = await write({ raw, query, orm: { public: { ReportDraft } } });
        sql.exec("COMMIT");
        return result;
      } catch (error) {
        sql.exec("ROLLBACK");
        throw error;
      }
    },
  };
  // Also exercise the original queue statements directly against the same rows.
  const queue = { query: (text, values) => ({ rows: sql.prepare(text.replace(/\$\d+/g, "?")).all(...values) }) };
  return { db, sql, queue };
}

test("lost approval reply leaves one job that can be confirmed without writing", async t => {
  const { db, sql, queue } = trial(t);
  const lost = {
    async transaction(write) {
      await db.transaction(write);
      throw new Error("Lost the commit reply.");
    },
  };
  await assert.rejects(approveReport(lost, ...alice), /Lost the commit reply/);
  assert.equal(sql.prepare("SELECT count(*) AS n FROM primitive_reports.jobs").get().n, 1);
  assert.deepEqual(await confirm(queue, job), { status: "pending" });
  const changes = () => sql.prepare("SELECT total_changes() AS n").get().n;
  const before = changes();
  assert.deepEqual(await confirmReport(db, ...alice), { status: "pending" });
  assert.deepEqual(await confirmReport(db, "demo-bob", "november", "2026-11"), { status: "missing" });
  assert.deepEqual(await confirmReport(db, "demo-alice", "november", "2026-12"), { status: "conflict" });
  assert.equal(changes(), before);

  const result = { month: "2026-11", ordersChecked: 5 };
  sql.prepare("UPDATE primitive_reports.jobs SET status = 'succeeded', result = ?").run(JSON.stringify(result));
  assert.deepEqual(await confirmReport(db, ...alice), { status: "succeeded", result });
  sql.exec(`UPDATE public."ReportDraft" SET month = '2026-12'`);
  assert.deepEqual(await confirmReport(db, ...alice), { status: "missing" });
  sql.exec(`UPDATE public."ReportDraft" SET month = '2026-11', approved = 0`);
  assert.deepEqual(await confirmReport(db, ...alice), { status: "missing" });
});

test("a stale or missing draft rolls back the queue insert", async t => {
  const { db, queue, sql } = trial(t);
  await assert.rejects(approveReport(db, "demo-alice", "november", "2026-12"), /No matching draft/);
  await assert.rejects(approveReport(db, "demo-bob", "november", "2026-11"), /No matching draft/);
  assert.equal(sql.prepare("SELECT count(*) AS n FROM primitive_reports.jobs").get().n, 0);
  assert.deepEqual(await confirm(queue, job), { status: "missing" });
  assert.deepEqual(await approveReport(db, ...alice), { status: "pending" });
  await assert.rejects(approveReport(db, ...alice), /ID in use/);
});

test("an unrelated pending job with identical input cannot approve a draft", async t => {
  const { db, queue, sql } = trial(t);
  await submit(queue, job);
  await assert.rejects(approveReport(db, ...alice), /ID in use/);
  assert.equal(sql.prepare('SELECT approved FROM public."ReportDraft"').get().approved, 0);
  assert.deepEqual(await confirmReport(db, ...alice), { status: "missing" });
});

test("both operations check the queue key and report month", async t => {
  const { db } = trial(t);
  for (const call of [approveReport, confirmReport]) {
    await assert.rejects(call(db, " ", "november", "2026-11"), { code: "INVALID_JOB" });
    await assert.rejects(call(db, "demo-alice", "../november", "2026-11"), { code: "INVALID_JOB" });
    await assert.rejects(call(db, "demo-alice", "november", "2026-13"), /YYYY-MM/);
  }
});
