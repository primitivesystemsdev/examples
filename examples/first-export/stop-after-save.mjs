// Node 24.24+ on 24.x or 26.15.1+ on 26.x. Will an export finish if the app
// stops after accepting it? A small app hands one export to a worker thread,
// saves another with worker.mjs, then exits. New processes look for both.
// Synthetic data in a new temporary directory, removed at the end. This tests a
// process exit. It does not test power loss or a lost disk.
import assert from "node:assert/strict";
import { fork, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { buildExport } from "./worker.mjs";

const self = fileURLToPath(import.meta.url);
const workerCli = fileURLToPath(new URL("./worker.mjs", import.meta.url));
const prefix = "first-export-stop-";
const roleKey = "FIRST_EXPORT_STOP_ROLE";
const threadTask = "first-export-stop";
const plannedExit = 42;
const failedExit = 70;
const commandLimitMs = 30_000;
const appLimitMs = 60_000; // Only a safety limit. Messages decide the order.
const month = "2026-11";
const threadJob = { id: "thread-only", month };
const savedJob = { id: "saved-first", month };

function runWorker(dir, ...args) {
  const { error, status, stdout, stderr } = spawnSync(process.execPath, [workerCli, ...args], {
    cwd: dir,
    env: {},
    maxBuffer: 16 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
    timeout: commandLimitMs,
  });
  if (error) throw error;
  return { code: status, stdout, stderr: stderr.toString() };
}

function readReply(dir, ...args) {
  const { code, stdout, stderr } = runWorker(dir, ...args);
  assert.equal(code, 0, stderr);
  return JSON.parse(stdout.toString());
}

// Acknowledge the task and keep it in memory. The open port keeps this thread
// alive. It never starts the calculation, so there is no race with the exit.
function holdTask() {
  parentPort.once("message", (job) => {
    parentPort.on("message", () => parentPort.postMessage(job));
    parentPort.postMessage({ ...job, status: "acknowledged" });
  });
}

// Runs in the child process. It accepts both exports and exits when told to.
async function runApp() {
  const dir = process.cwd();
  assert.ok(basename(dir).startsWith(prefix), "The app must run in the demo's temporary directory.");
  setTimeout(() => process.exit(failedExit), appLimitMs);
  process.once("disconnect", () => process.exit(failedExit));
  const thread = new Worker(new URL(import.meta.url), { workerData: threadTask });
  thread.postMessage(threadJob);
  const [held] = await once(thread, "message");
  const saved = readReply(dir, "request", savedJob.id, savedJob.month);
  // Make sure the thread still has the job after the SQLite request commits.
  thread.postMessage("which job?");
  const [waiting] = await once(thread, "message");
  assert.deepEqual(waiting, threadJob);
  process.once("message", () => process.exit(thread.threadId > 0 ? plannedExit : failedExit));
  process.send({ held, saved });
}

async function acceptThenStop(dir) {
  const app = fork(self, [], {
    cwd: dir,
    env: { [roleKey]: "app" },
    execArgv: [],
    stdio: ["ignore", "ignore", "inherit", "ipc"],
  });
  const ended = once(app, "exit");
  const endedEarly = ended.then(([code]) => {
    throw Error(`The app exited with code ${code} before accepting both exports.`);
  });
  const [accepted] = await Promise.race([once(app, "message"), endedEarly]);
  app.send("stop");
  const [code, signal] = await ended;
  return { accepted, code, signal };
}

async function checkAfterExit(dir) {
  const pending = { ...savedJob, status: "pending" };
  const { accepted, code, signal } = await acceptThenStop(dir);
  assert.deepEqual(accepted, { held: { ...threadJob, status: "acknowledged" }, saved: pending });
  assert.deepEqual({ code, signal }, { code: plannedExit, signal: null });

  // The app has ended. Each command below is a new process on the same database.
  const missing = runWorker(dir, "status", threadJob.id);
  assert.equal(missing.code, 1);
  assert.match(missing.stderr, /No export has the ID thread-only/);
  assert.deepEqual(readReply(dir, "status", savedJob.id), pending);

  const receipt = readReply(dir, "work-checked", savedJob.id, savedJob.month);
  const output = runWorker(dir, "csv", savedJob.id);
  assert.equal(output.code, 0, output.stderr);
  const { csv, rows } = buildExport(month);
  assert.ok(output.stdout.equals(Buffer.from(csv)), "The saved CSV differs from buildExport.");
  const sha256 = createHash("sha256").update(output.stdout).digest("hex");
  assert.deepEqual(receipt, { ...savedJob, status: "succeeded", rows, bytes: output.stdout.length, sha256 });
  assert.deepEqual(readReply(dir, "summary"), { pending: 0, completed: 1 });
  return receipt;
}

async function main() {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  const cleanup = () => rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  for (const name of ["SIGINT", "SIGTERM"]) process.once(name, () => { cleanup(); process.exit(1); });
  let receipt;
  try {
    receipt = await checkAfterExit(dir);
  } finally {
    cleanup();
  }
  assert.equal(existsSync(dir), false, "The temporary directory was not removed.");
  console.log(`The app accepted two exports and exited with code ${plannedExit} before either CSV was built.
${threadJob.id}: a worker thread had acknowledged it. There was no saved request to pick up.
${savedJob.id}: SQLite still listed it as pending. A new worker process finished all ${receipt.rows} rows.
The ${receipt.bytes} bytes read back match a fresh calculation exactly.
A worker thread by itself is enough when losing the task is fine or the caller can ask again.
If you promise to finish an export, save the request first and start a worker after each restart.`);
}

if (!isMainThread) {
  if (workerData === threadTask) holdTask();
} else if (import.meta.main) {
  if (process.argv.length > 2) {
    console.error("This example takes no arguments. Run node stop-after-save.mjs by itself.");
    process.exitCode = 2;
  } else {
    try {
      await (process.env[roleKey] === "app" && process.send ? runApp() : main());
    } catch (error) {
      console.error(`Failed: ${error.message}`);
      process.exit(1);
    }
  }
}
