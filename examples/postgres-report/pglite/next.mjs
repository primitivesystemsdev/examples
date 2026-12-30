import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { overdueBills } from "../../next-postgres/bills/overdue.ts";
import { savedCheck } from "../../next-postgres/bills/saved.ts";
import { workOne } from "../../postgres-worker/queue.mjs";
import { buildReport } from "../compose/bills.mts";

const db = new PGlite("memory://");

// App side. Stand in for the session and approved statement lookup.
const statement = { id: "due-1", owner: "alice", before: "2026-12-01" };
const decisions = [];
let canRead = true;
async function authorize(id) {
  decisions.push(canRead);
  return canRead && id === statement.id ? statement : null;
}

let view;
const control = savedCheck(
  () => overdueBills(db, authorize, "check", statement.id),
  next => { view = next; },
);
async function expectCheck(expected) {
  await control.check();
  assert.deepEqual(view, expected);
}

// Worker side. It gets its input from the saved job.
function calculate(input, { owner }) {
  return db.transaction(async tx => {
    await tx.exec("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY");
    return buildReport(tx, { owner, input });
  });
}

async function jobs() {
  return (await db.query("SELECT * FROM primitive_reports.jobs")).rows;
}

try {
  const schema = new URL("../../postgres-worker/schema.sql", import.meta.url);
  await db.exec(await readFile(schema, "utf8"));
  await db.exec(`
    CREATE TABLE public.sample_bills (owner text NOT NULL, due date NOT NULL, paid boolean NOT NULL);
    INSERT INTO public.sample_bills VALUES
      ('alice', '2026-10-11', false), ('alice', '2026-11-30', false), ('bob', '2026-11-18', false);
  `);

  // Checking before Start must not create a job.
  await expectCheck({ status: "missing" });
  assert.equal((await jobs()).length, 0);

  // The real INSERT commits, then its reply is lost.
  const losesReply = {
    async query(sql, values) {
      await db.query(sql, values);
      throw new Error("Connection lost");
    },
  };
  assert.deepEqual(await overdueBills(losesReply, authorize, "start", statement.id), { status: "unknown" });
  await expectCheck({ status: "pending" });
  assert.equal((await jobs()).length, 1);

  assert.deepEqual(await workOne(db, calculate), { status: "succeeded" });
  const finished = await jobs();

  // A later payment changes the live count, not the saved one.
  await db.exec("UPDATE public.sample_bills SET paid = true WHERE owner = 'alice' AND due = '2026-11-30'");
  const live = await calculate({ before: statement.before }, statement);
  assert.equal(live.overdue, 1);
  await expectCheck({ status: "succeeded", overdue: 2 });
  const saved = view.overdue;

  // Revoke access after the first permission check, while the queue is answering.
  const checking = control.check();
  canRead = false;
  await checking;
  assert.deepEqual(decisions.slice(-2), [true, false]);
  assert.deepEqual(view, { status: "denied" });

  // Those reads left the only job untouched and gave the worker nothing to do.
  assert.deepEqual(await jobs(), finished);
  assert.deepEqual(await workOne(db, calculate), { status: "idle" });
  console.log(JSON.stringify({ saved, live: live.overdue, jobs: finished.length, revoked: view.status }));
} finally {
  await db.close();
}
