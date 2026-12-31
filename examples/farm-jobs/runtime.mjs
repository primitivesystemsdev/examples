import { createHash, randomUUID } from "node:crypto";
import { defineJobsRuntime, JobsRuntimeError } from "@farm.js/jobs";
import {
  confirm,
  status,
  submit,
  workOne,
} from "@primitivesystemsdev/first-worker/examples/postgres-worker/queue.mjs";

// One private database per operator. Within it, scope handles to a task.
function report(task, input, key) {
  const id = key ? createHash("sha256").update(key).digest("hex") : randomUUID();
  return { owner: task.key, id, input };
}

function describe(row) {
  switch (row.status) {
    case "missing":
      throw new JobsRuntimeError("Report not found.", 404);
    case "conflict":
      throw new JobsRuntimeError("This key was saved with different input.", 409);
    case "pending":
      // The queue does not distinguish waiting from an active claim on reads.
      return { status: "queued" };
    case "succeeded":
      return row.result.ok
        ? { status: "completed", output: row.result.output }
        : { status: "failed", error: row.result.error };
    case "failed":
      return { status: "failed", error: { message: "Worker could not save a result." } };
  }
}

export function postgresReports(db) {
  let context;

  function registered(task, key) {
    if (!key) throw new Error("Keep the original key for recovery.");
    const entry = context?.getTask(task);
    if (!entry) throw new Error("Register the task with jobs() first.");
    return entry;
  }

  async function trigger(task, input, { idempotencyKey }) {
    const job = report(task, input, idempotencyKey);
    describe(await submit(db, job));
    return { handleId: job.id };
  }

  const runtime = defineJobsRuntime({
    kind: "postgres-reports",
    create(ctx) {
      context = ctx;
      return {
        capabilities: {
          idempotencyKey: true,
          delay: false,
          schedule: false,
          debounce: false,
          tags: false,
          cancel: false,
          batchTrigger: false,
          queue: false,
          retry: false,
          ttl: false,
          concurrencyKey: false,
        },
        trigger,
        async status(task, handleId) {
          if (!/^[a-f0-9][a-f0-9-]{35,63}$/.test(handleId)) {
            throw new JobsRuntimeError("Report not found.", 404);
          }
          return describe(await status(db, { owner: task.key, id: handleId }));
        },
      };
    },
  });

  async function check(task, input, key) {
    const job = report(registered(task, key), input, key);
    return describe(await confirm(db, job));
  }

  function work() {
    if (!context) throw new Error("Register tasks with jobs() before claiming work.");
    // One Farm.js attempt. After a crash the queue may reclaim the same run.
    return workOne(db, (input, { owner, id }) =>
      context.execute({ task: owner, input, run: { id, attempt: 1 } }),
    );
  }

  return {
    runtime,
    // The CLI runs outside the web app. Use the same task registry and queue.
    save(task, input, key) {
      return trigger(registered(task, key), input, { idempotencyKey: key });
    },
    check,
    work,
    async workSaved(task, input, key) {
      const current = await check(task, input, key);
      if (current.status !== "queued") throw new Error(`Report already ${current.status}.`);
      // workOne takes the next job. Only use this guard with exclusive access.
      const { rows } = await db.query("SELECT 1 FROM primitive_reports.jobs LIMIT 2");
      if (rows.length !== 1) throw new Error("Expected one report in a private queue.");
      return work();
    },
  };
}
