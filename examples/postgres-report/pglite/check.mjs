import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { buildReport } from "../compose/bills.mts";
import { confirm, submit, workOne } from "../../postgres-worker/queue.mjs";

const db = new PGlite("memory://");

// Keep the queue's writes outside the read-only calculation.
function readOnly(run) {
  return db.transaction(async tx => {
    await tx.exec("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY");
    return run(tx);
  });
}

function calculate(input, { owner }) {
  return readOnly(tx => buildReport(tx, { owner, input }));
}

try {
  const schema = new URL("../../postgres-worker/schema.sql", import.meta.url);
  await db.exec(await readFile(schema, "utf8"));
  await db.exec(`
    CREATE TABLE public.sample_bills (owner text NOT NULL, due date NOT NULL, paid boolean NOT NULL);
    INSERT INTO public.sample_bills VALUES
      ('alice', '2026-10-11', false), ('alice', '2026-11-30', false),
      ('alice', '2026-12-01', false), ('alice', '2026-11-10', true),
      ('bob',   '2026-11-18', false);
  `);

  const payment = "UPDATE public.sample_bills SET paid = true WHERE owner = $1 AND due = $2";
  const bill = ["alice", "2026-11-30"];
  await assert.rejects(readOnly(tx => tx.query(payment, bill)), { code: "25006" });

  const alice = { owner: "alice", id: "due-1", input: { before: "2026-12-01" } };
  const bob = { ...alice, owner: "bob" };
  await submit(db, alice); // Discard the reply. Recover with a read.
  assert.deepEqual(await confirm(db, alice), { status: "pending" });
  const changed = { ...alice, input: { before: "2026-12-02" } };
  assert.deepEqual(await confirm(db, changed), { status: "conflict" });
  assert.deepEqual(await confirm(db, bob), { status: "missing" });
  assert.deepEqual(await submit(db, bob), { status: "pending" });

  // The worker takes the oldest available request. Confirm each owner separately.
  for (let pass = 0; pass < 2; pass++) {
    assert.deepEqual(await workOne(db, calculate), { status: "succeeded" });
  }
  assert.deepEqual(await workOne(db, calculate), { status: "idle" });

  // A later payment changes a fresh query. It must leave the saved answer intact.
  await db.query(payment, bill);
  const now = await calculate(alice.input, alice);
  const aliceSaved = await confirm(db, alice);
  const bobSaved = await confirm(db, bob);
  assert.equal(now.overdue, 1);
  assert.deepEqual(aliceSaved, { status: "succeeded", result: { overdue: 2 } });
  assert.deepEqual(bobSaved, { status: "succeeded", result: { overdue: 1 } });
  console.log(JSON.stringify({
    aliceSaved: aliceSaved.result.overdue, aliceNow: now.overdue, bobSaved: bobSaved.result.overdue,
  }));
} finally {
  await db.close();
}
