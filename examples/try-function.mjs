// A sibling of first-job/ resolves the same app imports without opening its queue.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { hash } from "node:crypto";
import {
  closeSync, constants, copyFileSync, fstatSync, lstatSync, mkdtempSync, openSync, readSync, rmSync, writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual, promisify } from "node:util";
import { trialIssue } from "./bring-a-job/sample.mjs";
import { fitsStagedInput } from "./bring-a-job/stage.mjs";
import { checkSampleInput } from "./check-job-input.mjs";
import { describeJob, moduleHint, workspaceHint } from "./function-worker.mjs";

const execute = promisify(execFile);
const limit = 262144;
const signals = ["SIGINT", "SIGTERM", "SIGHUP"];

// Check the same bounded snapshot we'll compare, before any app code runs.
function readExpected(file) {
  assert(typeof file === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,118}\.json$/.test(file));
  assert(lstatSync(file).isFile());
  const { O_RDONLY, O_NOFOLLOW, O_NONBLOCK } = constants;
  const fd = openSync(file, O_RDONLY | O_NOFOLLOW | O_NONBLOCK);
  try {
    const stat = fstatSync(fd);
    assert(stat.isFile() && stat.size <= limit);
    const buffer = Buffer.alloc(stat.size + 1);
    assert(readSync(fd, buffer) === stat.size);
    const bytes = buffer.subarray(0, stat.size);
    assert(checkSampleInput(bytes).ok);
    return JSON.parse(bytes.toString("utf8"));
  } finally {
    closeSync(fd);
  }
}

