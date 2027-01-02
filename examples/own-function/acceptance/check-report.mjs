// Copy beside report.mts and either sample.json with expected.json, or cases.json. See README.md.
// Only run trusted, reviewed development code on synthetic data.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, rmSync, lstatSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { test } from "node:test";
import { isDeepStrictEqual } from "node:util";

const file = "report.mts";
const exportName = "buildReport";
const limitMs = 15_000; // Per process, including startup.

if (import.meta.main) {
  const [flag, cli, ...rest] = process.argv.slice(2);
  // Accept only this literal name, never a path.
  const useCases = isDeepStrictEqual(rest, ["--cases", "cases.json"]);
  if (flag !== "--reviewed" || !isAbsolute(cli ?? "") || (rest.length > 0 && !useCases)) {
    console.error("Usage: node check-report.mjs --reviewed /absolute/path/to/primitive-first-worker [--cases cases.json]");
    process.exitCode = 2;
  } else {
    const title = useCases
      ? "every saved case survives a lost reply and returns its expected answer"
      : "one saved request survives a lost reply and returns the expected report";
    test(title, t => {
      checkReport(t, cli, useCases);
    });
  }
}

// JSON.parse errors and assertion diffs can quote private data. Report fixed messages instead.
function parse(text, message) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(message);
  }
}
function same(actual, expected, message) {
  assert.ok(isDeepStrictEqual(actual, expected), message);
}

function readCases(validate) {
  const path = join(import.meta.dirname, "cases.json");
  const info = lstatSync(path);
  assert.ok(info.isFile() && info.size <= 64 * 1024, "Keep cases.json a regular file within 64 KiB.");
  const bytes = readFileSync(path);
  validate(bytes, "cases.json");
  const cases = JSON.parse(bytes);
  assert.ok(Array.isArray(cases) && cases.length >= 1 && cases.length <= 12,
    "cases.json must be an array of 1-12 cases.");
  for (const [index, item] of cases.entries()) {
    same(Object.keys(item ?? {}).sort(), ["expected", "input"],
      `Case ${index + 1} must contain only input and expected.`);
  }
  return cases.map(({ input, expected }) => ({ input: JSON.stringify(input), expected }));
}

function checkReport(t, cli, useCases) {
  const bin = realpathSync(cli);
  const root = dirname(dirname(bin));
  const { name, version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  assert.equal(name, "@primitivesystemsdev/first-worker");
  assert.ok(version === "0.96.0" || version === "0.54.0", "Use the version in the setup instructions.");
  assert.equal(bin, join(root, "examples", "first-worker.mjs"));

  const folder = mkdtempSync(join(realpathSync(tmpdir()), "first-worker-test-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));

  function run(readable, writable, args, stdin) {
    const reply = spawnSync(process.execPath, [
      "--permission", ...readable.map(path => "--allow-fs-read=" + path),
      "--allow-fs-write=" + writable, ...args,
    ], {
      cwd: folder, env: {}, input: stdin, encoding: "utf8",
      timeout: limitMs, killSignal: "SIGKILL", maxBuffer: 1024 * 1024,
    });
    assert.ok(!reply.error, `A child process failed (${reply.error?.code}).`);
    return reply;
  }
  function succeed(step, reply) {
    assert.equal(reply.status, 0, `${step} failed (exit ${reply.status ?? reply.signal}).`);
    return reply.stdout;
  }
  const worker = (args, stdin) =>
    run([folder], join(folder, "first-job"), ["first-job/worker.mjs", ...args], stdin);
  function answer(args, stdin) {
    const step = args.join(" ");
    return parse(succeed(step, worker(args, stdin)), `${step} printed extra or invalid output.`);
  }
  const checkPending = ({ id, input }) => same(answer(["confirm", id], input), { id, status: "pending" },
    `${id} is not pending with its original input.`);
  const checkCounts = (pending, completed) => same(answer(["summary"]), { pending, completed },
    `Expected ${pending} pending and ${completed} completed.`);

  // Check the original bytes before JSON.parse can hide a duplicate key or round a number.
  function validate(bytes, name) {
    const reply = run([root, folder], folder, [bin, "--check-input"], bytes);
    assert.ok(reply.status === 0, 'Check ' + name + ' for invalid JSON, repeated fields or unsafe numbers.');
    return bytes;
  }
  function load(name) {
    return validate(readFileSync(join(import.meta.dirname, name)), name);
  }
  const cases = useCases ? readCases(validate) : [{
    input: load("sample.json"),
    expected: JSON.parse(load("expected.json")),
  }];
  const jobs = cases.map((item, index) => ({ ...item, id: `check-${index + 1}` }));

  writeFileSync(join(folder, "package.json"), '{"type":"module"}');
  writeFileSync(join(folder, file), readFileSync(join(import.meta.dirname, file)));
  succeed("init", run([folder, root], folder, [bin, "--init", "--from", `./${file}#${exportName}`]));
  for (const { id, input } of jobs) {
    succeed(`request ${id}`, worker(["request", id], input)); // Discard the receipt.
  }

  // Every command below reopens the queue in a new process.
  for (const job of jobs) {
    const { id, input } = job;
    checkPending(job);
    // A different request under this ID must leave the first one intact.
    const otherInput = input.toString().trim() === "{}" ? '{"changed":true}' : "{}";
    same(answer(["confirm", id], otherInput), { id, status: "conflict" }, `${id} did not report a conflict.`);
    const refused = worker(["request", id], otherInput);
    assert.ok(refused.status === 1 && refused.stdout === "" &&
      refused.stderr.includes("This ID already belongs to another request."),
      `${id} did not refuse a different input.`);
  }
  checkCounts(jobs.length, 0);

  // Finish the newest job first. Older jobs must stay pending with the same input.
  for (let index = jobs.length - 1; index >= 0; index--) {
    const job = jobs[index];
    const { id, input, expected } = job;
    job.receipt = answer(["work-checked", id], input);
    assert.ok(job.receipt.id === id && job.receipt.status === "succeeded", `${id} did not succeed.`);
    same(answer(["result-checked", id], input), expected, useCases
      ? `Saved answer for ${id} differs from cases.json.`
      : "Saved answer differs from expected.json.");
    jobs.slice(0, index).forEach(checkPending);
    checkCounts(index, jobs.length - index);
  }
  for (const { id, input, receipt } of jobs) {
    same(answer(["confirm", id], input), receipt, `The saved receipt for ${id} changed.`);
  }
}
