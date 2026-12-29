// Run two trusted local trials together and compare their wall time with the
// two-slot model. Use only pure, repeatable code and synthetic input.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const MAX_INPUT_BYTES = 256 * 1024;
// The record limit in size.mjs plus the final LF.
const MAX_OUTPUT_BYTES = MAX_INPUT_BYTES + 257;
// A missed deadline is useful data. Give the calculation time to return it.
const PICKUP_TIMEOUT_MS = 120_000;
const SIGNALS = ["SIGINT", "SIGTERM", "SIGHUP"];
const CLI = fileURLToPath(new URL("../examples/first-worker.mjs", import.meta.url));

function validOperands(args) {
  const [spec, optIn, deadline] = args;
  return args.length === 3 && optIn === "--run-trusted" && /^\.\/[^#]+#[^#]+$/.test(spec) &&
    /^[1-9][0-9]*$/.test(deadline) && Number(deadline) <= PICKUP_TIMEOUT_MS;
}

async function readInput(checkJobInput) {
  if (process.stdin.isTTY) throw new Error("No input");
  const chunks = [];
  let bytes = 0;
  const timer = setTimeout(() => process.stdin.destroy(new Error("Input timeout")), 30_000);
  try {
    for await (const chunk of process.stdin) {
      bytes += chunk.length;
      if (bytes > MAX_INPUT_BYTES) throw new Error("Input too large");
      chunks.push(chunk);
    }
  } finally {
    clearTimeout(timer);
  }
  const input = Buffer.concat(chunks);
  if (!checkJobInput(input).ok) throw new Error("Invalid sample");
  return input;
}

function runTrial(spec, input) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [
      CLI, "--try-function", spec, "--run-trusted", "--timing", "--timeout-ms", String(PICKUP_TIMEOUT_MS),
    ], { env: {}, shell: false, stdio: ["pipe", "pipe", "ignore"] });
    const chunks = [];
    let bytes = 0;
    let readable = true;
    // No signals or messages are sent, so this means the child never started.
    child.on("error", reject);
    child.stdin.on("error", () => {}); // Early exit is reported by close.
    child.stdout.on("error", () => { readable = false; });
    // Drain past the limit without keeping bytes, so the trial can still exit.
    child.stdout.on("data", (chunk) => {
      bytes += chunk.length;
      if (bytes <= MAX_OUTPUT_BYTES) chunks.push(chunk);
    });
    child.on("close", (code) => resolve({
      closedAt: performance.now(),
      ok: code === 0 && readable && bytes <= MAX_OUTPUT_BYTES,
      record: Buffer.concat(chunks),
    }));
    child.stdin.end(input);
  });
}

async function runPair(spec, input) {
  let cancelled = false;
  // Stay alive until both trials finish their own cleanup. Do not forward the
  // signal, because a second one could interrupt a trial removing its folder.
  const cancel = () => { cancelled = true; };
  for (const signal of SIGNALS) process.on(signal, cancel);
  try {
    const startedAt = performance.now();
    const settled = await Promise.allSettled([
      runTrial(spec, input),
      runTrial(spec, input),
    ]);
    const trials = settled.map(({ value }) => value);
    if (cancelled || !trials.every((trial) => trial?.ok)) throw new Error("Trial failed");
    return {
      records: trials.map(({ record }) => record),
      elapsedMs: Math.ceil(Math.max(...trials.map(({ closedAt }) => closedAt - startedAt))),
    };
  } finally {
    for (const signal of SIGNALS) process.off(signal, cancel);
  }
}

let problem = "Could not load the worker helpers. Check the examples checkout.";
try {
  const { workerRuntimeError, checkJobInput } = await import("../examples/check-job-input.mjs");
  const runtimeError = workerRuntimeError();
  if (runtimeError) {
    problem = runtimeError;
    throw new Error("Unsupported Node");
  }

  const args = process.argv.slice(2);
  problem = "Usage: node measure-pair.mjs './path/to/file.ts#export' --run-trusted DEADLINE_MS < sample.json " +
    "(1 to 120000 ms, trusted pure code only)";
  if (!validOperands(args)) throw new Error("Invalid operands");
  const [spec, , deadline] = args;

  // Each trial has an empty environment. Check the launch directory here.
  const { npm_lifecycle_event, INIT_CWD } = process.env;
  if (npm_lifecycle_event === "npx" && INIT_CWD && INIT_CWD !== process.cwd()) {
    problem = "npm changed directories. Run node directly from the intended app.";
    throw new Error("Changed directory");
  }

  problem = "Could not load the sizing helper.";
  const { runSizing } = await import("./size.mjs");

  problem = "Pipe one synthetic JSON value up to 256 KiB.";
  const input = await readInput(checkJobInput);

  problem = "A trial failed, timed out or was cancelled. Check for leftover .first-worker-try-* folders before continuing.";
  const { records, elapsedMs } = await runPair(spec, input);

  problem = "Could not validate the trial records.";
  const sizing = await runSizing([deadline, "2", "--trial-arrivals", "0,0"], records);
  // Exact JSON text, so a different key order is also a mismatch.
  const [first, second] = records.map((record) => JSON.stringify(JSON.parse(record.toString()).result));

  if (first !== second) {
    problem = "The two trials returned different results.";
    throw new Error("Mismatch");
  }

  const deadlineMs = Number(deadline);
  console.log(JSON.stringify({
    deadlineMs,
    elapsedMs, // From just before the first launch to the later process close.
    resultsAgree: true,
    bothMetDeadline: elapsedMs <= deadlineMs,
    modeledTwoSlotMisses: sizing.comparisons[1].late, // Calculation time only.
  }));
} catch {
  // Drop the original error. It may contain paths, input or a result.
  console.error(problem);
  process.exitCode = 1;
}