async function sample() {
  assert(!process.stdin.isTTY);
  const chunks = [];
  let bytes = 0;
  const timer = setTimeout(() => process.stdin.destroy(new Error("Input timeout")), 30_000);
  try {
    for await (const chunk of process.stdin) {
      bytes += chunk.length;
      if (bytes > limit) return null;
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  } finally {
    clearTimeout(timer);
  }
}

// Match only the worker's fixed endings. Node can prepend a warning containing
// a private path. Never echo child output or suggest retrying saved try-1.
function pickupHint({ code, stdout, stderr }, spec) {
  if (code !== 1 || stdout !== "" || typeof stderr !== "string") return;
  const end = "\nRequest try-1 did not finish. Check the saved status.\nnode worker.mjs status try-1\n";
  const jsHint = /\.[cm]?js#/.test(spec) ? moduleHint(spec) : undefined;
  if (stderr.endsWith("The selected export must be a function." + end)) {
    return "Check the export name after #. It must select a function." + (jsHint ?? "") +
      " Review any changes before running again.";
  }
  const reason = "Node ignores tsconfig paths and bundler aliases. Check the saved status before retrying.";
  const workspace = stderr.endsWith(reason + workspaceHint + end);
  if (workspace || stderr.endsWith(reason + moduleHint(spec) + end)) {
    const hint = workspace ? workspaceHint : jsHint ??
      ' Under "type": "commonjs", use .mts for ESM TypeScript helpers and the entry.';
    return "Node could not load the entry or an import. Check top-level code and use explicit file extensions. " +
      "Node ignores tsconfig aliases." + hint + " Review any changes before running again.";
  }
}

// A disposable trial can accept JSON the hosted trial cannot. Keep local success
// and the timing record unchanged. Staging supports only TypeScript entries.
function warnAboutHostedInput(spec, input) {
  if (/\.m?ts#/.test(spec) && !fitsStagedInput(input)) {
    console.error("Local input accepted. To see why the hosted trial would reject this sample, " +
      "use --check-stage-input < sample.json.");
  }
}

// Staging checks the saved JSON byte count. Replay checks the inline value.
// Use the verified local answer for both without running the calculation again.
function hostedResultHint(result, bytes) {
  if (bytes > 65536) return `The JSON result is ${bytes} bytes. Return a summary within 64 KiB.`;
  const issue = trialIssue(result);
  if (issue === "null-result") return "The result is null. Return an explicit value such as { found: false }.";
  if (issue === "artifact-reference") {
    return "The SDK treats a top-level artifactId as a file reference. For an ordinary label, use sourceId.";
  }
}

export async function tryFunction(spec, trusted, timeoutMs, timing = false, expectedFile) {
  let dir, child, output, input, hostedHint;
  let cancelled = false;
  const cancel = () => {
    cancelled = true;
    process.stdin.destroy();
    child?.kill("SIGKILL");
  };
  // Only the direct child can run the report. Never pass a second timeout
  // to work-checked, which would start another process to supervise the job.
  async function run(args, timeout = 30_000) {
    assert(!cancelled);
    const task = execute(process.execPath, args, {
      cwd: dir, env: {}, timeout, killSignal: "SIGKILL", maxBuffer: limit + 1,
    });
    child = task.child;
    child.stdin.on("error", () => {}); // Early exit is reported by the process.
    child.stdin.end(input);
    const { stdout, stderr } = await task;
    child = undefined;
    assert(!cancelled && !stderr);
    return JSON.parse(stdout);
  }

  let problem = "Use --run-trusted and a regular .json file up to 256 KiB with one safe JSON value for --expect-file. " +
    "Avoid symbolic links.";
  for (const signal of signals) process.on(signal, cancel);
  try {
    const matching = expectedFile !== undefined;
    if (matching) assert(trusted);
    const expected = matching ? readExpected(expectedFile) : undefined;
    problem = "Use ./path/to/report.ts#buildReport or a named export in .mts, .mjs, .js or .cjs. " +
      "Choose a regular entry up to 256 KiB. Avoid symbolic links.";
    const [file] = spec.split("#");
    assert(file.startsWith("./") && !file.split("/").includes("..") && lstatSync(file).size <= limit);
    const job = describeJob(process.cwd(), spec);
    problem = "Pipe one synthetic JSON value up to 256 KiB. Use --check-input to diagnose it.";
    input = await sample();
    assert(!cancelled);
    const checked = checkSampleInput(input);
    if (!checked.ok) {
      // Only the validator's fixed messages and numeric locations are safe to print.
      const { message, line, column } = checked.error;
      console.error(line === undefined ? message : `Line ${line}, column ${column}. ${message}`);
      process.exitCode = 1;
      return;
    }
    if (!trusted) {
      console.error("Entry digest only. No app code ran. Types, imports and the export were not checked. " +
        "Review the function and its imports before adding --run-trusted. Use only pure code and synthetic input. " +
        "To check a known answer without printing it, put --expect-file expected.json last on a trusted trial.");
      warnAboutHostedInput(spec, input);
      console.log(JSON.stringify({ mode: "review", entrySha256: job.sha256, inputBytes: input.length, timeoutMs }));
      return;
    }

    const action = matching ? "checks" : "prints";
    console.error("Trusted code only. Your function and imports run with your permissions. This trial " +
      action + " the result and discards its queue.");
    problem = "Could not create a private trial in this app. Check the folder and available space.";
    dir = mkdtempSync(join(process.cwd(), ".first-worker-try-"));
    copyFileSync(new URL("./function-worker.mjs", import.meta.url), join(dir, "worker.mjs"));
    copyFileSync(new URL("./check-job-input.mjs", import.meta.url), join(dir, "check-job-input.mjs"));
    if (timing) job.trialTiming = true;
    writeFileSync(join(dir, "job.json"), JSON.stringify(job), { flag: "wx", mode: 0o600 });

    const id = "try-1";
    const worker = action => run(["worker.mjs", action, id]);
    problem = "Could not save and confirm the temporary request. Check the entry and input.";
    await worker("request"); // Recover from a separate process without relying on this reply.
    assert.deepEqual(await worker("confirm"), { id, status: "pending" });
    problem = "The temporary calculation failed. Check the export, imports, input and unexpected output.";
    // Node can load an ESM .js or .ts entry with no package type. Suppress only
    // that advisory so an otherwise valid result passes the stderr check.
    const pickup = await run([
      "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "worker.mjs", "work-checked", id,
    ], timeoutMs);
    problem = "Could not verify the temporary result.";
    const receipt = await worker("confirm");
    const result = await worker("result-checked");
    const json = JSON.stringify(result);
    assert.deepEqual(receipt, {
      id, status: "succeeded", bytes: Buffer.byteLength(json), sha256: hash("sha256", json),
    });
    const queue = await run(["worker.mjs", "summary"]);
    assert.deepEqual(queue, { pending: 0, completed: 1 });
    const answer = matching ? { resultMatches: true, resultBytes: receipt.bytes } : { result };
    output = { mode: "temporary", id, before: "pending", after: receipt.status, ...answer, queue };
    if (timing) {
      const { calculationMs, ...proof } = pickup;
      assert.deepEqual(proof, receipt);
      assert(Number.isFinite(calculationMs) && calculationMs >= 0);
      output.calculationMs = calculationMs;
    }
    if (matching) {
      problem = "The temporary result does not match the expected JSON.";
      assert(isDeepStrictEqual(result, expected));
    }
    if (/\.m?ts#/.test(spec)) hostedHint = hostedResultHint(result, receipt.bytes);
    if (matching && hostedHint) hostedHint = "Check the expected file against the hosted result limits.";
  } catch (error) {
    // Never forward app errors, child output, input bytes or local paths.
    if (cancelled) problem = "Temporary trial cancelled.";
    else if (error.killed) problem = "A temporary trial step timed out. Check the calculation and --timeout-ms.";
    else if (trusted) problem = pickupHint(error, spec) ?? problem;
    console.error(problem);
    process.exitCode = 1;
  } finally {
    for (const signal of signals) process.off(signal, cancel);
    if (dir) {
      try {
        rmSync(dir, { recursive: true });
      } catch {
        console.error("Could not remove the temporary .first-worker-try- directory. Check this app before continuing.");
        process.exitCode = 1;
      }
    }
  }
  if (!process.exitCode) {
    // --size --trial-arrivals requires the original JSON line on stdout.
    warnAboutHostedInput(spec, input);
    if (hostedHint) console.error("Local trial succeeded. The hosted trial cannot use this result. " + hostedHint);
    console.log(JSON.stringify(output));
  }
}
