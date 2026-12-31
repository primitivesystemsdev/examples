import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { defineTasks, jobs, task } from "@farm.js/jobs";
import { createJobsRuntimeConformance } from "@farm.js/jobs/testing";
import { postgresReports } from "./runtime.mjs";

const db = new PGlite("memory://");
try {
  const schema = import.meta.resolve(
    "@primitivesystemsdev/first-worker/examples/postgres-worker/schema.sql",
  );
  await db.exec(await readFile(new URL(schema), "utf8"));

  let active;
  for (const check of createJobsRuntimeConformance({
    runtime() {
      active = postgresReports(db);
      return active.runtime;
    },
    async drive() {
      await active.work();
    },
  })) {
    await check.run();
    console.log(check.name);
    // Each case gets an empty queue in this throwaway in-memory database.
    await db.exec("TRUNCATE primitive_reports.jobs");
  }

  function reopen() {
    const reports = postgresReports(db);
    const tasks = defineTasks({
      balance: task({
        run({ cents }) {
          if (cents < 0) throw new Error("Negative balance.");
          return cents;
        },
      }),
    });
    jobs({ runtime: reports.runtime, tasks });
    return reports;
  }

  const request = ["balance", { cents: 325 }, "march-v1"];
  await reopen().save(...request);
  const reader = reopen();
  assert.deepEqual(await reader.check(...request), { status: "queued" });
  await assert.rejects(reader.workSaved("balance", { cents: 326 }, request[2]), /different input/);
  assert.deepEqual(await reader.check(...request), { status: "queued" });
  await assert.rejects(reader.check("balance", request[1], "other"), /not found/);
  await reopen().workSaved(...request);
  assert.deepEqual(await reader.check(...request), { status: "completed", output: 325 });
  await assert.rejects(reader.workSaved(...request), /already completed/);
  assert.equal((await reopen().work()).status, "idle");

  await db.exec("TRUNCATE primitive_reports.jobs");
  const invalid = ["balance", { cents: -1 }, "negative"];
  await reader.save(...invalid);
  await reader.workSaved(...invalid);
  await assert.rejects(reader.workSaved(...invalid), /already failed/);
  await reader.save(...request);
  await assert.rejects(reader.workSaved(...request), /private queue/);
  assert.deepEqual(await reader.check(...request), { status: "queued" });
  console.log("Recovered one report without a second submission.");
} finally {
  await db.close();
}
