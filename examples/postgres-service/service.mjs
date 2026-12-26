// Copy beside queue.mjs, report.mts and a dedicated pool.mjs in your app.
import { setTimeout as sleep } from "node:timers/promises";

// One claim per pass. A lost database reply can hide a completed write.
// Let the queue choose the next eligible request, even after an error.
export async function poll({ signal, next, wait = sleep }) {
  let delay = 1_000;
  while (!signal.aborted) {
    let status;
    try {
      ({ status } = await next());
    } catch {
      console.error("Report worker pass failed. Check database access and schema.");
    }
    if (status === "succeeded") {
      delay = 1_000;
      continue;
    }
    if (status && status !== "idle") {
      console.error("Report did not finish. Check its saved status.");
    }
    if (signal.aborted) return;
    try {
      await wait(delay, undefined, { signal });
    } catch (error) {
      if (!signal.aborted || error?.name !== "AbortError") throw error;
    }
    delay = Math.min(30_000, delay * 2);
  }
}

async function main() {
  // Wake idle waits immediately. Let an active calculation finish its save.
  const controller = new AbortController();
  const stop = () => controller.abort();
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
  try {
    const { workOne } = await import("./queue.mjs");
    const { buildReport } = await import("./report.mts");
    // A broken import must not spend a job's limited attempts.
    if (typeof workOne !== "function" || typeof buildReport !== "function") throw new TypeError();
    if (controller.signal.aborted) return;
    const { pool } = await import("./pool.mjs");
    try {
      pool.on("error", () => console.error("Report worker lost an idle connection."));
      if (typeof pool.query !== "function" || typeof pool.end !== "function") throw new TypeError();
      if (controller.signal.aborted) return;
      console.log("Report worker polling.");
      const calculate = (input, key) => buildReport(pool, input, key);
      await poll({ signal: controller.signal, next: () => workOne(pool, calculate) });
    } finally {
      await pool.end();
    }
  } finally {
    process.off("SIGTERM", stop);
    process.off("SIGINT", stop);
  }
}

if (import.meta.main) {
  try {
    await main();
  } catch {
    // Driver, module and pool errors can include private data.
    console.error("Report worker could not start or stop cleanly.");
    process.exitCode = 1;
  }
}
