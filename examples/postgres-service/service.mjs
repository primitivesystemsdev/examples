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
  const args = process.argv.slice(2);
  const closedMonth = args[0] === "--closed-month";
  if (args.length > 1 || (args.length === 1 && !closedMonth)) {
    console.error("Usage: node service.mjs [--closed-month]");
    process.exitCode = 2;
    return;
  }

  // Stop polling, but let the active pass keep renewing and finish its save.
  // The queue supplies a separate signal for lease loss.
  const controller = new AbortController();
  const stop = () => controller.abort();
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
  try {
    const queue = await import("./queue.mjs");
    const report = await import("./report.mts");
    const work = closedMonth ? queue.workLongReport : queue.workOne;
    const build = closedMonth ? report.buildClosedMonth : report.buildReport;
    // A broken import must not spend a job's limited attempts.
    if (typeof work !== "function" || typeof build !== "function") throw new TypeError();
    if (controller.signal.aborted) return;
    const { pool } = await import("./pool.mjs");
    try {
      pool.on("error", () => console.error("Report worker lost an idle connection."));
      if (typeof pool.query !== "function" || typeof pool.end !== "function") throw new TypeError();
      if (controller.signal.aborted) return;
      console.log(closedMonth ? "Closed-month report worker polling." : "Report worker polling.");
      const calculate = (input, key) => build(pool, input, key);
      await poll({ signal: controller.signal, next: () => work(pool, calculate) });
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
