// Compare worker counts for your own trace through the local server, without starting a model.
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { parseTrace } from "@primitivesystemsdev/first-worker/worker-pilot/replay.mjs";
import { join } from "node:path";
import { addAbortSignal } from "node:stream";
import { readPlan } from "./schemas.mjs";

const MAX_BYTES = 256 * 1024;
const MAX_JOBS = 128;
const USAGE = "Usage: node compare-trace.mjs <deadline-ms 1-86400000> <max-workers 1-64> < trace.csv";

// Only diagnostics we construct here may reach the terminal.
class UserError extends Error {}

function readInteger(text, max) {
  const number = /^[1-9]\d*$/.test(text) ? Number(text) : NaN;
  if (!(number <= max)) throw new UserError(USAGE);
  return number;
}

async function readRows(input) {
  if (input.isTTY) throw new UserError(USAGE);
  const chunks = [];
  let size = 0;
  for await (const chunk of addAbortSignal(AbortSignal.timeout(10_000), input)) {
    size += chunk.byteLength;
    if (size > MAX_BYTES) throw new UserError("Trace exceeds 256 KiB.");
    chunks.push(chunk);
  }
  if (!size) throw new UserError("Trace is empty.");
  let text;
  try {
    // Preserve a leading BOM so the strict CSV parser rejects it.
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(Buffer.concat(chunks));
  } catch {
    throw new UserError("Expected a UTF-8 trace.");
  }
  // The shared parser allows much longer traces. Refuse before it can report its own row limit.
  const lines = text.endsWith("\n") ? text.slice(0, -1) : text;
  if (lines.split("\n", MAX_JOBS + 1).length > MAX_JOBS) {
    throw new UserError(`Trace has more than ${MAX_JOBS} jobs. Capture a shorter window.`);
  }
  try {
    return parseTrace(text);
  } catch (error) {
    const line = /^line (\d+):/.exec(error.message)?.[1];
    const where = line ? ` on line ${line}` : "";
    throw new UserError(`Invalid timing${where}. Use arrivalMs,runMs in arrival order, with no header.`);
  }
}

async function compare(rows, deadlineMs, maxWorkers) {
  const client = new Client({ name: "trace-comparison", version: "1.0.0" }, { logger: {} });
  const controller = new AbortController();
  client.onerror = () => controller.abort();
  const options = { timeout: 5_000, signal: controller.signal };
  try {
    // With no env option, the SDK passes only its short default list, such as PATH and HOME.
    await client.connect(new StdioClientTransport({
      command: process.execPath,
      args: [join(import.meta.dirname, "dist/server.mjs")],
      stderr: "ignore",
      maxBufferSize: 256 * 1024,
    }), options);
    const jobs = rows.map(([arrivalMs, runMs]) => ({ arrivalMs, runMs }));
    const result = await client.callTool({
      name: "compare_worker_counts",
      arguments: { source: "timings", deadlineMs, maxWorkers, jobs },
    }, options);
    const plan = result.isError ? null : readPlan(result.structuredContent);
    const matches = plan?.source === "timings" && plan.count === rows.length &&
      plan.deadlineMs === deadlineMs && plan.maxWorkers === maxWorkers;
    return matches ? plan : null;
  } finally {
    await client.close();
  }
}

function summarize({ count, deadlineMs, maxWorkers, lateEvenWithoutWaiting, firstOnTimeSlots, comparisons }) {
  let answer = `Smallest worker count that meets ${deadlineMs} ms is ${firstOnTimeSlots}.`;
  if (lateEvenWithoutWaiting) {
    answer = `No worker count meets ${deadlineMs} ms. Run time alone is too long for ${lateEvenWithoutWaiting} of ${count}. Shorten that work or raise the deadline.`;
  } else if (!firstOnTimeSlots) {
    answer = `Meeting ${deadlineMs} ms takes more than ${maxWorkers}. Each job fits by itself, so add workers, shorten jobs or raise the deadline.`;
  }
  const selected = firstOnTimeSlots ?? maxWorkers;
  // Show the selected count, then one fewer to show what the last worker buys.
  const outcomes = comparisons.slice(Math.max(0, selected - 2), selected).reverse().map((c) =>
    `With ${c.slots}, ${c.late} of ${count} late. Longest wait ${c.maxWaitMs} ms, longest total ${c.maxTotalMs} ms.`);
  return [answer, ...outcomes, "Estimate only. Excludes startup, retries and contention."].join("\n");
}

// A closed pipe must not turn a summary or error into a Node stack trace.
for (const output of [process.stdout, process.stderr]) {
  output.on("error", () => { process.exitCode = 1; });
}

try {
  const args = process.argv.slice(2);
  if (args.length !== 2) throw new UserError(USAGE);
  const deadlineMs = readInteger(args[0], 86_400_000);
  const maxWorkers = readInteger(args[1], 64);
  const rows = await readRows(process.stdin);
  // Drop SDK and server errors because they could quote the rows.
  const plan = await compare(rows, deadlineMs, maxWorkers).catch(() => null);
  if (!plan) throw new UserError("No valid result from the local planner. Run npm run build and try again.");
  console.log(summarize(plan));
} catch (error) {
  console.error(error instanceof UserError ? error.message : "Could not read a complete trace from stdin within 10 seconds.");
  process.exitCode = 1;
}
