// Can one worker finish a burst on time? Copy beside report.mts and cases.json.
// Only run trusted, reviewed, standalone code on synthetic data.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { lstatSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { isDeepStrictEqual, promisify } from "node:util";

const execute = promisify(execFile);
const stepMs = 30_000;
const trialMs = 330_000; // Above the CLI's own limits, 120 s to calculate and 30 s for each other step.
const signals = ["SIGINT", "SIGTERM", "SIGHUP"];

const [flag, cli, deadline, ...extra] = process.argv.slice(2);
if (flag !== "--reviewed" || !isAbsolute(cli ?? "") || extra.length > 0 ||
    !/^[1-9]\d{0,7}$/.test(deadline ?? "") || Number(deadline) > 86_400_000) {
  console.error("Usage: node check-burst.mjs --reviewed /absolute/path/to/primitive-first-worker DEADLINE_MS\n" +
    "Use a whole deadline from 1 to 86400000 ms.");
  process.exitCode = 2;
} else {
  await checkBurst();
}

async function checkBurst() {
  let folder, child, aggregate;
  let cancelled = false;
  // SIGTERM lets the CLI stop its own worker. SIGKILL could leave that worker running.
  const cancel = () => {
    cancelled = true;
    child?.kill("SIGTERM");
  };
  async function run(args, input, timeout = stepMs) {
    assert(!cancelled);
    const task = execute(process.execPath, args, {
      cwd: folder, env: {}, encoding: "utf8", timeout, killSignal: "SIGTERM", maxBuffer: 64 * 1024,
    });
    child = task.child;
    child.stdin.on("error", () => {}); // Early exit is reported by the process.
    child.stdin.end(input);
    const { stdout } = await task;
    assert(!cancelled);
    return stdout;
  }
  function read(name, limit) {
    const path = join(import.meta.dirname, name);
    const info = lstatSync(path);
    assert(info.isFile() && info.size <= limit);
    const bytes = readFileSync(path);
    assert(bytes.length <= limit);
    return bytes;
  }
  const save = (name, data) => writeFileSync(join(folder, name), data, { mode: 0o600 });

  // Print only these fixed messages. Caught errors can quote paths, data or child output.
  let problem = "Use Node 24.24+ on 24.x or 26.15.1+ on 26.x.";
  for (const signal of signals) process.on(signal, cancel);
  try {
    const [major, minor, patch] = process.versions.node.split(".").map(Number);
    assert((major === 24 && minor >= 24) || (major === 26 && (minor > 15 || minor === 15 && patch >= 1)));
    problem = "Use the installed CLI from @primitivesystemsdev/first-worker@0.96.0.";
    const bin = realpathSync(cli);
    const root = dirname(dirname(bin));
    const { name, version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    assert(name === "@primitivesystemsdev/first-worker" && version === "0.96.0");
    assert(bin === join(root, "examples", "first-worker.mjs"));

    problem = "Keep cases.json a regular file within 64 KiB beside this script.";
    const bytes = read("cases.json", 64 * 1024);
    problem = "Keep report.mts a regular file within 256 KiB beside this script.";
    const report = read("report.mts", 256 * 1024);
    problem = "Could not create a private temporary app.";
    folder = mkdtempSync(join(realpathSync(tmpdir()), "first-worker-burst-"));
    save("package.json", '{"type":"module"}');
    save("report.mts", report);

    // Check the original bytes before JSON.parse can hide a duplicate key or round a number.
    problem = "Check cases.json for invalid JSON, repeated fields or unsafe numbers.";
    await run(["--permission", `--allow-fs-read=${root}`, `--allow-fs-read=${folder}`,
      `--allow-fs-write=${folder}`, bin, "--check-input"], bytes);
    problem = "cases.json must be an array of 2-12 cases with only input and expected.";
    const cases = JSON.parse(bytes);
    assert(Array.isArray(cases) && cases.length >= 2 && cases.length <= 12);
    for (const item of cases) {
      assert(isDeepStrictEqual(Object.keys(item ?? {}).sort(), ["expected", "input"]));
    }

    const lines = [];
    for (const [index, { input, expected }] of cases.entries()) {
      problem = `Case ${index + 1} failed or did not match.`;
      save("expected.json", JSON.stringify(expected));
      const line = await run([bin, "--try-function", "./report.mts#buildReport", "--run-trusted",
        "--timing", "--timeout-ms", "120000", "--expect-file", "expected.json"], JSON.stringify(input), trialMs);
      const trial = JSON.parse(line);
      assert(line === JSON.stringify(trial) + "\n");
      const { calculationMs, resultBytes, ...proof } = trial;
      assert(Number.isFinite(calculationMs) && calculationMs >= 0);
      assert(Number.isSafeInteger(resultBytes) && resultBytes > 0);
      assert(isDeepStrictEqual(proof, {
        mode: "temporary", id: "try-1", before: "pending", after: "succeeded",
        resultMatches: true, queue: { pending: 0, completed: 1 },
      }));
      lines.push(line);
    }

    // The CLI models the burst from its own trial records, all arriving at once.
    problem = "Every case matched, but the CLI did not return a valid burst summary.";
    aggregate = await run([bin, "--size", deadline, "2", "--trial-arrivals", cases.map(() => "0").join(",")],
      lines.join(""));
    // Only print the two modeled queues and timing counts. Never relay free-form child text.
    const summary = JSON.parse(aggregate);
    assert(summary.count === cases.length && summary.deadlineMs === Number(deadline) && summary.maxSlots === 2);
    const comparisons = summary.comparisons.map((row, i) => {
      const { slots, late, p95WaitMs, p95TotalMs, maxWaitMs, maxTotalMs, lastFinishMs } = row;
      assert(slots === i + 1 && late <= cases.length);
      const fields = { slots, late, p95WaitMs, p95TotalMs, maxWaitMs, maxTotalMs, lastFinishMs };
      assert(Object.values(fields).every(n => Number.isSafeInteger(n) && n >= 0));
      return fields;
    });
    assert(comparisons.length === 2);
    const { lateEvenWithoutWaiting, firstOnTimeSlots } = summary;
    assert(Number.isSafeInteger(lateEvenWithoutWaiting) && lateEvenWithoutWaiting >= 0 && lateEvenWithoutWaiting <= cases.length);
    assert(firstOnTimeSlots === (comparisons.find(row => row.late === 0)?.slots ?? null));
    const safe = {
      basis: "modeled arrivals, calculation time only", count: cases.length, deadlineMs: Number(deadline),
      maxSlots: 2, lateEvenWithoutWaiting, firstOnTimeSlots, comparisons,
    };
    assert(isDeepStrictEqual(summary, safe));
    aggregate = JSON.stringify(safe) + "\n";
  } catch {
    console.error(cancelled ? "Cancelled." : problem);
    process.exitCode = 1;
  } finally {
    for (const signal of signals) process.off(signal, cancel);
    if (folder) {
      try {
        rmSync(folder, { recursive: true, force: true });
      } catch {
        console.error("Could not remove the temporary first-worker-burst- directory.");
        process.exitCode = 1;
      }
    }
  }
  if (!process.exitCode) process.stdout.write(aggregate);
}
