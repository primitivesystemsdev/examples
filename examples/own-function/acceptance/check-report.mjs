// Copy beside report.mts, sample.json and expected.json. See README.md.
// Only run trusted, reviewed development code on synthetic data.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { test } from "node:test";
import { isDeepStrictEqual } from "node:util";

const file = "report.mts";
const exportName = "buildReport";
const limitMs = 15_000; // Per process, including startup.

if (import.meta.main) {
  const [flag, cli] = process.argv.slice(2);
  if (process.argv.length !== 4 || flag !== "--reviewed" || !isAbsolute(cli ?? "")) {
    console.error("Usage: node check-report.mjs --reviewed /absolute/path/to/primitive-first-worker");
    process.exitCode = 2;
  } else {
    test("one saved request survives a lost reply and returns the expected report", t => {
      checkReport(t, cli);
    });
  }
}

function checkReport(t, cli) {
  const bin = realpathSync(cli);
  const root = dirname(dirname(bin));
  const { name, version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  assert.equal(`${name}@${version}`, "@primitivesystemsdev/first-worker@0.54.0");
  assert.equal(bin, join(root, "examples", "first-worker.mjs"));

  const load = path => readFileSync(join(import.meta.dirname, path));
  const source = load(file);
  const input = load("sample.json");
  const expected = JSON.parse(load("expected.json"));
  const otherInput = input.toString().trim() === "{}" ? '{"changed":true}' : "{}";

  const folder = mkdtempSync(join(realpathSync(tmpdir()), "first-worker-test-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  writeFileSync(join(folder, "package.json"), '{"type":"module"}');
  writeFileSync(join(folder, file), source);

  function run(readable, writable, args, stdin) {
    const reply = spawnSync(process.execPath, [
      "--permission", ...readable.map(path => "--allow-fs-read=" + path),
      "--allow-fs-write=" + writable, ...args,
    ], {
      cwd: folder, env: {}, input: stdin, encoding: "utf8",
      timeout: limitMs, killSignal: "SIGKILL", maxBuffer: 1024 * 1024,
    });
    assert.ifError(reply.error);
    return reply;
  }
  function succeed(step, reply) {
    assert.equal(reply.status, 0, `${step} failed (exit ${reply.status ?? reply.signal}).`);
    return reply.stdout;
  }
  const worker = (args, stdin) =>
    run([folder], join(folder, "first-job"), ["first-job/worker.mjs", ...args], stdin);
  const answer = (args, stdin) => JSON.parse(succeed(args[0], worker(args, stdin)));

  succeed("init", run([folder, root], folder, [bin, "--init", "--from", `./${file}#${exportName}`]));
  const id = "check-1";
  succeed("request", worker(["request", id], input)); // Discard the receipt.
  assert.deepEqual(answer(["confirm", id], input), { id, status: "pending" });

  // A different request under this ID must leave the first one intact.
  assert.deepEqual(answer(["confirm", id], otherInput), { id, status: "conflict" });
  const refused = worker(["request", id], otherInput);
  assert.equal(refused.status, 1);
  assert.equal(refused.stdout, "");
  assert.ok(refused.stderr.includes("This ID already belongs to another request."));
  assert.deepEqual(answer(["summary"]), { pending: 1, completed: 0 });

  const receipt = answer(["work-checked", id], input);
  assert.equal(receipt.id, id);
  assert.equal(receipt.status, "succeeded");
  const result = answer(["result-checked", id], input);
  assert.ok(isDeepStrictEqual(result, expected), "Saved answer differs from expected.json.");
  assert.deepEqual(answer(["confirm", id], input), receipt);
  assert.deepEqual(answer(["summary"]), { pending: 0, completed: 1 });
}
