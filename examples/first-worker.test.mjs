import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import {
  chmodSync, copyFileSync, existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
  realpathSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const command = fileURLToPath(new URL("./first-worker.mjs", import.meta.url));
const sha256 = "0521686ea4ff8ff6890666933705c377ba11b5cbc4a9bc39f91a015d6b43b10e";
const canary = "caller-value-must-not-appear";

function tempDir(t) {
  const dir = mkdtempSync(join(tmpdir(), "first worker "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const tempKey = process.platform === "win32" ? "TEMP" : "TMPDIR";

// Run from an unrelated directory and check that it stays empty.
function run(t, args = [], script = command, scratch = tmpdir(), input) {
  const cwd = tempDir(t);
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd,
    input,
    encoding: "utf8",
    env: { [tempKey]: scratch, FIRST_WORKER_CANARY: canary },
    timeout: 70_000,
  });
  assert.equal(result.error, undefined);
  assert.deepEqual(readdirSync(cwd), []);
  assert.ok(!(result.stdout + result.stderr).includes(canary));
  return result;
}

// Copy the command beside a stand-in exercise that records its environment.
function withStandIn(t, { writes = "duplicate ? 2 : 1", exitCode = 0 } = {}) {
  const dir = join(tempDir(t), "examples");
  mkdirSync(dir);
  const script = join(dir, "first-worker.mjs");
  const marker = join(dir, "environment.json");
  copyFileSync(command, script);
  copyFileSync(new URL("./check-job-input.mjs", import.meta.url), join(dir, "check-job-input.mjs"));
  writeFileSync(
    join(dir, "worker-crash.mjs"),
    `import { writeFileSync } from "node:fs";
writeFileSync(${JSON.stringify(marker)}, JSON.stringify(process.env));
const duplicate = process.argv[2] === "--duplicate";
console.log(JSON.stringify({ exits: [42, 0], writes: ${writes}, rows: 100000, sha256: "${sha256}" }));
process.exitCode = ${exitCode};
`,
  );
  return { script, marker };
}

const sample = {
  backend: "fixture", rows: 200, attempts: [42, 0], replayMatched: true, writes: 1,
  bytes: 1593, sha256: "0".repeat(64), anonymousStatus: 401, costMicroUsd: 0,
  queueMs: 1, executionMs: 2, elapsedMs: 3, deletionRequested: true, tokenRevoked: true,
};
const sanitized = "Fixed failure message from the mock.";

// Build a sparse package whose hosted client is a mock with no network code.
// It logs each import and run. The real client is never copied or loaded.
function withHostedMock(t, fault) {
  const { script, marker } = withStandIn(t);
  const dir = dirname(script);
  const log = join(dir, "hosted.log");
  writeFileSync(join(dir, "../package.json"), JSON.stringify({ private: true, type: "module" }));
  writeFileSync(
    join(dir, "hosted-export.mjs"),
    `import { appendFileSync } from "node:fs";
const log = (event) => appendFileSync(${JSON.stringify(log)}, event + "\\n");
log("import");
const failure = new Error("HTTP 429. ${canary}");
if (${fault === "load"}) throw failure;
export function terminalProgress() {}
export async function runFreeSample(options) {
  if (Object.keys(options).join() !== "progress" || options.progress !== terminalProgress) throw failure;
  log("run with terminal progress");
  if (${fault === "run"}) throw failure;
  return ${JSON.stringify(sample)};
}
export const failureMessage = (error, options) =>
  error === failure && options?.workerCli === true ? ${JSON.stringify(sanitized)} : "unexpected failureMessage arguments";
`,
  );
  return { script, marker, log };
}

test("--check-input uses only stdin and never runs either worker", (t) => {
  const { script, log, marker } = withHostedMock(t);
  const check = (input) => {
    const result = run(t, ["--check-input"], script, tmpdir(), input);
    assert.equal(result.stderr, "");
    const summary = JSON.parse(result.stdout);
    assert.equal(result.status, summary.ok ? 0 : 1);
    return summary;
  };

  const sample = JSON.stringify({ [canary]: "9007199254740993", amount: 1.25 });
  assert.deepEqual(check(sample + "\n"), {
    ok: true, fileBytes: sample.length + 1, serializedBytes: sample.length,
    remainingBytes: 262144 - sample.length,
  });
  for (const [input, code] of [
    [`{"${canary}":9007199254740993}`, "number"],
    ["9007199254740992", "unsafe_integer"],
    ["1.00000000000000001", "number"],
    [`{"${canary}":}`, "syntax"],
    ['{"sku":1,"sku":2}', "duplicate"],
    ["{} {}", "syntax"],
    [Buffer.from([0xff]), "encoding"],
  ]) {
    const summary = check(input);
    assert.equal(summary.error.code, code);
    assert.doesNotMatch(JSON.stringify(summary), /900719925474099|1\.00000000000000001|sku/);
  }
  const limit = JSON.stringify("é".repeat(131071));
  assert.equal(check(limit).remainingBytes, 0);
  assert.equal(check(limit + "\n").error.code, "file_size");
  assert.equal(run(t, ["--check-input", canary], script).status, 2);
  assert.equal(run(t, ["--check-input", "--save", canary], script).status, 2);
  assert.equal(existsSync(log), false);
  assert.equal(existsSync(marker), false);
});

test("a generated request explains rejected input without printing it or opening the queue", (t) => {
  const cwd = tempDir(t);
  writeFileSync(join(cwd, "job.mjs"), "export const echo = input => input;");
  const init = spawnSync(process.execPath, [command, "--init", "--from", "./job.mjs#echo"], {
    cwd, env: {}, encoding: "utf8", timeout: 10_000,
  });
  assert.equal(init.status, 0, init.stderr);
  const worker = join(cwd, "first-job", "worker.mjs");
  for (const [input, message] of [
    [`{"${canary}":1,\n  "${canary}":2}`, "Line 2, column 3. Give each field a unique name in this object."],
    [`{"${canary}":}`, "Use one JSON value without a byte order mark or trailing commas."],
  ]) {
    const result = run(t, ["request", "demo-1"], worker, tmpdir(), input);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.equal(result.stderr, message + "\n");
  }
  assert.equal(existsSync(join(cwd, "first-job", "requests.sqlite")), false);
});

test("--json prints one stable observation from the real exercise", (t) => {
  const result = run(t, ["--json"]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, "");
  const common = { exits: [42, 0], rows: 100_000, sha256 };
  const observation = JSON.parse(result.stdout);
  assert.deepEqual(observation, {
    schemaVersion: 1,
    exercise: "first-worker",
    csvsEqual: true,
    cases: [
      { requestId: "same", records: 1, ...common },
      { requestId: "changed", records: 2, ...common },
    ],
  });
  assert.equal(result.stdout, JSON.stringify(observation) + "\n");
});

test("no arguments prints the finding and one guide link", (t) => {
  const result = run(t);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, "");
  assert.match(result.stdout, /Both retries produce identical CSVs/);
  assert.match(result.stdout, /Same request ID on retry +1 record$/m);
  assert.match(result.stdout, /Changed request ID on retry +2 records$/m);
  assert.match(result.stdout, /^Keep a workload local if /m);
  assert.match(result.stdout, /^See \S+\/docs\/first-worker\.md$/m);
  assert.equal(result.stdout.match(/\w+:\/\//g).length, 1);
});

test("--help and bad arguments do not start the exercise", (t) => {
  const { script, marker } = withStandIn(t);
  const help = run(t, ["--help"], script);
  assert.equal(help.status, 0);
  assert.match(help.stdout, /^Usage: primitive-first-worker \[command\]\n\n  --help start .*\n  --help recover /);
  assert.match(help.stdout, /^  --help app .*first-job\//m);
  assert.match(help.stdout, /--init --example\n[\s\S]*route\.mjs[\s\S]*openapi\.json[\s\S]*route\.md[\s\S]*node --test route\.test\.mjs/);
  assert.match(help.stdout, /--init --forecast\n +Create forecast-worker [\s\S]*never runs the forecast[\s\S]*--stage-job/);
  assert.match(help.stdout, /--init --postgres\n +Create postgres-worker[\s\S]*PostgreSQL/);
  assert.match(help.stdout, /--init --postgres --tanstack\n +Create [\s\S]*never changes your app/);
  assert.match(help.stdout, /^ +--plan-next-report\n +From your Next\.js 16 package root/m);
  assert.match(help.stdout, /^ +--init --postgres --nextjs$/m);
  assert.match(help.stdout, /^ +--init --postgres --nextjs --fit-app$/m);
  assert.match(help.stdout, /work-checked ID --timeout-ms 1200000 < sample\.json/);
  assert.match(help.stdout, /After a timeout, confirm again/);
  assert.equal(help.stderr, "");
  for (const args of [["--unknown"], [canary], [""], ["--json", "--json"], ["--json", "--help"]]) {
    const result = run(t, args, script);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /^Unexpected arguments/);
    assert.match(result.stderr, /Usage: primitive-first-worker/);
    assert.match(result.stderr, /primitive-first-worker --help/);
    assert.ok(Buffer.byteLength(result.stderr) < 1024);
  }
  assert.equal(existsSync(marker), false);
});

test("--help start and --help recover fit one screen and never start a worker", (t) => {
  const { script, log, marker } = withHostedMock(t);
  const read = (topic) => {
    const result = run(t, ["--help", topic], script, tmpdir(), canary);
    assert.equal(result.status, 0);
    assert.equal(result.stderr, "");
    const lines = result.stdout.trimEnd().split("\n");
    assert.ok(lines.length <= 22 && lines.every(line => line.length < 80));
    return result.stdout;
  };
  const start = read("start");
  assert.match(start, /--help recover/);
  assert.match(start, /primitive-first-worker --help app/);
  assert.match(start, /--where --demo query/);
  assert.match(start, /--where --demo csv/);
  assert.match(start, /--try-function .* < sample\.json/);
  assert.match(start, /--plan-next-report --json/);
  const recover = read("recover");
  assert.match(recover, /Never submit again/);
  assert.match(recover, /confirm ID < sample\.json[\s\S]*conflict[\s\S]*succeeded[\s\S]*result-checked ID/);
  assert.match(recover, /--check-csv ID YYYY-MM/);
  assert.match(recover, /Check report/);
  assert.match(recover, /--inspect-trial/);
  assert.doesNotMatch(start + recover, /--init|--run-|work-checked|work-next|worker\.mjs request/);
  for (const extra of [[canary], ["constructor"], ["start", canary], ["recover", "--run-free-sample"],
    ["start", "--separate-state"], ["recover", "--json"], ["app", "--separate-state"], ["app", "--run-free-sample"]]) {
    const result = run(t, ["--help", ...extra], script, tmpdir(), canary);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, "");
  }
  assert.equal(existsSync(log), false);
  assert.equal(existsSync(marker), false);
});

test("--help hosted prints two working local input checks and rejects extra arguments", (t) => {
  const { script, log, marker } = withHostedMock(t);
  const start = run(t, ["--help", "start"], script);
  assert.match(start.stdout, /primitive-first-worker --help hosted$/m);
  const help = run(t, ["--help", "hosted"], script, tmpdir(), canary);
  assert.equal(help.status, 0, help.stderr);
  assert.equal(help.stderr, "");
  const lines = help.stdout.trimEnd().split("\n");
  assert.ok(lines.length <= 22 && lines.every(line => line.length < 80));
  assert.match(lines[1], /^Already submitted.*primitive-first-worker --help recover$/);
  assert.deepEqual(help.stdout.match(/https?:\/\/\S+/g), ["https://primitivesystemsdev.github.io/examples/agent/hosted.md"]);
  assert.match(help.stdout, /approval to deploy, then separate approval to\nsend input and spend credit/);
  assert.doesNotMatch(help.stdout, /--init|--run-|--stage-job|npx/);

  // Pass both printed inputs to the real command.
  const inputs = [...help.stdout.matchAll(/^  printf '%s' '([^']+)' \|\n    primitive-first-worker --check-stage-input$/gm)]
    .map(([, input]) => input);
  assert.deepEqual(inputs, ['{"units":[3,5,7]}', '{"units":[3,5,"7"]}']);
  const [valid, changed] = inputs.map(input => run(t, ["--check-stage-input"], command, tmpdir(), input));
  assert.equal(valid.status, 0, valid.stderr);
  assert.equal(valid.stdout, help.stdout.match(/^Expect (\{.+\})$/m)[1] + "\n");
  assert.equal(changed.status, 1);
  assert.match(changed.stderr, /item 3\b/i);

  for (const extra of [canary, "", "--json", "--separate-state", "--check-stage-input", "--run-free-sample"]) {
    const result = run(t, ["--help", "hosted", extra], script);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /^Unexpected arguments/);
  }
  assert.equal(existsSync(log), false);
  assert.equal(existsSync(marker), false);
});

test("--help app shows a bounded worker and separates a new save from read-only recovery", t => {
  const { script, log, marker } = withHostedMock(t);
  const help = run(t, ["--help", "app"], script, tmpdir(), canary);
  assert.equal(help.status, 0, help.stderr);
  assert.equal(help.stderr, "");
  assert.equal(existsSync(marker), false);
  assert.equal(existsSync(log), false);
  const lines = help.stdout.trimEnd().split("\n");
  assert.ok(lines.length <= 48 && lines.every(line => line.length < 80));
  assert.match(help.stdout, /worker\.mjs summary[\s\S]*"pending":0,"completed":1[\s\S]*worker\.mjs serve/);
  assert.match(help.stdout, /serve --timeout-ms 120000 \\\n +--max-jobs 1 --idle-timeout-ms 60000/);

  // Check the two printed Node programs directly, with a single manual pickup.
  const blocks = [...help.stdout.matchAll(/^  node --input-type=module -e '([^']+)'$/gm)];
  assert.equal(blocks.length, 2);
  const [save, read] = blocks.map(([, code]) => ["--input-type=module", "-e", code]);
  const cwd = tempDir(t);
  const sample = join(cwd, "sample.json");
  writeFileSync(join(cwd, "report.mjs"), "export const build = input => input;");
  const setup = initIn(cwd, ["--init", "--from", "./report.mjs#build"]);
  assert.equal(setup.status, 0, setup.stderr);
  assert.match(setup.stdout, /result-checked demo-1[\s\S]*primitive-first-worker --help app/);
  const check = (args, output, error = "") => {
    const child = spawnSync(process.execPath, args, { cwd, env: {}, encoding: "utf8", timeout: 15_000 });
    assert.equal(child.status, error ? 1 : 0, child.stderr);
    assert.equal(child.stderr, error);
    assert.match(child.stdout, output);
  };
  writeFileSync(sample, "null\n");
  check(read, /^$/, "unknown\n");
  assert.equal(existsSync(join(cwd, "first-job/requests.sqlite")), false);
  check(save, /^pending\n$/);
  check(read, /^pending\n$/);
  writeFileSync(sample, "null");
  check(save, /^$/, "conflict\n");
  check(read, /^$/, "conflict\n");
  writeFileSync(sample, "null\n");
  check(["first-job/worker.mjs", "work-checked", "app-2", "--input-file", "sample.json"], /"status":"succeeded"/);
  check(read, /^null\n$/);
});

test("the exercise gets the chosen temporary directory without unrelated caller values", (t) => {
  const { script, marker } = withStandIn(t);
  const scratch = tempDir(t);
  const result = run(t, ["--json"], script, scratch);
  assert.equal(result.status, 0, result.stderr);
  const environment = readFileSync(marker, "utf8");
  assert.equal(JSON.parse(environment)[tempKey], scratch);
  assert.ok(!environment.includes("FIRST_WORKER_CANARY"));
  assert.ok(!environment.includes(canary));
});

test("a failed exercise reports no finding", (t) => {
  const failures = [
    [{ writes: "1" }, /changed request ID case printed an unexpected result/],
    [{ exitCode: 3 }, /same request ID case stopped with exit code 3/],
  ];
  for (const [options, reason] of failures) {
    const { script } = withStandIn(t, options);
    for (const args of [[], ["--json"]]) {
      const result = run(t, args, script);
      assert.equal(result.status, 1);
      assert.equal(result.stdout, "");
      assert.match(result.stderr, /^No finding to report\. /);
      assert.match(result.stderr, reason);
    }
  }
});

test("--try-function diagnoses private input before review or execution", (t) => {
  const cwd = tempDir(t);
  writeFileSync(join(cwd, "report.mts"), `import { writeFileSync } from "node:fs";
    writeFileSync(new URL("./loaded", import.meta.url), "unexpected import");
    export function report() { return 1; }`);
  for (const [input, extra, message] of [
    [`{"${canary}":1,\n  "${canary}":2}`, [], /Line 2, column 3\. Give each field a unique name/],
    ['{"id":9007199254740992}', ["--run-trusted"], /Line 1, column 7\. This integer is outside/],
    [`{"${canary}":}`, ["--run-trusted", "--timing"], /Use one JSON value/],
    [Buffer.from([0xff]), [], /UTF-8/],
    [" ".repeat(262145), [], /262144 bytes/],
  ]) {
    const result = spawnSync(process.execPath, [command, "--try-function", "./report.mts#report", ...extra], {
      cwd, env: {}, input, encoding: "utf8", timeout: 15_000,
    });
    assert.ifError(result.error);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, message);
    assert.ok(!result.stderr.includes(cwd) && !result.stderr.includes(canary));
    assert.doesNotMatch(result.stderr, /9007199254740992|Trusted code only/);
    assert.deepEqual(readdirSync(cwd), ["report.mts"]);
  }
});

test("--expect-file checks a local answer before sharing timings", (t) => {
  const cwd = tempDir(t);
  const spec = ["--try-function", "./report.mts#build"];
  const expected = join(cwd, "answer.json");
  const check = ["--expect-file", "answer.json"];
  function attempt(extra, status) {
    const run = spawnSync(process.execPath, [command, ...spec, ...extra], {
      cwd, env: {}, input: JSON.stringify({ note: canary }), encoding: "utf8", timeout: 15_000,
    });
    assert.ifError(run.error);
    assert.equal(run.status, status);
    assert(!(run.stderr + run.stdout).includes(canary));
    if (status) assert.equal(run.stdout, "");
    assert(!readdirSync(cwd).some((name) => name.startsWith(".first-worker-try-")));
    return run;
  }
  const marker = join(cwd, "loaded");
  writeFileSync(join(cwd, "report.mts"),
    'import { writeFileSync } from "node:fs"; writeFileSync(new URL("./loaded", import.meta.url), "");' +
    'export function build(input) { return { note: input.note, tiers: [false, null] }; }');
  writeFileSync(expected, '{"x":1,"x":2}');
  attempt(check, 2);
  attempt(["--run-trusted", ...check, ...check], 2);
  attempt(["--run-trusted", ...check], 1);
  assert(!existsSync(marker));

  writeFileSync(expected, JSON.stringify({ tiers: [false, null], note: canary }, null, 2));
  const match = attempt(["--run-trusted", "--timing", "--timeout-ms", "120000", ...check], 0);
  const { calculationMs, ...record } = JSON.parse(match.stdout);
  assert(Number.isFinite(calculationMs) && calculationMs >= 0);
  assert.deepEqual(record, {
    mode: "temporary", id: "try-1", before: "pending", after: "succeeded",
    resultMatches: true, resultBytes: Buffer.byteLength(JSON.stringify({ note: canary, tiers: [false, null] })),
    queue: { pending: 0, completed: 1 },
  });
  assert(existsSync(marker));
  writeFileSync(expected, JSON.stringify({ note: canary, tiers: [null, false] }));
  assert.match(attempt(["--run-trusted", ...check], 1).stderr, /does not match the expected JSON/);
});

test("--try-function waits for approval and leaves an existing worker alone", (t) => {
  const cwd = tempDir(t);
  const entry = join(cwd, "report.ts");
  const args = ["--try-function", "./report.ts#report"];
  const input = '{"units":13}';
  function attempt(extra, sample = input) {
    const result = spawnSync(process.execPath, [command, ...args, ...extra], {
      cwd, env: { FIRST_WORKER_CANARY: canary }, input: sample, encoding: "utf8", timeout: 15_000,
    });
    assert.ifError(result.error);
    assert.ok(!(result.stdout + result.stderr).includes(canary));
    return result;
  }
  writeFileSync(entry, 'throw new Error("Do not import during review");');
  const preview = attempt([]);
  assert.equal(preview.status, 0);
  const review = JSON.parse(preview.stdout);
  assert.equal(review.mode, "review");
  assert.ok(!Object.hasOwn(review, "calculationMs"));
  assert.deepEqual(readdirSync(cwd), ["report.ts"]);
  assert.equal(attempt(["--run-trusted"], "{").status, 1);
  assert.equal(attempt(["--timeout-ms", "120000"]).status, 2);
  assert.equal(attempt(["--run-trusted", "--timeout-ms", "0"]).status, 2);
  writeFileSync(join(cwd, "package.json"), '{"private":true}');
  mkdirSync(join(cwd, "first-job"));
  writeFileSync(join(cwd, "first-job", "job.json"), "keep");
  writeFileSync(join(cwd, "rate.mts"), "export const rate = 7;");
  writeFileSync(entry, `import { rate } from "./rate.mts";
    export function report({ units }) { return process.env.FIRST_WORKER_CANARY || units * rate; }`);
  const run = attempt(["--run-trusted"]);
  assert.equal(run.status, 0, run.stderr);
  const expected = {
    mode: "temporary", id: "try-1", before: "pending", after: "succeeded", result: 91,
    queue: { pending: 0, completed: 1 },
  };
  assert.deepEqual(JSON.parse(run.stdout), expected);
  const timed = attempt(["--run-trusted", "--timing"]);
  assert.equal(timed.status, 0, timed.stderr);
  const { calculationMs, ...sample } = JSON.parse(timed.stdout);
  assert.ok(Number.isFinite(calculationMs) && calculationMs >= 0);
  assert.deepEqual(sample, expected);
  assert.equal(timed.stderr, run.stderr);
  assert.equal(readFileSync(join(cwd, "first-job", "job.json"), "utf8"), "keep");
  assert.deepEqual(readdirSync(cwd).sort(), ["first-job", "package.json", "rate.mts", "report.ts"]);
});

test("--try-function flags a local-only input before saving a TypeScript report", (t) => {
  const cwd = tempDir(t);
  const entry = join(cwd, "report.mts");
  const input = JSON.stringify({ fromMs: 1800000000000, label: canary });
  const attempt = (args, bytes = input) => {
    const child = spawnSync(process.execPath, [command, ...args], {
      cwd, env: {}, input: bytes, encoding: "utf8", timeout: 15_000,
    });
    assert.ifError(child.error);
    assert.doesNotMatch(child.stderr, /fromMs|1800000000000|label/);
    assert.ok(!child.stderr.includes(cwd) && !child.stderr.includes(canary));
    return child;
  };
  const args = ["--try-function", "./report.mts#report"];
  const check = attempt(["--check-stage-input"]);
  assert.equal(check.status, 1);
  assert.match(check.stderr, /between -1000000000 and 1000000000 inclusive/);
  writeFileSync(entry, 'throw new Error("review must not import the report");');
  const review = attempt(args);
  assert.equal(review.status, 0, review.stderr);
  assert.equal(JSON.parse(review.stdout).mode, "review");
  const hint = /Local input accepted\..*hosted trial.*--check-stage-input < sample\.json/;
  assert.match(review.stderr, hint);

  writeFileSync(entry, "export function report({ fromMs }: { fromMs: number }) { return new Date(fromMs).getUTCFullYear(); }");
  const trial = attempt([...args, "--run-trusted", "--timing"]);
  assert.equal(trial.status, 0, trial.stderr);
  assert.match(trial.stderr, hint);
  const { calculationMs } = JSON.parse(trial.stdout);
  assert.ok(Number.isFinite(calculationMs) && calculationMs >= 0);
  assert.equal(trial.stdout, JSON.stringify({
    mode: "temporary", id: "try-1", before: "pending", after: "succeeded", result: 2027,
    queue: { pending: 0, completed: 1 }, calculationMs,
  }) + "\n");
  const mixed = attempt(args, JSON.stringify([{ units: 1 }, { units: canary }]));
  assert.equal(mixed.status, 0, mixed.stderr);
  assert.match(mixed.stderr, hint);
  const valid = attempt(args, '{"fromMs":1000000000}');
  assert.equal(valid.status, 0, valid.stderr);
  assert.doesNotMatch(valid.stderr, /hosted trial|--check-stage-input/);
  assert.deepEqual(readdirSync(cwd), ["report.mts"]);
});

test("--try-function warns about hosted result limits without changing the local timing record", (t) => {
  const cwd = tempDir(t);
  const entry = join(cwd, "report.mts");
  const atLimit = "é".repeat(32767); // Two UTF-8 bytes each, plus the JSON quotes.
  for (const [result, reason] of [
    [atLimit, null],
    [atLimit + "x", /65537 bytes.*64 KiB/],
    [null, /result is null.*found: false/],
    [{ artifactId: canary }, /top-level artifactId.*sourceId/],
    [{ artifactId: false, nested: { artifactId: canary } }, null],
  ]) {
    // Keep the same stageable input so only the returned JSON varies.
    writeFileSync(entry, `export function report(_: { units: number }) { return ${JSON.stringify(result)}; }`);
    const trial = spawnSync(process.execPath, [
      command, "--try-function", "./report.mts#report", "--run-trusted", "--timing",
    ], { cwd, env: {}, input: '{"units":3}', encoding: "utf8", timeout: 15_000 });
    assert.ifError(trial.error);
    assert.equal(trial.status, 0, trial.stderr);
    const { calculationMs } = JSON.parse(trial.stdout);
    assert.ok(Number.isFinite(calculationMs) && calculationMs >= 0);
    assert.equal(trial.stdout, JSON.stringify({
      mode: "temporary", id: "try-1", before: "pending", after: "succeeded", result,
      queue: { pending: 0, completed: 1 }, calculationMs,
    }) + "\n");
    assert.ok(!trial.stderr.includes(canary) && !trial.stderr.includes(cwd) && !trial.stderr.includes("é"));
    assert.equal(trial.stderr.includes("The hosted trial cannot use this result"), Boolean(reason));
    if (reason) assert.match(trial.stderr, reason);
    assert.deepEqual(readdirSync(cwd), ["report.mts"]);
  }
});

test("--try-function distinguishes ESM helpers in CommonJS from a missing function", (t) => {
  const cwd = tempDir(t);
  const entry = join(cwd, "report.mts");
  writeFileSync(join(cwd, "package.json"), '{"type":"commonjs"}');
  const helper = "export const rate: number = 7;";
  writeFileSync(join(cwd, "rate.ts"), helper);
  const report = ext => 'import { rate } from "./rate.' + ext + '";\n' +
    'export function report(input: {units: number}) { return input.units * rate; }';
  writeFileSync(entry, report("ts"));
  function attempt(name, trusted = true) {
    const result = spawnSync(process.execPath, [
      command, "--try-function", "./report.mts#" + name, ...(trusted ? ["--run-trusted", "--timing"] : []),
    ], { cwd, env: {}, input: '{"units":13}', encoding: "utf8", timeout: 15_000 });
    assert.ifError(result.error);
    assert.ok(!result.stderr.includes(cwd) && !result.stderr.includes(canary));
    return result;
  }
  assert.equal(JSON.parse(attempt("report", false).stdout).mode, "review");
  const failed = attempt("report");
  assert.equal(failed.status, 1);
  assert.equal(failed.stdout, "");
  assert.match(failed.stderr, /commonjs.*\.mts.*helpers/);

  writeFileSync(join(cwd, "rate.mts"), helper);
  writeFileSync(entry, report("mts"));
  const missing = attempt("missingReport");
  assert.equal(missing.status, 1);
  assert.equal(missing.stdout, "");
  assert.match(missing.stderr, /export.*#/);
  assert.ok(!missing.stderr.includes("missingReport"));

  const recovered = attempt("report");
  assert.equal(recovered.status, 0, recovered.stderr);
  const { result, calculationMs } = JSON.parse(recovered.stdout);
  assert.equal(result, 91);
  assert.ok(Number.isFinite(calculationMs));
  assert.deepEqual(readdirSync(cwd).sort(), ["package.json", "rate.mts", "rate.ts", "report.mts"]);
});

test("--try-function --timing awaits the imported helper once without exposing input on failure", (t) => {
  const cwd = tempDir(t);
  const args = [command, "--try-function", "./report.mts#report", "--run-trusted", "--timing", "--timeout-ms", "5000"];
  const attempt = (fail) => spawnSync(process.execPath, args, {
    cwd, env: {}, input: JSON.stringify({ units: 13, fail, note: canary }), encoding: "utf8", timeout: 15_000,
  });
  writeFileSync(join(cwd, "report.mts"), `import { total } from "./total.mts";
    export function report(input) { return total(input); }`);
  writeFileSync(join(cwd, "total.mts"), `import { appendFileSync } from "node:fs";
    import { setTimeout } from "node:timers/promises";
    export async function total({ units, fail, note }) {
      appendFileSync(new URL("./calls", import.meta.url), "x");
      await setTimeout(40);
      if (fail) throw new Error(note);
      return units * 7;
    }`);
  const ok = attempt(false);
  assert.equal(ok.status, 0, ok.stderr);
  const { calculationMs, result } = JSON.parse(ok.stdout);
  assert.equal(result, 91);
  assert.ok(Number.isFinite(calculationMs) && calculationMs >= 20);
  assert.ok(!(ok.stdout + ok.stderr).includes(canary));
  assert.equal(readFileSync(join(cwd, "calls"), "utf8"), "x");
  const failed = attempt(true);
  assert.equal(failed.status, 1);
  assert.equal(failed.stdout, "");
  assert.ok(!failed.stderr.includes(canary));
  assert.match(failed.stderr, /temporary calculation failed/);
  assert.equal(readFileSync(join(cwd, "calls"), "utf8"), "xx");
  assert.deepEqual(readdirSync(cwd).sort(), ["calls", "report.mts", "total.mts"]);
});

test("--check-csv reads the original database without loading a worker or creating a queue", (t) => {
  const cwd = tempDir(t);
  const check = (...args) => spawnSync(process.execPath, [command, "--check-csv", ...args], {
    cwd, encoding: "utf8", timeout: 10_000, env: {},
  });
  const args = ["november", "2026-11"];
  for (const invalid of [[], [canary], ["bad/id", canary], [...args, "--init"], [...args, "--separate-state"]]) {
    const result = check(...invalid);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, "");
    assert(!result.stderr.includes(canary));
  }
  assert.equal(check(...args).status, 1);
  assert.deepEqual(readdirSync(cwd), []);
  writeFileSync(join(cwd, "worker.mjs"), 'throw new Error("worker ran");');
  const file = join(cwd, "first-export.sqlite");
  const db = new DatabaseSync(file);
  try {
    db.exec("CREATE TABLE exports(id TEXT, month TEXT, rows INTEGER, bytes INTEGER, sha256 TEXT, csv TEXT)");
    db.prepare("INSERT INTO exports(id, month) VALUES (?, ?)").run(...args);
  } finally {
    db.close();
  }
  const before = readFileSync(file);
  const pending = check(...args);
  assert.equal(pending.status, 0);
  assert.deepEqual(JSON.parse(pending.stdout), { status: "pending" });
  assert.equal(check(args[0], "2026-12").status, 1);
  assert.deepEqual(readFileSync(file), before);
  assert.deepEqual(readdirSync(cwd).sort(), ["first-export.sqlite", "worker.mjs"]);
});

test("--init and trial commands refuse a workspace redirect without writing to either directory", (t) => {
  const cwd = tempDir(t);
  const chosen = join(cwd, "reports");
  mkdirSync(chosen);
  for (const args of [
    ["--init"], ["--init", "--example"], ["--init", "--forecast"], ["--init", "--postgres"],
    ["--init", "--postgres", "--tanstack"], ["--init", "--postgres", "--nextjs"],
    ["--init", "--postgres", "--nextjs", "--fit-app"], ["--stage-job", "one", "quote", "out"],
    ["--plan-stage", "one", "quote"],
    ["--check-csv", "november", "2026-11"], ["--check-answer", "review", "sample.json", "--rehearse"],
    ["--compare-job", "out"], ["--check-preview", "out", "local.json", "preview.json"],
    ["--check-entry"], ["--check-entry", "./report.ts#report"], ["--check-entry", "--name", "v2"],
    ["--inspect-trial", "records"], ["--inspect-trial", "records", "--expect-review", "a".repeat(64)],
    ["--plan-function", "./report.mts#report"],
    ["--check-function-setup", "./report.mts#report"],
    ["--try-function", "./report.mts#report"],
    ["--try-function", "./report.mts#report", "--run-trusted"],
    ["--try-function", "./report.mts#report", "--run-trusted", "--timing"],
  ]) {
    const result = spawnSync(process.execPath, [command, ...args], {
      cwd, encoding: "utf8", timeout: 10_000,
      env: { npm_lifecycle_event: "npx", INIT_CWD: chosen },
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /--workspaces=false/);
  }
  assert.deepEqual(readdirSync(cwd), ["reports"]);
  assert.deepEqual(readdirSync(chosen), []);
});

test("trial commands reject missing arguments, option mixing and extra operands before dispatch", (t) => {
  const { script, log, marker } = withHostedMock(t);
  const help = run(t, ["--help"], script).stdout;
  assert.match(help, /--plan-stage COMPLETED_ID JOB_NAME \[--name LABEL\] \[--timeout-seconds N\] < sample\.json/);
  assert.match(help, /--stage-job COMPLETED_ID JOB_NAME NEW_DIRECTORY \[--name LABEL\] \[--timeout-seconds N\] < sample\.json/);
  assert.match(help, /--compare-job DIRECTORY \[--timeout-seconds N\] < sample\.json\n +Review/);
  assert.match(help, /--check-preview DIRECTORY VALIDATE_JSON PREVIEW_JSON/);
  assert.match(help, /--inspect-trial RECORDS_DIRECTORY \[--expect-review SHA256\]\n[\s\S]*unverified[\s\S]*Never submit again/);
  assert.match(help, /--check-entry \['\.\/path\/to\/file\.mts#exportName' \| --name LABEL\]\n +Optional/);
  for (const mode of ["--plan-function", "--init --from", "--check-function-setup"]) {
    assert.ok(help.includes(`  ${mode} './src/report.mts#buildReport'`), mode);
  }
  assert.ok(help.includes("--init --postgres --report './bills.mts#buildReport'"));
  assert.match(help, /--try-function '\.\/src\/report\.ts#buildReport' \[--run-trusted \[--timing\] \[--timeout-ms N\] \[--expect-file expected\.json\]\]/);
  for (const args of [
    ["--plan-stage"], ["--plan-stage", "id"], ["--plan-stage", "id", "name", "--separate-state"],
    ["--plan-stage", "id", "name", "--name", "v/2"], ["--plan-stage", "id", "name", "--run-free-sample"],
    ["--plan-stage", "id", "--name", "v2"], ["--plan-stage", "id", "name", "--input-file", "sample.json"],
    ["--plan-stage", "id", "name", "--name", "v2", "--name", "v3"],
    ["--plan-stage", "id", "name", "--name", "v2", "--timeout-seconds"],
    ["--plan-stage", "id", "name", "--timeout-seconds", "--run-free-sample"],
    ["--stage-job"], ["--stage-job", "id", "name"], ["--stage-job", "id", "name", "--run-free-sample"],
    ["--stage-job", "id", "name", "output", "--separate-state"], ["--init", "--from", "--stage-job"],
    ["--compare-job"], ["--compare-job", ""], ["--compare-job", "--json"], ["--compare-job", "out", "extra"],
    ["--check-preview", "out", "validate"], ["--check-preview", "--help", "a", "b"],
    ["--check-preview", "out", "a", "b", "extra"],
    ["--compare-job", "out", "--timeout-seconds"],
    ["--stage-job", "x", "quote", "out", "--max-credit-micro-usd", "10000"],
    ["--stage-job", "x", "quote", "out", "--name"], ["--stage-job", "x", "quote", "out", "--name", "v/2"],
    ["--stage-job", "x", "quote", "out", "--name", "v2", "--name", "v3"],
    ["--stage-job", "x", "quote", "out", "--timeout-seconds", "120", "--name", "v2"],
    ["--compare-job", "out", "--name", "v2"],
    ["--compare-job", "out", "--timeout-seconds", "60", "--timeout-seconds", "70"],
    ["--check-preview", "out", "a", "b", "--max-credit-micro-usd", "10000", "--timeout-seconds", "60"],
    ["--check-entry", "./report.ts#report", "--timeout-seconds", "60"],
    ["--try-function"], ["--try-function", "--run-trusted"], ["--try-function", canary, "--separate-state"],
    ["--try-function", canary, "--run-trusted", "--timeout-ms", "3600001"],
    ["--try-function", canary, "--run-trusted", "--name", "v2"],
    ["--try-function", canary, "--timing"], ["--try-function", canary, "--run-trusted", "--timing", "--timing"],
    ["--try-function", canary, "--run-trusted", "--timing", "--timeout-ms", "0"],
    ["--check-stage", "id", "quote", "out", "--timing"],
    ["--check-entry", "--name"], ["--check-entry", "--name", "v/2"],
    ["--check-entry", "./report.ts#report", "--name", "v2"], ["--check-entry", "--name", "v2", "--separate-state"],
    ["--check-entry", ""], ["--check-entry", "--help"], ["--check-entry", canary, canary],
    ["--check-entry", "--separate-state"], ["--check-entry", canary, "--separate-state"],
    ["--inspect-trial"], ["--inspect-trial", ""], ["--inspect-trial", "--help"],
    ["--inspect-trial", canary, "--separate-state"], ["--inspect-trial", canary, "--use-credit"],
    ["--inspect-trial", canary, "submit"], ["--inspect-trial", "--run-free-sample"],
    ["--run-free-sample", "--inspect-trial", canary],
  ]) {
    const child = run(t, args, script);
    assert.equal(child.status, 2);
    assert.equal(child.stdout, "");
    assert.match(child.stderr, /^Unexpected arguments/);
  }
  assert.ok(!existsSync(log) && !existsSync(marker));
});

// Match the private one-row SQLite format used by hosted-trial-7958fa36.
function trialFixture(directory) {
  const file = join(directory, "trial.sqlite");
  const digest = value => hash("sha256", JSON.stringify(value));
  const plan = {
    owner: "uid-" + process.getuid(), id: "private-report",
    scope: {
      baseUrl: "https://primitivesystems.dev", environment: "development", backend: "aws",
      workspaceId: "ws_" + "1".repeat(32), projectId: "prj_" + "2".repeat(32), versionId: "ver_" + "3".repeat(32),
      digest: "a".repeat(64), name: "measure", timeoutSeconds: 120, maxAttempts: 1,
      reservedSeconds: 180, maxCreditMicroUsd: 18000,
    },
    key: "11111111-2222-4333-8444-555555555555", inputSha256: "b".repeat(64), resultSha256: "c".repeat(64),
    inputEnvelope: "items",
  };
  const prepared = { status: "prepared", plan, reviewSha256: digest(plan) };
  const runId = "run_" + "4".repeat(32);
  const createdAt = "2026-12-26T00:00:00Z";
  const accepted = { ...prepared, status: "accepted", runId, createdAt,
    binding: digest([prepared.reviewSha256, runId, createdAt]) };
  writeFileSync(file, "", { mode: 0o600 });
  const db = new DatabaseSync(file);
  try {
    db.exec("CREATE TABLE trial (slot INTEGER PRIMARY KEY CHECK(slot=1), body TEXT NOT NULL) STRICT");
    db.prepare("INSERT INTO trial VALUES (1, ?)").run(JSON.stringify(accepted));
  } finally { db.close(); }
  return { file, digest, plan, prepared, accepted, runId };
}

const unreadable = "Could not inspect the original private trial records. Keep the files. Do not submit again.\n";

test("--inspect-trial exposes only a bound local run ID, with file reads alone", {
  skip: !process.getuid,
}, t => {
  const directory = realpathSync(tempDir(t));
  const { file, digest, plan, prepared, accepted, runId } = trialFixture(directory);
  const { script, log, marker } = withHostedMock(t);
  function inspect(row, ...options) {
    const db = new DatabaseSync(file);
    try { db.prepare("UPDATE trial SET body=?").run(JSON.stringify(row)); } finally { db.close(); }
    const before = readFileSync(file);
    const result = spawnSync(process.execPath, [
      "--permission", "--allow-fs-read=" + dirname(script), "--allow-fs-read=" + directory,
      script, "--inspect-trial", ".", ...options,
    ], { cwd: directory, env: {}, encoding: "utf8", timeout: 10_000 });
    assert.equal(result.error, undefined);
    assert.deepEqual(readFileSync(file), before);
    assert.deepEqual(readdirSync(directory), ["trial.sqlite"]);
    return result;
  }
  const unknown = { ...prepared, status: "unknown" };
  for (const row of [prepared, unknown, { ...unknown, reconcileId: runId }, accepted]) {
    const result = inspect(row);
    assert.equal(result.status, row === accepted ? 0 : 1, result.stderr);
    assert.equal(result.stderr, "");
    assert.equal(result.stdout, JSON.stringify({
      mode: "local", recordedStatus: row.status, hostedResult: "unverified", ...(row === accepted ? { runId } : {}),
    }) + "\n");
  }
  // The approval digest cannot make an unresolved trial into a receipt.
  for (const row of [prepared, { ...unknown, reconcileId: runId }]) {
    const result = inspect(row, "--expect-review", row.reviewSha256);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, JSON.stringify({
      mode: "local", recordedStatus: row.status, hostedResult: "unverified",
    }) + "\n");
  }
  const damaged = inspect({ ...accepted, plan: { ...plan, id: "changed" } }, "--expect-review", accepted.reviewSha256);
  assert.equal(damaged.status, 1);
  assert.equal(damaged.stdout, "");
  assert.equal(damaged.stderr, unreadable);
  const wrongOwner = { ...plan, owner: "uid-other" };
  const production = { ...plan, scope: { ...plan.scope, environment: "production" } };
  const invalid = { ...plan, scope: { ...plan.scope, maxAttempts: 2 } };
  for (const row of [
    { ...prepared, plan: wrongOwner, reviewSha256: digest(wrongOwner) },
    { ...prepared, plan: production, reviewSha256: digest(production) },
    { ...prepared, plan: invalid, reviewSha256: digest(invalid) },
    { ...accepted, plan: { ...plan, id: "changed" } },
    { ...accepted, runId: "run_" + "5".repeat(32) }, { ...accepted, status: "unknown" },
    { ...accepted, createdAt: "2026-12-27T00:00:00Z" }, { ...accepted, status: "matched" },
    { ...accepted, reconcileId: runId }, { ...prepared, reconcileId: runId },
  ]) {
    const result = inspect(row);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.equal(result.stderr, unreadable);
  }
  assert.ok(!existsSync(log) && !existsSync(marker));
});

test("--inspect-trial --expect-review distinguishes two valid receipts for the same calculation", {
  skip: !process.getuid,
}, t => {
  const first = realpathSync(tempDir(t));
  const second = realpathSync(tempDir(t));
  const { accepted, digest } = trialFixture(first);
  const { file } = trialFixture(second);
  const plan = { ...accepted.plan, key: "22222222-2222-4333-8444-555555555555" };
  const reviewSha256 = digest(plan);
  const runId = "run_" + "5".repeat(32);
  const other = { ...accepted, plan, reviewSha256, runId, binding: digest([reviewSha256, runId, accepted.createdAt]) };
  const db = new DatabaseSync(file);
  try { db.prepare("UPDATE trial SET body=?").run(JSON.stringify(other)); } finally { db.close(); }

  const before = readFileSync(file);
  const inspect = (...flags) => run(t, ["--inspect-trial", second, ...flags]);
  const legacy = inspect();
  const matched = inspect("--expect-review", reviewSha256);
  assert.equal(legacy.status, 0);
  assert.equal(JSON.parse(legacy.stdout).runId, runId);
  assert.equal(matched.status, 0, matched.stderr);
  assert.equal(matched.stdout, legacy.stdout);
  assert.equal(matched.stderr, "");

  const wrong = inspect("--expect-review", accepted.reviewSha256);
  assert.equal(wrong.status, 1);
  assert.equal(wrong.stdout, "");
  assert.match(wrong.stderr, /review does not match.*Do not submit again/);
  assert.doesNotMatch(wrong.stderr, /run_|[0-9a-f]{64}/);

  for (const args of [
    [], [""], [canary], ["a".repeat(63)], ["f".repeat(65)], ["A".repeat(64)],
    [reviewSha256 + "\n"], [reviewSha256, "--expect-review", reviewSha256],
    [reviewSha256, "--separate-state"], [reviewSha256, "--run-free-sample"],
  ]) {
    const invalid = inspect("--expect-review", ...args);
    assert.equal(invalid.status, 2);
    assert.equal(invalid.stdout, "");
    assert.match(invalid.stderr, /64 lowercase.*Do not submit again/);
    assert.doesNotMatch(invalid.stderr, /run_|[0-9a-fA-F]{63}/);
  }
  assert.deepEqual(readFileSync(file), before);
  assert.deepEqual(readdirSync(second), ["trial.sqlite"]);
});

test("--inspect-trial refuses missing, linked, public, unsettled or damaged ledgers", {
  skip: !process.getuid,
}, t => {
  const root = realpathSync(tempDir(t));
  const records = join(root, canary);
  const file = join(records, "trial.sqlite");
  function refused(dir = records) {
    const before = readdirSync(root, { recursive: true }).sort();
    const result = run(t, ["--inspect-trial", dir]);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.equal(result.stderr, unreadable);
    assert.deepEqual(readdirSync(root, { recursive: true }).sort(), before);
  }
  refused();
  mkdirSync(records, { mode: 0o700 });
  refused();
  trialFixture(records);
  const inspect = () => run(t, ["--inspect-trial", records]);
  assert.equal(inspect().status, 0);
  symlinkSync(records, join(root, "link"));
  refused(join(root, "link"));
  const linked = join(root, "linked");
  mkdirSync(linked, { mode: 0o700 });
  symlinkSync(file, join(linked, "trial.sqlite"));
  refused(linked);
  linkSync(file, join(root, "copy"));
  refused();
  rmSync(join(root, "copy"));
  chmodSync(file, 0o644);
  refused();
  chmodSync(file, 0o600);
  chmodSync(records, 0o755);
  refused();
  chmodSync(records, 0o700);
  for (const suffix of ["-journal", "-wal", "-shm"]) {
    writeFileSync(file + suffix, "");
    refused();
    rmSync(file + suffix);
  }
  assert.equal(inspect().status, 0);
  const db = new DatabaseSync(file);
  try {
    db.exec("UPDATE trial SET body = body || ' '");
    refused(); // The ledger writer uses canonical JSON.
    db.exec("UPDATE trial SET body = rtrim(body); PRAGMA journal_mode=WAL");
  } finally { db.close(); }
  assert.deepEqual(readdirSync(records), ["trial.sqlite"]);
  refused();
  writeFileSync(file, "invalid");
  refused();
});

test("a trial forwards stdin, stdout, stderr and exit status without caller settings", (t) => {
  const { script, log, marker } = withHostedMock(t);
  const dir = join(dirname(script), "bring-a-job");
  mkdirSync(dir);
  writeFileSync(join(dir, "replay.mjs"), `import { readFileSync } from "node:fs";
if (process.env.FIRST_WORKER_CANARY || process.execArgv.length) throw new Error("unexpected setting");
process.stdout.write(readFileSync(0));
console.error(process.argv[2]);
process.exitCode = 7;
`);
  const result = run(t, ["--compare-job", "trial files"], script, tmpdir(), "original bytes\n");
  assert.equal(result.status, 7);
  assert.equal(result.stdout, "original bytes\n");
  assert.equal(result.stderr, "trial files\n");

  writeFileSync(join(dir, "check-entry.mjs"), `if (process.env.FIRST_WORKER_CANARY) throw new Error("unexpected setting");
console.log(JSON.stringify([process.execArgv, process.argv.slice(2)]));
`);
  for (const operands of [[], ["./report.mts#report"], ["--name", "v2"]]) {
    const entry = run(t, ["--check-entry", ...operands], script);
    assert.equal(entry.status, 0, entry.stderr);
    assert.deepEqual(JSON.parse(entry.stdout), [["--experimental-vm-modules"], operands]);
  }
  assert.ok(!existsSync(log) && !existsSync(marker));
});

test("--check-entry checks a named or saved entry without running it, writing files or needing a worker", (t) => {
  const cwd = tempDir(t);
  const file = join(cwd, "report.ts");
  const spec = "./report.ts#report";
  // Evaluation would leave a file and then throw.
  const source = `process.getBuiltinModule("node:fs").writeFileSync("loaded", "");
export const report = (row: { units: number }) => row.units * 125;
throw new Error("${canary}");
`;
  const check = (status, ...args) => {
    const child = spawnSync(process.execPath, [command, "--check-entry", ...args], {
      cwd, env: {}, encoding: "utf8", timeout: 10_000,
    });
    assert.equal(child.status, status, child.stderr);
    assert.ok(!(child.stdout + child.stderr).includes(canary));
    if (status) assert.equal(child.stdout, "");
    return status ? child.stderr : child.stdout;
  };
  writeFileSync(file, source);
  assert.match(check(0, spec), /Static ESM link passed/);
  assert.match(check(1), /job\.json/);
  assert.match(check(1, "./report.ts#missing"), /selected export/);
  assert.match(check(1, `./${canary}.ts#report`), /Use the original/);
  assert.deepEqual(readdirSync(cwd), ["report.ts"]);

  mkdirSync(join(cwd, "first-job"));
  writeFileSync(join(cwd, "first-job", "job.json"), JSON.stringify({ spec, sha256: hash("sha256", source) }));
  assert.match(check(0), /Static ESM link passed/);
  writeFileSync(file, `import "${canary}";\n${source}`);
  assert.match(check(1), /differs/);
  assert.match(check(1, spec), /package or alias/);
  assert.deepEqual(readdirSync(cwd).sort(), ["first-job", "report.ts"]);
  assert.deepEqual(readdirSync(join(cwd, "first-job")), ["job.json"]);
});

test("--check-inline-answer checks only a complete saved answer without printing it", t => {
  function check(input, problem) {
    const child = run(t, ["--check-inline-answer"], command, tmpdir(), input);
    assert.equal(child.status, problem ? 1 : 0, child.stderr);
    if (problem) {
      assert.equal(child.stdout, "");
      assert.match(child.stderr, problem);
    } else {
      assert.deepEqual(JSON.parse(child.stdout), { mode: "inline-only", inlineBytes: Buffer.byteLength(input) - 1 });
    }
  }
  check("false\n");
  check(JSON.stringify({ report: { artifactId: canary } }) + "\n");
  check("null\n", /null/);
  check(JSON.stringify({ artifactId: canary }) + "\n", /artifactId/);
  check("", /result-checked/);
  check("12", /result-checked/); // Truncated pipe that still looks like a number.
  check('{"id":1,"id":2}\n', /result-checked/);
  check(Buffer.from([34, 255, 34, 10]), /result-checked/); // Invalid UTF-8 inside a string.
  check('"' + "é".repeat(32767) + '"\n');
  check('"' + "é".repeat(32767) + 'x"\n', /64 KiB/);
});

test("--plan-stage and --stage-job select the same queue for a shared ID and input", t => {
  const cwd = tempDir(t);
  const input = '{ "units": 4.0 }\r\n'; // Reformatting this JSON would change the saved bytes.
  const run = (args, status = 0, bytes = input) => {
    const child = spawnSync(process.execPath, args, {
      cwd, env: {}, input: bytes, encoding: "utf8", timeout: 15_000,
    });
    assert.equal(child.status, status, child.stderr);
    return status ? child.stderr : child.stdout;
  };
  function finish(label, factor) {
    const name = label ? ["--name", label, "--separate-state"] : [];
    const worker = label ? "first-job-v2/worker.mjs" : "first-job/worker.mjs";
    const file = label ? "./updated.ts" : "./initial.ts";
    writeFileSync(join(cwd, file), `export const price = ({units}: {units: number}) => units * ${factor};`);
    const setup = run([command, "--init", "--from", file + "#price", ...name]);
    const selector = label ? " --name " + label : "";
    const preview = "primitive-first-worker --plan-stage demo-1 measure" + selector +
      " --timeout-seconds 120 < sample.json";
    assert.ok(setup.includes(preview + "\n"));
    const beforeStage = setup.slice(setup.indexOf(preview), setup.indexOf("primitive-first-worker --stage-job"));
    assert.match(beforeStage, /approv/i);
    for (const flag of ["--stage-job", "--check-stage"]) {
      const line = setup.split("\n").find(line => line.includes("primitive-first-worker " + flag));
      assert.ok(line.includes('demo-1 measure "') && line.includes('/review"' + selector + " --timeout-seconds 120"));
    }
    const checked = run([command, "--check-entry", ...name.slice(0, 2)]);
    assert.ok(checked.includes(hash("sha256", readFileSync(join(cwd, file)))));
    if (label) run([worker, "prepare-state"]);
    run([worker, "request", "order-1"]);
    return JSON.parse(run([worker, "work-checked", "order-1"])).sha256;
  }
  const original = finish("", 5);
  const updated = finish("v2", 9);
  assert.notEqual(original, updated);
  const queues = () => ["first-job/requests.sqlite", "first-job-v2/state/requests.sqlite"]
    .map(path => readFileSync(join(cwd, path)));
  const before = queues();
  const plan = [command, "--plan-stage", "order-1", "measure"];
  const timeout = ["--timeout-seconds", "120"];
  assert.match(run([...plan, "--name", "missing"], 1), /first-job-missing/);
  const defaultPlan = JSON.parse(run([...plan, ...timeout]));
  const namedPlan = JSON.parse(run([...plan, "--name", "v2", ...timeout]));
  const digest = (preview, path) => preview.files.find(file => file.path === path).sha256;
  assert.equal(digest(defaultPlan, "jobs/calculation.ts"), hash("sha256", readFileSync(join(cwd, "initial.ts"))));
  assert.equal(digest(namedPlan, "jobs/calculation.ts"), hash("sha256", readFileSync(join(cwd, "updated.ts"))));
  assert.equal(namedPlan.timeoutSeconds, 120);

  const stage = [command, "--stage-job", "order-1", "measure", "review", "--name"];
  assert.match(run([...stage, "missing"], 1), /first-job-missing/);
  assert.match(run([...stage, "v2"], 1, input + "\n"), /Confirm a completed request in first-job-v2/);
  assert.ok(!existsSync(join(cwd, "review")));
  assert.match(run([...stage, "v2", ...timeout]), /locally from first-job-v2\//);
  const comparison = readFileSync(join(cwd, "review/comparison.json"));
  assert.equal(digest(namedPlan, "comparison.json"), hash("sha256", comparison));
  const proof = JSON.parse(comparison);
  assert.equal(proof.inputSha256, hash("sha256", input));
  assert.equal(proof.resultSha256, updated);
  assert.deepEqual(readFileSync(join(cwd, "review/jobs/calculation.ts")), readFileSync(join(cwd, "updated.ts")));
  assert.equal(JSON.parse(run([command, "--compare-job", "review", ...timeout])).matchesSavedResult, true);
  assert.deepEqual(queues(), before);
});

test("--stage-job refuses a linked app worker", { skip: process.platform === "win32" }, (t) => {
  const cwd = tempDir(t);
  const outside = tempDir(t);
  for (const file of ["job.json", "check-job-input.mjs", "worker.mjs"]) writeFileSync(join(outside, file), "");
  symlinkSync(outside, join(cwd, "first-job"));
  const child = spawnSync(process.execPath, [command, "--stage-job", "one", "quote", "out"], {
    cwd, env: {}, input: "{}", encoding: "utf8", timeout: 10_000,
  });
  assert.equal(child.status, 1);
  assert.match(child.stderr, /trusted app root/);
  assert.deepEqual(readdirSync(cwd), ["first-job"]);
});

for (const separate of [false, true]) {
  test("a saved job reaches both offline previews" + (separate ? " with separate state" : ""), (t) => {
    const cwd = realpathSync(tempDir(t));
    const sample = '{"units":3}';
    const invoke = (args, status = 0, input = sample) => {
      const child = spawnSync(process.execPath, args, {
        cwd, input, encoding: "utf8", timeout: 15_000,
        env: { npm_lifecycle_event: "npx", INIT_CWD: cwd },
      });
      assert.equal(child.status, status, child.stderr);
      if (status) assert.equal(child.stdout, "");
      return status ? child.stderr : child.stdout;
    };
    // Mark an accidental load without adding a static import to this single-file job.
    writeFileSync(join(cwd, "report.ts"), `process.getBuiltinModule("node:fs").writeFileSync(new URL("./loaded", import.meta.url), "");
export const report = (row: { units: number }) => row.units * 125;
`);
    const stage = [command, "--stage-job", "one", "quote", "trial files"];
    const compare = [command, "--compare-job", "trial files"];
    const check = [command, "--check-preview", "trial files", "local.json", "preview.json"];
    const worker = "first-job/worker.mjs";
    const dir = join(cwd, "trial files");
    const db = join(cwd, "first-job", separate ? "state" : "", "requests.sqlite");
    assert.match(invoke(stage, 1), /trusted app root/);
    invoke([command, "--init", "--from", "./report.ts#report", ...(separate ? ["--separate-state"] : [])]);
    if (separate) invoke([worker, "prepare-state"]);
    invoke([worker, "request", "one"]);
    assert.match(invoke(stage, 1), /Confirm a completed request/);
    invoke([worker, "work-next", "--id", "one"]);
    rmSync(join(cwd, "loaded"));
    const saved = readFileSync(db);
    assert.match(invoke(stage, 1, sample + "\n"), /Confirm a completed request/);
    assert.equal(existsSync(dir), false);
    assert.match(invoke(stage), /Staged jobs\/quote.ts locally/);
    assert.match(invoke(stage, 1), /unused output path/);
    assert.equal(existsSync(join(cwd, "loaded")), false);
    invoke(compare, 1, sample + "\n");

    const proof = JSON.parse(readFileSync(join(dir, "comparison.json")));
    const files = ["quote.ts", "quote.json", "calculation.ts"].map((name, i) => ({
      file: "jobs/" + name, bytes: statSync(join(dir, "jobs", name)).size,
      digest: [proof.entrySha256, proof.manifestSha256, proof.sourceSha256][i],
    }));
    const record = {
      schemaVersion: 1, status: "preview", mode: "offline", backend: "local-process",
      name: "quote", entry: "jobs/quote.ts", timeoutSeconds: 30, maxAttempts: 1,
      files, bytes: 500, digest: "a".repeat(64), bodyHash: "b".repeat(64),
      priceRevision: "test", reservedSeconds: 90, maxCreditMicroUsd: 9000, maxIncrementalMicroUsd: 0,
    };
    for (const [file, operation] of [["local.json", "validate"], ["preview.json", "deploy"]]) {
      writeFileSync(join(cwd, file), JSON.stringify({ ...record, operation }));
    }
    assert.match(invoke(check), /Both offline previews match/);
    const limit = [...check, "--max-credit-micro-usd"];
    assert.match(invoke([...limit, "9000"]), /within your limit of 9000/);
    assert.match(invoke([...limit, "8999"], 1), /exceeds --max-credit-micro-usd/);
    assert.match(invoke([...limit, "9e3"], 2), /nonnegative whole number/);
    writeFileSync(join(cwd, "preview.json"), "{}");
    assert.match(invoke(check, 1), /Preview check failed/);
    const loaded = join(dir, "jobs", "loaded");
    assert.equal(existsSync(loaded), false);
    assert.deepEqual(JSON.parse(invoke(compare)), { mode: "local", matchesSavedResult: true, job: "quote" });
    assert.equal(existsSync(loaded), true);
    assert.deepEqual(readFileSync(db), saved);
  });
}

test("--init --example previews and queues an editable report in a private project", (t) => {
  const cwd = tempDir(t);
  const invoke = (dir, args, input) => {
    const child = spawnSync(process.execPath, args, { cwd: dir, input, env: {}, encoding: "utf8", timeout: 10_000 });
    assert.equal(child.status, 0, child.stderr);
    return child.stdout;
  };
  const setup = invoke(cwd, [command, "--init", "--example"]);
  assert.match(setup, /--stage-job inside invoice-worker with the same ID and sample.json/);
  assert.match(setup, /cd \.\/invoice-worker[\s\S]*preview < sample.json[\s\S]*request demo-1[\s\S]*confirm demo-1[\s\S]*work-checked demo-1[\s\S]*result-checked demo-1[\s\S]*route\.mjs[\s\S]*route\.md[\s\S]*node --test route\.test\.mjs/);
  assert.match(setup, /invoice-worker\/openapi\.json[\s\S]*confirmInvoice[\s\S]*getInvoice/);
  assert.deepEqual(readdirSync(cwd), ["invoice-worker"]);
  const app = join(cwd, "invoice-worker");
  assert.deepEqual(readdirSync(app).sort(), [
    "first-job", "openapi.json", "report.mts", "route.d.mts", "route.md", "route.mjs", "route.test.mjs", "sample.json",
  ]);
  // The package verifier runs route.test.mjs. Here, check only the copies.
  for (const name of ["openapi.json", "route.mjs", "route.d.mts", "route.test.mjs", "route.md"]) {
    const folder = name === "openapi.json" ? "./invoice-openapi/" : "./invoice-job/";
    const source = name === "route.test.mjs" ? name + ".template" : name;
    assert.deepEqual(readFileSync(join(app, name)), readFileSync(new URL(folder + source, import.meta.url)));
    if (process.platform !== "win32") assert.equal(statSync(join(app, name)).mode & 0o777, 0o600);
  }
  const worker = "first-job/worker.mjs";
  const sample = readFileSync(join(app, "sample.json"));
  const db = join(app, "first-job", "requests.sqlite");
  const guide = readFileSync(join(app, "first-job", "README.md"), "utf8");
  assert.ok(guide.includes("inside `invoice-worker/`"));
  assert.ok(guide.includes("`./invoice-worker/first-job/client.mjs`"));
  assert.doesNotMatch(guide, /app package that owns|From the parent directory/);
  assert.match(guide, /import\("\.\/report\.mts"\)/);
  assert.equal(existsSync(db), false);
  const preview = invoke(app, [worker, "preview"], sample);
  assert.equal(preview, '{"count":3,"total":250}\n');
  assert.equal(existsSync(db), false);
  assert.deepEqual(JSON.parse(invoke(app, [worker, "request", "demo-1"], sample)),
    { id: "demo-1", status: "pending" });
  assert.equal(JSON.parse(invoke(app, [worker, "work-next"])).id, "demo-1");
  assert.equal(invoke(app, [worker, "result", "demo-1"]), preview);

  const saved = readFileSync(db);
  const staged = invoke(app, [command, "--stage-job", "demo-1", "measure", "review"], sample);
  assert.match(staged, /original array for --compare-job/);
  const compared = invoke(app, [command, "--compare-job", "review"], sample);
  assert.deepEqual(JSON.parse(compared), { mode: "local", matchesSavedResult: true, job: "measure" });
  assert.deepEqual(readFileSync(db), saved);

  const entry = join(app, "report.mts");
  writeFileSync(entry, "export const buildReport = (amounts: number[]) => amounts.length;\n");
  invoke(app, [command, "--init", "--from", "./report.mts#buildReport", "--name", "v2"]);
  assert.equal(invoke(app, ["first-job-v2/worker.mjs", "preview"], sample), "3\n");
  assert.equal(invoke(app, [worker, "result", "demo-1"]), preview);
});

test("--example needs exactly --init --example and refuses occupied destinations", (t) => {
  const cwd = tempDir(t);
  const path = join(cwd, "invoice-worker");
  const cli = (...args) => spawnSync(process.execPath, [command, ...args], {
    cwd, env: {}, encoding: "utf8", timeout: 10_000,
  });
  for (const args of [["--example"], ["--init", "--example", "--name", "v2"],
    ["--init", "--example", "--from", "./report.mts#buildReport"]]) {
    assert.equal(cli(...args).status, 2);
  }
  assert.deepEqual(readdirSync(cwd), []);
  writeFileSync(path, "existing");
  assert.equal(cli("--init", "--example").status, 1);
  assert.equal(readFileSync(path, "utf8"), "existing");
  rmSync(path);
  mkdirSync(path);
  const occupied = cli("--init", "--example");
  assert.equal(occupied.status, 1);
  assert.match(occupied.stderr, /separate queue.*confirm.*same ID and input bytes/);
  assert.deepEqual(readdirSync(path), []);
  const contract = join(path, "openapi.json");
  writeFileSync(contract, "my contract");
  assert.equal(cli("--init", "--example").status, 1);
  assert.equal(readFileSync(contract, "utf8"), "my contract");
});

test("--init --example refuses live and dangling links", { skip: process.platform === "win32" }, (t) => {
  const outside = tempDir(t);
  for (const target of [outside, join(outside, "missing")]) {
    const cwd = tempDir(t);
    symlinkSync(target, join(cwd, "invoice-worker"));
    const result = spawnSync(process.execPath, [command, "--init", "--example"], { cwd, env: {}, timeout: 10_000 });
    assert.equal(result.status, 1);
    assert.deepEqual(readdirSync(outside), []);
  }
});

for (const separate of [false, true]) {
  test("--init --forecast takes one request from save to local comparison" + (separate ? " with separate state" : ""), (t) => {
    const cwd = tempDir(t);
    const app = join(cwd, "forecast-worker");
    const invoke = (dir, args, { input, status = 0 } = {}) => {
      const child = spawnSync(process.execPath, args, { cwd: dir, input, env: {}, encoding: "utf8", timeout: 40_000 });
      assert.equal(child.status, status, child.stderr);
      return status ? child.stderr : child.stdout;
    };
    const setup = invoke(cwd, [command, "--init", "--forecast", ...(separate ? ["--separate-state"] : [])]);
    assert.deepEqual(readdirSync(cwd), ["forecast-worker"]);
    assert.deepEqual(readdirSync(app).sort(), ["first-job", "forecast.ts", "package.json", "route-demo.mjs", "sample.json"]);
    for (const [name, asset] of [["forecast.ts", "forecast.ts"], ["sample.json", "forecast-sample.json"], ["route-demo.mjs", "forecast-http.mjs.template"]]) {
      assert.deepEqual(readFileSync(join(app, name)), readFileSync(new URL("./bring-a-job/" + asset, import.meta.url)));
    }
    assert.deepEqual(JSON.parse(readFileSync(join(app, "package.json"), "utf8")), { private: true, type: "module" });
    if (process.platform !== "win32") {
      assert.equal(statSync(app).mode & 0o777, 0o700);
      for (const name of ["forecast.ts", "package.json", "route-demo.mjs", "sample.json"]) {
        assert.equal(statSync(join(app, name)).mode & 0o777, 0o600);
      }
    }
    const job = JSON.parse(readFileSync(join(app, "first-job", "job.json"), "utf8"));
    assert.equal(job.spec, "./forecast.ts#forecast");
    assert.equal(job.state, separate ? "separate" : undefined);
    assert.match(readFileSync(join(app, "first-job", ".gitignore"), "utf8"), /^\*\.sqlite\*$/m);
    const db = join(app, "first-job", separate ? "state" : "", "requests.sqlite");
    assert.equal(existsSync(db), false);

    const guide = readFileSync(join(app, "first-job", "README.md"), "utf8");
    const path = /request demo-1 < sample\.json[\s\S]*(?:work-next --id|work-checked) demo-1[\s\S]*--stage-job demo-1 measure review < sample\.json[\s\S]*--check-stage demo-1 measure review < sample\.json[\s\S]*review all three files before comparing[\s\S]*--compare-job review < sample\.json/;
    for (const text of [setup, guide]) {
      assert.match(text, path);
      assert.match(text, /route-demo-1.*node route-demo\.mjs read[\s\S]*skip setup and saving[\s\S]*worker\.mjs request demo-1/);
      assert.match(text, /work-checked demo-1(?: --timeout-ms \d+)? < sample\.json[\s\S]*result-checked demo-1 < sample\.json/);
      assert.doesNotMatch(text, /first-worker@/);
      const prepare = text.indexOf("worker.mjs prepare-state");
      assert.equal(prepare !== -1, separate);
      assert.ok(prepare < text.indexOf("request demo-1"));
    }
    assert.match(guide, /import\("\.\/forecast\.ts"\)/);
    assert.match(guide, /typeof job\?\.forecast !== "function"/);
    assert.doesNotMatch(guide, /buildReport|src\/report|app package that owns|From the parent directory|same parent directory|Repeat the request/);
    assert.equal(guide.includes("--name v2 --separate-state"), separate);

    const worker = "first-job/worker.mjs";
    const input = readFileSync(join(app, "sample.json"));
    if (separate) {
      assert.match(invoke(app, [worker, "request", "demo-1"], { input, status: 1 }), /No prepared queue/);
      invoke(app, [worker, "prepare-state"]);
    }
    assert.deepEqual(JSON.parse(invoke(app, [worker, "request", "demo-1"], { input })), { id: "demo-1", status: "pending" });
    assert.equal(existsSync(db), true);
    const output = join(cwd, "review");
    const stage = [command, "--stage-job", "demo-1", "measure", output];
    assert.match(invoke(app, stage, { input, status: 1 }), /Confirm a completed request/);
    assert.equal(existsSync(output), false);
    const receipt = JSON.parse(invoke(app, [worker, "work-next", "--id", "demo-1"]));
    assert.equal(receipt.id, "demo-1");
    assert.equal(receipt.status, "succeeded");
    assert.deepEqual(JSON.parse(invoke(app, [worker, "summary"])), { pending: 0, completed: 1 });

    invoke(app, stage, { input });
    assert.match(invoke(app, stage, { input, status: 1 }), /unused output path/);
    assert.deepEqual(readdirSync(join(output, "jobs")).sort(), ["calculation.ts", "measure.json", "measure.ts"]);
    assert.deepEqual(readFileSync(join(output, "jobs", "calculation.ts")), readFileSync(join(app, "forecast.ts")));
    assert.deepEqual(JSON.parse(invoke(app, [command, "--compare-job", output], { input })),
      { mode: "local", matchesSavedResult: true, job: "measure" });
  });
}

for (const [flag, app, expected] of [
  ["--example", "invoice-worker", '"total":250'],
  ["--forecast", "forecast-worker", '"matchesSavedResult":true'],
]) {
  for (const separate of [false, true]) {
    test(`--init ${flag} blocks each run from the parent in a fresh shell${separate ? " with separate state" : ""}`,
      { skip: process.platform === "win32" }, (t) => {
      const cwd = realpathSync(tempDir(t));
      const bin = tempDir(t);
      // A bare cd can enter a different project via CDPATH.
      mkdirSync(join(bin, app));
      symlinkSync(process.execPath, join(bin, "node"));
      writeFileSync(join(bin, "primitive-first-worker"), '#!/bin/sh\nexec node "$CLI" "$@"\n', { mode: 0o755 });
      const sh = (script) => {
        const child = spawnSync("/bin/sh", ["-c", script], {
          cwd, encoding: "utf8", timeout: 40_000,
          env: { PATH: `${bin}:/usr/bin:/bin`, CDPATH: bin, CLI: command, TMPDIR: tmpdir() },
        });
        assert.equal(child.status, 0, child.stderr);
        return child.stdout;
      };
      // An unrelated parent worker that leaves a marker if any block runs it.
      mkdirSync(join(cwd, "first-job"));
      writeFileSync(join(cwd, "first-job", "worker.mjs"), `import { writeFileSync } from "node:fs";
writeFileSync(new URL("./ran", import.meta.url), "");
`);
      writeFileSync(join(cwd, "sample.json"), '"decoy"\n');

      const setup = sh(`primitive-first-worker --init ${flag}${separate ? " --separate-state" : ""}`);
      const pattern = /^ +\(cd [\s\S]*?\)$/gm;
      const blocks = setup.match(pattern);
      assert.doesNotMatch(setup.replace(pattern, ""), /^ +\S/m); // No block relies on an earlier cd.
      assert.equal(setup.split("prepare-state").length - 1, separate ? 1 : 0);
      assert.ok(blocks?.length && setup.includes("Stop and review"));
      assert.ok(setup.indexOf("Stop and review") < setup.indexOf(blocks[0]));

      // The package verifier runs route.test.mjs. Run every other block here.
      const outputs = blocks.filter((block) => !block.includes("--test")).map((block) => sh(`${block} && pwd`));
      assert.deepEqual([...setup.matchAll(/worker\.mjs (\S+) demo-1 < sample\.json/g)].map(m => m[1]),
        ["request", "confirm", "work-checked", "result-checked"]);
      assert.doesNotMatch(setup, /work-next --id demo-1|worker\.mjs result demo-1/);
      const offset = separate ? 1 : 0;
      assert.equal(outputs.length, (flag === "--example" ? 4 : 7) + offset);
      if (flag === "--forecast") assert.match(outputs[offset + 5], /^Match\. All 5 files/);
      const reply = index => JSON.parse(outputs[offset + index].split("\n")[0]);
      assert.deepEqual(reply(1), { id: "demo-1", status: "pending" });
      assert.equal(reply(2).status, "succeeded");
      if (flag === "--example") {
        assert.deepEqual(
          readFileSync(join(cwd, app, "route.d.mts")),
          readFileSync(new URL("./invoice-job/route.d.mts", import.meta.url)),
        );
      }
      for (const output of outputs) assert.ok(output.endsWith(cwd + "\n"));
      assert.ok(outputs.at(-1).includes(expected));
      assert.deepEqual(readdirSync(join(cwd, "first-job")), ["worker.mjs"]);
      assert.deepEqual(readdirSync(cwd).sort(), ["first-job", app, "sample.json"].sort());
    });
  }
}

test("--init --forecast never runs code during setup and needs all three assets before writing", (t) => {
  const { script, log, marker } = withHostedMock(t);
  const dir = dirname(script);
  const loaded = join(dir, "loaded");
  for (const file of ["function-worker.mjs", "first-job.md"]) {
    copyFileSync(new URL("./" + file, import.meta.url), join(dir, file));
  }
  mkdirSync(join(dir, "own-function"));
  mkdirSync(join(dir, "bring-a-job"));
  // Setup only copies these files, so placeholders are enough.
  for (const file of ["own-function/serve.mjs", "function-client.mjs", "function-client.d.mts", "function-save-text.mjs",
    "function-route.mjs.template", "function-route.d.mts", "../LICENSE"]) {
    writeFileSync(join(dir, file), "placeholder");
  }
  const assets = {
    "forecast-http.mjs.template": 'throw new Error("must not load demo")',
    "forecast.ts": `import { writeFileSync } from "node:fs";
writeFileSync(${JSON.stringify(loaded)}, "");
export const forecast = (row: { seed: number }) => row.seed;
`,
    "forecast-sample.json": '{"seed":1}\n',
  };
  const install = (cwd) => spawnSync(process.execPath, [script, "--init", "--forecast"], {
    cwd, env: {}, encoding: "utf8", timeout: 10_000,
  });
  for (const missing of Object.keys(assets)) {
    for (const [name, data] of Object.entries(assets)) writeFileSync(join(dir, "bring-a-job", name), data);
    rmSync(join(dir, "bring-a-job", missing));
    const cwd = tempDir(t);
    const result = install(cwd);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /^Could not create the starter\./);
    assert.deepEqual(readdirSync(cwd), []);
  }
  for (const [name, data] of Object.entries(assets)) writeFileSync(join(dir, "bring-a-job", name), data);
  const cwd = tempDir(t);
  const result = install(cwd);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(readdirSync(cwd), ["forecast-worker"]);
  for (const path of [loaded, log, marker]) assert.equal(existsSync(path), false);
});

test("--forecast rejects other options and leaves occupied destinations alone", (t) => {
  const cwd = tempDir(t);
  const path = join(cwd, "forecast-worker");
  const cli = (...args) => spawnSync(process.execPath, [command, ...args], {
    cwd, env: {}, encoding: "utf8", timeout: 10_000,
  });
  for (const args of [["--forecast"], ["--init", "--forecast", "--name", "v2"], ["--init", "--forecast", "--example"],
    ["--init", "--forecast", "--from", "./forecast.ts#forecast"], ["--init", "--separate-state", "--forecast"],
    ["--init", "--forecast", "--separate-state", "--separate-state"]]) {
    const result = cli(...args);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /^Unexpected arguments/);
  }
  assert.deepEqual(readdirSync(cwd), []);
  const refuse = () => {
    const result = cli("--init", "--forecast");
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /forecast-worker already exists.*separate queue.*confirm.*same ID and input bytes/);
  };
  writeFileSync(path, "existing");
  refuse();
  assert.equal(readFileSync(path, "utf8"), "existing");
  rmSync(path);
  mkdirSync(path);
  refuse();
  assert.deepEqual(readdirSync(path), []);
});

test("--init --forecast and --postgres refuse live and dangling links", { skip: process.platform === "win32" }, (t) => {
  const outside = tempDir(t);
  for (const target of [outside, join(outside, "missing")]) {
    for (const [name, ...extra] of [["forecast"], ["postgres"], ["postgres", "--tanstack"], ["postgres", "--nextjs"]]) {
      const cwd = tempDir(t);
      symlinkSync(target, join(cwd, name + "-worker"));
      const result = spawnSync(process.execPath, [command, "--init", "--" + name, ...extra], { cwd, env: {}, timeout: 10_000 });
      assert.equal(result.status, 1);
      assert.deepEqual(readdirSync(outside), []);
    }
  }
});

test("--init --postgres copies a standalone report with a route test that needs no install", (t) => {
  const cwd = tempDir(t);
  const root = join(cwd, "postgres-worker");
  const invoke = (...args) => spawnSync(process.execPath, args, { cwd, env: {}, encoding: "utf8", timeout: 10_000 });
  const result = invoke(command, "--init", "--postgres");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /node --test postgres-worker\/server\/route\.test\.mjs/);
  assert.match(result.stdout, /postgres-worker\/server\/README\.md[\s\S]*disposable local PostgreSQL 17/);
  assert.match(result.stdout, /work-closed-month after confirming/);
  assert.match(readFileSync(join(root, "server", "demo.mjs"), "utf8"), /work-closed-month/);
  assert.deepEqual(readdirSync(cwd), ["postgres-worker"]);
  assert.deepEqual(readdirSync(root).sort(), ["LICENSE", "check-job-input.mjs", "package.json", "server"]);
  assert.deepEqual(JSON.parse(readFileSync(join(root, "package.json"))), {
    name: "primitive-postgres-worker", private: true,
    engines: { node: ">=24.24.0 <25 || >=26.15.1 <27" }, dependencies: { pg: "8.23.1" },
  });
  const server = readdirSync(join(root, "server")).sort();
  const service = ["SERVICE.md", "service.mjs"];
  assert.deepEqual(server, [
    "README.md", "demo-orders.sql", "demo.mjs", "input.d.mts", "input.mjs", "queue.d.mts", "queue.mjs",
    "report.mts", "route.d.mts", "route.md", "route.mjs", "route.test.mjs", "schema.sql", ...service,
  ].sort());
  for (const name of server) {
    const source = service.includes(name) ? "./postgres-service/" : "./postgres-worker/";
    assert.deepEqual(readFileSync(join(root, "server", name)), readFileSync(new URL(source + name, import.meta.url)));
  }
  const check = invoke("--test", "postgres-worker/server/route.test.mjs");
  assert.equal(check.status, 0, check.stderr + check.stdout);
  writeFileSync(join(root, "package.json"), "my edits");
  assert.equal(invoke(command, "--init", "--postgres").status, 1);
  assert.equal(readFileSync(join(root, "package.json"), "utf8"), "my edits");
});

test("--init --postgres rejects mixed options and missing assets before writing", (t) => {
  const { script, marker } = withStandIn(t);
  for (const args of [["--postgres"], ["--init", "--postgres", "--separate-state"],
    ["--init", "--postgres", "--forecast"], ["--init", "--postgres", "--name", "v2"]]) {
    assert.equal(run(t, args, script).status, 2);
  }
  assert.equal(run(t, ["--init", "--postgres"], script).status, 1);
  assert.equal(existsSync(marker), false);
});

const tanstackInit = ["--init", "--postgres", "--tanstack"];
const nextjsInit = ["--init", "--postgres", "--nextjs"];
const fitInit = [...nextjsInit, "--fit-app"];
const initIn = (cwd, args, script = command) => spawnSync(process.execPath, [script, ...args], {
  cwd, env: {}, encoding: "utf8", timeout: 10_000,
});

// Map each file under a directory to its bytes.
function contents(dir) {
  return new Map(readdirSync(dir, { recursive: true }).sort()
    .filter(name => statSync(join(dir, name)).isFile())
    .map(name => [name, readFileSync(join(dir, name))]));
}

test("--plan-function matches the files setup writes without loading the app", (t) => {
  const cwd = tempDir(t);
  const spec = "./src/report.mts#buildReport";
  const source = `import "./sentinel.mts";\nexport const buildReport = () => "${canary}";\n`;
  mkdirSync(join(cwd, "src"));
  writeFileSync(join(cwd, "src/report.mts"), source);
  writeFileSync(join(cwd, "src/sentinel.mts"), `import { writeFileSync } from "node:fs";
writeFileSync(new URL("./loaded", import.meta.url), "");
`);
  const before = contents(cwd);
  const result = initIn(cwd, ["--plan-function", spec]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, "");
  assert.ok(!result.stdout.includes(canary) && !result.stdout.includes(basename(cwd)));
  assert.deepEqual(contents(cwd), before);
  assert.deepEqual(readdirSync(cwd), ["src"]);

  const plan = JSON.parse(result.stdout);
  const setup = initIn(cwd, plan.argv);
  assert.equal(setup.status, 0, setup.stderr);
  assert.match(setup.stdout, /--check-function-setup[\s\S]*check-module/);
  const files = [...contents(join(cwd, "first-job"))].map(([name, data]) =>
    ({ path: "first-job/" + name, bytes: data.length, sha256: hash("sha256", data) }));
  plan.files.sort((a, b) => a.path < b.path ? -1 : 1);
  assert.deepEqual(plan, {
    schemaVersion: 1, stop: true, setupAuthorized: false,
    entrySha256: hash("sha256", source), files, argv: ["--init", "--from", spec],
  });
  assert.equal(existsSync(join(cwd, "src/loaded")), false);
});

test("--plan-function refuses extras, unsafe entries and occupied output without changes", (t) => {
  const cwd = tempDir(t);
  const output = join(cwd, "first-job");
  const plan = ["--plan-function", "./report.mts#report"];
  writeFileSync(join(cwd, "report.mts"), "export const report = () => 1;");
  const refuse = (status, args, message) => {
    const before = readdirSync(cwd, { recursive: true });
    const result = initIn(cwd, args);
    assert.equal(result.status, status, args.join(" "));
    assert.equal(result.stdout, "");
    assert.match(result.stderr, message);
    assert.ok(!result.stderr.includes(cwd));
    assert.deepEqual(readdirSync(cwd, { recursive: true }), before);
  };
  for (const args of [["--plan-function"], ["--plan-function", "--init"], ["--init", ...plan],
    [...plan, "--name", "v2"], [...plan, "--separate-state"], [...plan, canary]]) {
    refuse(2, args, /^Unexpected arguments/);
  }
  for (const spec of ["./report.mts", "../report.mts#report", "./report.mts#bad-name", "./missing.mts#report",
    join(cwd, "report.mts") + "#report"]) {
    refuse(1, ["--plan-function", spec], /^Could not plan first-job/);
  }
  mkdirSync(output);
  writeFileSync(join(output, "job.json"), "keep");
  refuse(1, plan, /^first-job already exists/);
  assert.equal(readFileSync(join(output, "job.json"), "utf8"), "keep");
  if (process.platform === "win32") return;
  rmSync(output, { recursive: true });
  symlinkSync("missing", output);
  refuse(1, plan, /^first-job already exists/);
});

const setupSpec = "./report.mts#report";
const checkSetup = ["--check-function-setup", setupSpec];
const sentinel = 'import { writeFileSync } from "node:fs";\nwriteFileSync(new URL("./loaded", import.meta.url), "");\n';

// Create a fresh first-job for an entry that leaves a file if anything loads it.
function freshSetup(t) {
  const cwd = tempDir(t);
  writeFileSync(join(cwd, "report.mts"), sentinel + "export const report = () => 1;\n");
  const plan = initIn(cwd, ["--plan-function", setupSpec]);
  assert.equal(plan.status, 0, plan.stderr);
  const setup = initIn(cwd, JSON.parse(plan.stdout).argv);
  assert.equal(setup.status, 0, setup.stderr);
  return { cwd, job: join(cwd, "first-job"), plan: plan.stdout };
}

const verifyNew = (cwd, input, spec = setupSpec) =>
  spawnSync(process.execPath, [command, checkSetup[0], spec], {
    cwd, env: {}, encoding: "utf8", timeout: 10_000, input,
  });

test("--check-function-setup needs the exact plan and refuses a change to both source and worker", (t) => {
  const { cwd, job, plan } = freshSetup(t);
  const before = contents(cwd);
  const match = verifyNew(cwd, plan);
  assert.equal(match.status, 0, match.stderr);
  assert.equal(match.stderr, "");
  assert.deepEqual(JSON.parse(match.stdout), {
    schemaVersion: 1, stop: true, setupAuthorized: false, planMatches: true, checkedFiles: 12,
  });
  for (const input of ["", plan.trim(), plan + "\n", plan + canary, plan + "x".repeat(33000),
    plan.replace("./report.mts", "../" + canary + ".mts")]) {
    const result = verifyNew(cwd, input);
    assert.equal(result.status, 1, result.stderr);
    assert.equal(result.stdout, "");
    assert.ok(!result.stderr.includes(canary));
  }
  assert.deepEqual(contents(cwd), before);
  // A fresh render alone would accept this. The saved plan still disagrees.
  const source = sentinel + "export const report = () => 2;\n";
  writeFileSync(join(cwd, "report.mts"), source);
  writeFileSync(join(job, "job.json"), JSON.stringify({ spec: setupSpec, sha256: hash("sha256", source) }, null, 2) + "\n");
  const changed = verifyNew(cwd, plan);
  assert.equal(changed.status, 1);
  assert.equal(changed.stdout, "");
  assert.equal(existsSync(join(cwd, "loaded")), false);
});

test("--check-function-setup matches a multi-block entry with a partial final block", (t) => {
  const cwd = tempDir(t);
  const source = sentinel + "export const report = () => 2;\n//" + "x".repeat(300_000);
  writeFileSync(join(cwd, "report.mts"), source);
  const plan = initIn(cwd, ["--plan-function", setupSpec]);
  assert.equal(plan.status, 0, plan.stderr);
  assert.equal(JSON.parse(plan.stdout).entrySha256, hash("sha256", source));
  assert.equal(initIn(cwd, JSON.parse(plan.stdout).argv).status, 0);
  assert.equal(verifyNew(cwd, plan.stdout).status, 0);
  assert.equal(existsSync(join(cwd, "loaded")), false);
});

test("--check-function-setup refuses any difference without output, changes or running code", (t) => {
  const edit = (path, change) => writeFileSync(path, change(readFileSync(path)));
  const cases = {
    "modified source": ({ cwd }) => edit(join(cwd, "report.mts"), data => data + `// ${canary}\n`),
    "saved queue": ({ job }) => writeFileSync(join(job, "requests.sqlite"), canary),
    "extra folder": ({ job }) => mkdirSync(join(job, canary)),
    "missing file": ({ job }) => rmSync(join(job, "LICENSE")),
    "missing folder": ({ job }) => rmSync(job, { recursive: true }),
    "edited worker": ({ job }) => edit(join(job, "worker.mjs"), data => sentinel + data),
    "same-size edit": ({ job }) => edit(join(job, "README.md"), data => {
      data[0] ^= 1;
      return data;
    }),
    "folder in place of a file": ({ job }) => {
      rmSync(join(job, "client.mjs"));
      mkdirSync(join(job, "client.mjs"));
    },
    "hard link": ({ cwd, job }) => linkSync(join(job, "route.mjs"), join(cwd, "route-copy")),
  };
  if (process.platform !== "win32") {
    // Both links lead to unchanged bytes.
    cases["linked source"] = ({ cwd }) => {
      renameSync(join(cwd, "report.mts"), join(cwd, "unchanged.mts"));
      symlinkSync("unchanged.mts", join(cwd, "report.mts"));
    };
    cases["linked file"] = ({ cwd, job }) => {
      renameSync(join(job, "job.json"), join(cwd, "original.json"));
      symlinkSync("../original.json", join(job, "job.json"));
    };
    cases["linked folder"] = ({ cwd, job }) => {
      renameSync(job, join(cwd, "original"));
      symlinkSync("original", job);
    };
  }
  for (const [name, change] of Object.entries(cases)) {
    const fixture = freshSetup(t);
    change(fixture);
    const { cwd } = fixture;
    const names = readdirSync(cwd, { recursive: true }).sort();
    const before = contents(cwd);
    const result = verifyNew(cwd, fixture.plan);
    assert.equal(result.status, 1, name);
    assert.equal(result.stdout, "", name);
    assert.match(result.stderr, /^Could not verify first-job\. Stop.*Keep the original folder.*do not recreate it/, name);
    assert.doesNotMatch(result.stderr, /delete|remove/i);
    assert.ok(!result.stderr.includes(canary) && !result.stderr.includes(basename(cwd)), name);
    assert.deepEqual(readdirSync(cwd, { recursive: true }).sort(), names, name);
    assert.deepEqual(contents(cwd), before, name);
  }
});

test("--check-function-setup accepts only one entry argument", (t) => {
  for (const args of [checkSetup.slice(0, 1), [checkSetup[0], "--init"], ["--init", ...checkSetup],
    [...checkSetup, "--name", "v2"], [...checkSetup, "--separate-state"], [...checkSetup, canary]]) {
    const result = run(t, args);
    assert.equal(result.status, 2, args.join(" "));
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /^Unexpected arguments/);
  }
});

test("--plan-next-report matches the standalone planner without running or changing the app", (t) => {
  const cwd = realpathSync(tempDir(t));
  const app = join(cwd, "src/app");
  const group = join(app, `(${canary})`);
  mkdirSync(group, { recursive: true });
  writeFileSync(join(cwd, "package.json"), "{}");
  const trap = "throw new Error('app code ran');";
  writeFileSync(join(group, "page.tsx"), trap);
  writeFileSync(join(cwd, "next.config.mjs"), trap);
  const standalone = fileURLToPath(new URL("./next-postgres/plan-route.mjs", import.meta.url));
  const check = (status, heading) => {
    const before = contents(cwd);
    const result = spawnSync(process.execPath, [command, "--plan-next-report"], {
      cwd, encoding: "utf8", timeout: 10_000, env: { npm_lifecycle_event: "npx", INIT_CWD: cwd },
    });
    assert.ifError(result.error);
    assert.equal(result.status, status);
    assert.equal(status ? result.stdout : result.stderr, "");
    assert.equal((result.stdout + result.stderr).split("\n")[0], heading);
    assert.ok(!(result.stdout + result.stderr).includes(canary));
    assert.deepEqual(contents(cwd), before);
    assert.equal(existsSync(join(cwd, "postgres-worker")), false);
    const direct = initIn(cwd, [], standalone);
    assert.equal(result.status, direct.status);
    assert.equal(result.stdout, direct.stdout);
    assert.equal(result.stderr, direct.stderr);
  };
  check(0, "PLAN_REPORTS");
  mkdirSync(join(app, "reports"));
  writeFileSync(join(app, "reports/page.tsx"), trap);
  check(0, "PLAN_API_REPORTS");
  mkdirSync(join(group, "api/reports"), { recursive: true });
  check(2, "REFUSED_UNCERTAIN_ROUTE");
});

test("--plan-next-report rejects extra flags and npm workspace changes before dispatch", (t) => {
  const flag = "--plan-next-report";
  const { script, marker, log } = withHostedMock(t); // No planner installed in this sparse package.
  for (const args of [
    [flag, canary], [flag, "--separate-state"], [flag, flag], [flag, "--init"],
    [...nextjsInit, flag], ["--run-free-sample", flag], ["--stage-job", "id", "job", "out", "--timeout-seconds", flag],
  ]) {
    const result = run(t, args, script);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /^REFUSED_USAGE\n/);
  }
  const cwd = tempDir(t);
  const moved = spawnSync(process.execPath, [script, flag], {
    cwd, encoding: "utf8", timeout: 10_000, env: { npm_lifecycle_event: "npx", INIT_CWD: join(cwd, canary) },
  });
  assert.equal(moved.status, 2);
  assert.equal(moved.stdout, "");
  assert.match(moved.stderr, /^REFUSED_WORKSPACE\n.*--workspaces=false/);
  assert.ok(!moved.stderr.includes(canary));
  assert.deepEqual(readdirSync(cwd), []);
  assert.equal(existsSync(marker), false);
  assert.equal(existsSync(log), false);
});

test("--fit-app accepts only the exact Next.js init command", (t) => {
  const { script, log, marker } = withHostedMock(t);
  for (const args of [
    ["--fit-app"], ["--init", "--postgres", "--fit-app", "--nextjs"], [...tanstackInit, "--fit-app"],
    [...fitInit, "--separate-state"], [...fitInit, "--fit-app"], [...fitInit, canary],
    [...fitInit, "--plan-next-report"], ["--stage-job", "id", "job", "out", "--timeout-seconds", "--fit-app"],
  ]) {
    const result = run(t, args, script);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /^REFUSED_USAGE\n/);
  }
  assert.ok(!existsSync(log) && !existsSync(marker));
});

test("--fit-app stops before creating a worker if a route group could claim the path", (t) => {
  const cwd = tempDir(t);
  writeFileSync(join(cwd, "package.json"), "{}");
  mkdirSync(join(cwd, "app", `(${canary})`, "reports"), { recursive: true });
  const result = initIn(cwd, fitInit);
  assert.equal(result.status, 2);
  assert.equal(result.stdout, "");
  assert.match(result.stderr, /^REFUSED_UNCERTAIN_ROUTE\n/);
  assert.ok(!result.stderr.includes(canary));
  assert.deepEqual(readdirSync(cwd).sort(), ["app", "package.json"]);
});

function checkAppGuide(output, section, alternate, revision) {
  const guide = `https://github.com/primitivesystemsdev/examples/blob/${revision}/examples/`;
  assert.deepEqual(output.match(/^https:\/\/\S+/gm), [guide + section]);
  for (const step of [
    "node --test postgres-worker/server/route.test.mjs",
    "/api/reports", alternate, '"Keep an existing reports page" in postgres-worker/server/route.md',
    "reportPath", "handleReportRequest", "demo-orders.sql", "Submit only from the app.",
    "original ID and month", "leave the box unchecked",
  ]) assert.ok(output.includes(step), step);
  assert.doesNotMatch(output, /work-closed-month|demo\.mjs submit|^\s*(?:cp|mv|install|cat|npm|npx)\s/m);
}

test("--init --postgres keeps app files intact when adding inactive TanStack or Next.js templates", async (t) => {
  const plain = tempDir(t);
  const base = initIn(plain, ["--init", "--postgres"]);
  assert.equal(base.status, 0, base.stderr);
  assert.doesNotMatch(base.stdout, /tanstack|next\.js|\/api\/reports/i);
  const expected = contents(join(plain, "postgres-worker"));
  assert.equal(expected.size, 18);

  await t.test("--fit-app keeps the reports page and fits only the inactive templates", () => {
    const cwd = tempDir(t);
    mkdirSync(join(cwd, "src/app/reports"), { recursive: true });
    writeFileSync(join(cwd, "package.json"), "{}");
    writeFileSync(join(cwd, "src/app/reports/page.tsx"), "my reports page");
    writeFileSync(join(cwd, "next.config.mjs"), "throw Error('app code ran')");
    const before = contents(cwd);
    const result = initIn(cwd, fitInit);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, "");
    for (const step of [
      "route.ts.template -> src/app/api/reports/[[...path]]/route.ts",
      "client.ts.template -> src/lib/order-report.ts",
      "NovemberReport.tsx.template -> src/app/NovemberReport.tsx",
      "src/lib/report-access.ts", "basePath", "authorizedReportOwner", "reportOrigin", "original ID and month",
    ]) assert.ok(result.stdout.includes(step), step);
    assert.doesNotMatch(result.stdout, /Reserve \/reports|Keep an existing reports page/);
    const root = join(cwd, "postgres-worker");
    const files = contents(root);
    const template = name => files.get(join("nextjs", name + ".template"));
    assert.equal(files.size, expected.size + 3);
    for (const [name, data] of expected) assert.deepEqual(files.get(name), data, name);
    const route = template("route.ts").toString();
    assert.ok(route.includes('from "../../../../../postgres-worker/server/route.mjs"'));
    assert.ok(route.includes('from "../../../../lib/report-access"'));
    assert.ok(route.includes('import { reportPath } from "../../../../lib/order-report"'));
    assert.ok(route.includes("handleReportRequest(request, owner, pool, reportPath)"));
    assert.ok(template("client.ts").toString().includes('export const reportPath: "/reports" | "/api/reports" = "/api/reports"'));
    assert.deepEqual(template("NovemberReport.tsx"), readFileSync(new URL("./next-postgres/NovemberReport.tsx", import.meta.url)));

    const saved = contents(cwd);
    const retry = initIn(cwd, fitInit);
    assert.equal(retry.status, 2);
    assert.equal(retry.stdout, "");
    assert.match(retry.stderr, /^REFUSED_WORKER_EXISTS\n/);
    assert.deepEqual(contents(cwd), saved);
    rmSync(root, { recursive: true });
    assert.deepEqual(contents(cwd), before);
    assert.deepEqual(readdirSync(join(cwd, "src")), ["app"]);
    assert.deepEqual(readdirSync(join(cwd, "src/app")), ["reports"]);
  });

  // Reuse the plain setup above as the baseline.
  await t.test("--nextjs adds three inactive templates to the same base", () => {
    const cwd = tempDir(t);
    const destinations = [
      "app/reports/[[...path]]/route.ts", "lib/report-access.ts", "lib/order-report.ts", "app/NovemberReport.tsx",
    ];
    for (const name of destinations) {
      mkdirSync(dirname(join(cwd, name)), { recursive: true });
      writeFileSync(join(cwd, name), "my " + name);
    }
    const app = contents(cwd);
    const result = initIn(cwd, nextjsInit);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, "");

    checkAppGuide(result.stdout, "next-postgres/README.md#add-one-app-router-route", "app/api/reports/[[...path]]/route.ts",
      "93c70f3c24f0bb8764a9539583c90495bbe857b2");
    const root = join(cwd, "postgres-worker");
    const files = new Map(expected);
    for (const name of ["route.ts", "client.ts", "NovemberReport.tsx"]) {
      files.set(join("nextjs", name + ".template"), readFileSync(new URL("./next-postgres/" + name, import.meta.url)));
    }
    assert.deepEqual(contents(root), files);
    if (process.platform !== "win32") {
      assert.equal(statSync(join(root, "nextjs")).mode & 0o777, 0o700);
      for (const name of files.keys()) assert.equal(statSync(join(root, name)).mode & 0o777, 0o600);
    }
    for (const step of [...destinations, 'orderReport("next-november", "2026-11").confirm()']) {
      assert.ok(result.stdout.includes(step), step);
    }

    rmSync(root, { recursive: true });
    assert.deepEqual(contents(cwd), app);
    assert.deepEqual(readdirSync(cwd).sort(), ["app", "lib"]);
  });

  await t.test("--nextjs keeps src/app and points both routes back to the generated worker", () => {
    const cwd = tempDir(t);
    const page = join(cwd, "src/app/reports/page.tsx");
    mkdirSync(dirname(page), { recursive: true });
    writeFileSync(page, "my reports page");
    const result = initIn(cwd, nextjsInit);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(readdirSync(cwd).sort(), ["postgres-worker", "src"]);
    assert.equal(readFileSync(page, "utf8"), "my reports page");
    for (const route of ["src/app/reports/[[...path]]/route.ts", "src/app/api/reports/[[...path]]/route.ts"]) {
      const prefix = route + " -> ";
      const line = result.stdout.split("\n").find(s => s.trimStart().startsWith(prefix));
      assert.ok(line, route);
      const target = join(cwd, dirname(route), line.trim().slice(prefix.length));
      assert.equal(target, join(cwd, "postgres-worker/server/route.mjs"));
      assert.ok(statSync(target).isFile());
    }
  });

  const cwd = tempDir(t);
  for (const dir of ["src/routes", "src/lib"]) mkdirSync(join(cwd, dir), { recursive: true });
  for (const name of ["package.json", "src/routes/reports.$.ts", "src/lib/order-report.ts", "src/lib/report-access.server.ts"]) {
    writeFileSync(join(cwd, name), "my " + name);
  }
  const app = contents(cwd);
  const result = initIn(cwd, tanstackInit);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, "");

  const root = join(cwd, "postgres-worker");
  const templates = join(root, "tanstack");
  assert.deepEqual(readdirSync(templates).sort(), ["client.ts.template", "route.ts.template"]);
  for (const [name, source] of [
    ["route.ts.template", "./tanstack-postgres/reports.$.ts"], ["client.ts.template", "./next-postgres/client.ts"],
  ]) {
    const data = readFileSync(new URL(source, import.meta.url));
    assert.deepEqual(readFileSync(join(templates, name)), data);
    expected.set(join("tanstack", name), data);
  }
  assert.deepEqual(contents(root), expected);
  if (process.platform !== "win32") {
    for (const dir of [root, join(root, "server"), templates]) assert.equal(statSync(dir).mode & 0o777, 0o700);
    for (const name of expected.keys()) assert.equal(statSync(join(root, name)).mode & 0o777, 0o600);
  }

  checkAppGuide(result.stdout, "tanstack-postgres/README.md#add-one-server-route", "src/routes/api.reports.$.ts",
    "434d7bb7edd0ef25741d537d9eb3cb97ff7ca2af");
  assert.match(result.stdout, /conflicts[\s\S]*src\/routes\/reports\.\$\.ts.*\n.*tanstack\/route\.ts\.template/);
  assert.match(result.stdout, /src\/lib\/order-report\.ts\n.*tanstack\/client\.ts\.template/);
  assert.match(result.stdout, /src\/lib\/report-access\.server\.ts\n.*server-only[\s\S]*authorizedReportOwner[\s\S]*reportOrigin[\s\S]*pool/);

  rmSync(root, { recursive: true });
  assert.deepEqual(contents(cwd), app);
  assert.deepEqual(readdirSync(cwd).sort(), ["package.json", "src"]);
});

test("--tanstack and --nextjs each need exactly --init --postgres and one framework", (t) => {
  for (const args of [
    ["--tanstack"], ["--init", "--tanstack"], ["--postgres", "--tanstack"],
    ["--init", "--tanstack", "--postgres"], ["--postgres", "--init", "--tanstack"], ["--tanstack", "--init", "--postgres"],
    ["--init", "--example", "--tanstack"], ["--init", "--forecast", "--tanstack"],
    ["--init", "--from", "--tanstack"], ["--init", "--from", "./report.ts#report", "--tanstack"],
    ["--init", "--postgres", "--tanstack=true"], ["--init", "--postgres", "--tanstack-start"], ["--init", "--postgres", "tanstack"],
    ["--init", "--postgres", "--separate-state", "--tanstack"],
    ...["--tanstack", "--separate-state", "--example", "--json", "--help", "other", ""].map(extra => [...tanstackInit, extra]),
    [...tanstackInit, "--name", "v2"],
    ["--nextjs"], ["--init", "--nextjs"], ["--init", "--nextjs", "--postgres"], [...tanstackInit, "--nextjs"],
    ...["--tanstack", "--separate-state", ""].map(extra => [...nextjsInit, extra]),
  ]) {
    // run() checks that nothing was written.
    const result = run(t, args);
    assert.equal(result.status, 2, args.join(" "));
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /^Unexpected arguments/);
  }
});

test("--init --postgres --tanstack and --nextjs need all their templates before writing", (t) => {
  const { script, marker } = withStandIn(t);
  const dir = dirname(script);
  for (const name of ["postgres-worker", "postgres-service", "tanstack-postgres", "next-postgres"]) mkdirSync(join(dir, name));
  // Setup only copies these files, so placeholders are enough.
  for (const name of ["README.md", "demo-orders.sql", "demo.mjs", "input.d.mts", "input.mjs", "queue.d.mts", "queue.mjs",
    "report.mts", "route.d.mts", "route.md", "route.mjs", "route.test.mjs", "schema.sql", "../../LICENSE"]) {
    writeFileSync(join(dir, "postgres-worker", name), "placeholder");
  }
  const service = ["service.mjs", "SERVICE.md"].map(name => join(dir, "postgres-service", name));
  for (const file of service) writeFileSync(file, "placeholder");
  const assets = ["tanstack-postgres/reports.$.ts", "next-postgres/client.ts"];
  const restore = () => assets.forEach(asset => writeFileSync(join(dir, asset), "placeholder"));
  for (const missing of assets) {
    restore();
    rmSync(join(dir, missing));
    const result = run(t, tanstackInit, script);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /^Could not create the starter\./);
    // Plain setup never reads the templates.
    const plain = initIn(tempDir(t), ["--init", "--postgres"], script);
    assert.equal(plain.status, 0, plain.stderr);
  }
  restore();
  const complete = initIn(tempDir(t), tanstackInit, script);
  assert.equal(complete.status, 0, complete.stderr);

  // The runs above passed without the two sources only --nextjs reads.
  const nextAssets = ["route.ts", "client.ts", "NovemberReport.tsx"].map(name => join(dir, "next-postgres", name));
  const restoreNext = () => nextAssets.forEach(asset => writeFileSync(asset, "placeholder"));
  for (const missing of nextAssets) {
    restoreNext();
    rmSync(missing);
    const result = run(t, nextjsInit, script);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /^Could not create the starter\./);
  }
  restoreNext();
  const next = initIn(tempDir(t), nextjsInit, script);
  assert.equal(next.status, 0, next.stderr);

  // Fitted setup needs the planner. Ordinary setup above worked without it.
  const missingPlanner = run(t, fitInit, script);
  assert.equal(missingPlanner.status, 1);
  assert.equal(missingPlanner.stdout, "");

  // Each variant needs both service files before it can create a directory.
  for (const file of service) {
    rmSync(file);
    for (const args of [["--init", "--postgres"], tanstackInit, nextjsInit]) {
      const result = run(t, args, script);
      assert.equal(result.status, 1);
      assert.equal(result.stdout, "");
    }
    writeFileSync(file, "placeholder");
  }
  assert.equal(existsSync(marker), false);
});

test("--init --postgres --tanstack and --nextjs leave an existing postgres-worker intact", (t) => {
  for (const first of [["--init", "--postgres"], tanstackInit, nextjsInit]) {
    const cwd = tempDir(t);
    assert.equal(initIn(cwd, first).status, 0);
    const root = join(cwd, "postgres-worker");
    writeFileSync(join(root, first[2] ? first[2].slice(2) + "/route.ts.template" : "package.json"), "my edits");
    const before = contents(cwd);
    for (const args of [tanstackInit, nextjsInit]) {
      const result = initIn(cwd, args);
      assert.equal(result.status, 1);
      assert.equal(result.stdout, "");
      assert.match(result.stderr, /^postgres-worker already exists\. Keep it intact/);
      assert.deepEqual(contents(cwd), before);
    }
    assert.equal(existsSync(join(root, "tanstack")), first === tanstackInit);
    assert.equal(existsSync(join(root, "nextjs")), first === nextjsInit);
  }
});

test("--init installs a standalone worker once, leaving existing files alone", (t) => {
  const cwd = tempDir(t);
  const path = join(cwd, "first-export");
  const install = (...args) => spawnSync(process.execPath, [command, "--init", ...args], {
    cwd, env: {}, encoding: "utf8", timeout: 10_000,
  });
  assert.equal(install("other").status, 2);
  assert.deepEqual(readdirSync(cwd), []);
  const first = install();
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stdout, /node worker\.mjs work-checked november 2026-11 &&/);
  assert.doesNotMatch(first.stdout, /node worker\.mjs work /);
  assert.deepEqual(readdirSync(path).sort(), [".gitignore", "LICENSE", "README.md", "check-csv.mjs", "check-result-sdk.mjs", "check-result.mjs", "jobs", "package.json", "save-csv.mjs", "verify-job.mjs", "worker.mjs", "worker.test.mjs"]);
  for (const file of ["README.md", "worker.mjs", "worker.test.mjs", "check-csv.mjs", "save-csv.mjs", "verify-job.mjs", "check-result.mjs", "check-result-sdk.mjs", "jobs/csv-export.ts", "jobs/csv-export.json"]) {
    assert.deepEqual(readFileSync(join(path, file)), readFileSync(new URL("./first-export/" + file, import.meta.url)));
  }
  const manifest = JSON.parse(readFileSync(join(path, "package.json"), "utf8"));
  assert.deepEqual(manifest, { private: true, type: "module", scripts: { test: "node --test worker.test.mjs" } });
  const worker = join(path, "worker.mjs");
  writeFileSync(worker, "my changes");
  assert.equal(install().status, 1);
  assert.equal(readFileSync(worker, "utf8"), "my changes");
});

test("a generated CSV starter checks its own queue and a restored copy offline", (t) => {
  const cwd = tempDir(t);
  const app = join(cwd, "first-export");
  const restored = join(tempDir(t), "restored");
  const offline = join(tempDir(t), "offline.mjs");
  writeFileSync(offline, `import net from "node:net";
net.Socket.prototype.connect = () => process.exit(99);
`);
  const request = ["november", "2026-11"];
  const check = (dir, args, expected) => {
    const before = contents(dir);
    const result = spawnSync(process.execPath, ["--import", pathToFileURL(offline).href, "check-csv.mjs", ...args], {
      cwd: dir, env: {}, encoding: "utf8", timeout: 10_000,
    });
    assert.ifError(result.error);
    assert.equal(result.status, expected ? 0 : 1, result.stderr);
    assert.equal(result.stdout, expected ? JSON.stringify({ status: expected }) + "\n" : "");
    assert.deepEqual(contents(dir), before);
    return result.stderr;
  };
  assert.equal(initIn(cwd, ["--init"]).status, 0);
  const worker = join(app, "worker.mjs");
  assert.equal(initIn(app, ["request", ...request], worker).status, 0);
  check(app, request, "pending");
  assert.match(check(app, ["november", "2026-10"]), /month does not match/);
  assert.match(check(app, ["december", "2026-11"]), /Expected one request/);
  const work = initIn(app, ["work-checked", ...request], worker);
  assert.equal(work.status, 0, work.stderr);

  for (const [name, data] of contents(app)) {
    mkdirSync(dirname(join(restored, name)), { recursive: true });
    writeFileSync(join(restored, name), data);
  }
  writeFileSync(join(restored, "worker.mjs"), 'throw new Error("worker ran");');
  check(restored, request, "succeeded");
  const db = new DatabaseSync(join(restored, "first-export.sqlite"));
  try {
    db.exec("UPDATE exports SET sha256 = NULL");
  } finally {
    db.close();
  }
  assert.match(check(restored, request), /Incomplete or inconsistent CSV/);

  // An older project without the helper gets instructions, not a new file.
  rmSync(join(app, "check-csv.mjs"));
  const before = contents(cwd);
  for (const dir of [cwd, app]) {
    const refused = initIn(dir, ["--init"]);
    assert.equal(refused.status, 1);
    assert.equal(refused.stdout, "");
    assert.match(refused.stderr, /Before any work.*node check-csv\.mjs ID YYYY-MM.*missing.*--check-csv ID YYYY-MM/);
    assert.deepEqual(contents(cwd), before);
  }
});

for (const [shell, ...flags] of [["/bin/bash"], ["/bin/zsh", "-f"]]) {
  test(`--init steps save and verify the November CSV from fresh ${shell} processes`, {
    skip: !["darwin", "linux"].includes(process.platform) || !existsSync(shell),
  }, (t) => {
    const cwd = tempDir(t);
    const bin = tempDir(t);
    const app = join(cwd, "first-export");
    // A bare cd would enter this decoy via CDPATH.
    mkdirSync(join(bin, "first-export"));
    symlinkSync(process.execPath, join(bin, "node"));

    const init = initIn(cwd, ["--init"]);
    assert.equal(init.status, 0, init.stderr);
    const setup = init.stdout;
    assert.ok(!setup.includes(basename(cwd)));
    const pattern = /^ +\(cd [\s\S]*?\)$/gm;
    const blocks = setup.match(pattern);
    assert.doesNotMatch(setup.replace(pattern, ""), /^ +\S/m); // Every command block stands alone.
    assert.deepEqual(blocks.map(block => block.match(/node [^&)]+/g).map(line => line.trim())), [
      ["node worker.mjs request november 2026-11"],
      ["node check-csv.mjs november 2026-11"],
      ["node worker.mjs work-checked november 2026-11", "node worker.mjs status november"],
      ["node save-csv.mjs november 2026-11 november.csv"],
      ["node save-csv.mjs --check november 2026-11 november.csv"],
    ]);
    assert.match(setup, /Step 2\..*Start here after a lost reply\.\nThis is read-only/);

    const sh = (block, status = 0) => {
      const child = spawnSync(shell, [...flags, "-c", block], {
        cwd, encoding: "utf8", timeout: 40_000,
        env: { PATH: `${bin}:/usr/bin:/bin`, CDPATH: bin, TMPDIR: tmpdir() },
      });
      assert.ifError(child.error);
      assert.equal(child.status, status, child.stderr);
      if (status) assert.equal(child.stdout, "");
      return status ? child.stderr : child.stdout;
    };
    const receipts = block => sh(block).trim().split("\n").map(line => JSON.parse(line));
    const [request, confirm, work, save, check] = blocks;
    const installed = contents(app);
    const database = join(app, "first-export.sqlite");
    const output = join(app, "november.csv");

    const pending = { id: "november", month: "2026-11", status: "pending" };
    assert.deepEqual(receipts(request), [pending]);
    const requested = readFileSync(database);
    assert.deepEqual(receipts(confirm), [{ status: "pending" }]);
    assert.match(sh(work.replace("2026-11", "2026-10"), 1), /already saved for 2026-11/);
    assert.match(sh(save, 1), /pending/);
    assert.deepEqual(readFileSync(database), requested);
    assert.equal(existsSync(output), false);

    const finished = { ...pending, status: "succeeded", rows: 100_000, bytes: 2_377_880, sha256 };
    assert.deepEqual(receipts(work), [finished, finished]);
    const completed = readFileSync(database);
    assert.deepEqual(receipts(confirm), [{ status: "succeeded" }]);
    assert.match(sh(check, 1), /does not exist/);

    assert.deepEqual(receipts(save), [{ ...finished, status: "saved", file: "november.csv" }]);
    const csv = readFileSync(output);
    assert.equal(csv.length, finished.bytes);
    assert.equal(hash("sha256", csv), sha256);
    const lines = csv.toString().split("\n");
    assert.equal(lines.shift(), "account,month,row,total_cents");
    assert.equal(lines.pop(), "");
    assert.equal(lines.length, 100_000);
    assert.ok(lines.every(line => line.startsWith("alice,2026-11,")));

    assert.deepEqual(receipts(check), [{ ...finished, status: "verified", file: "november.csv" }]);
    assert.match(sh(save, 1), /already exists/);
    assert.deepEqual(readFileSync(output), csv);
    assert.deepEqual(readFileSync(database), completed);

    // Only the queue and CSV are new. The generated files are unchanged.
    const after = contents(app);
    assert.ok(after.delete("first-export.sqlite") && after.delete("november.csv"));
    assert.deepEqual(after, installed);
    assert.deepEqual(readdirSync(cwd), ["first-export"]);
    assert.deepEqual(readdirSync(join(bin, "first-export")), []);
  });
}

for (const [flag, folder] of [["--example", "invoice-worker"], ["--forecast", "forecast-worker"]]) {
  test(`${flag} refuses a nested queue when the editor reopens the sample`, (t) => {
    const parent = tempDir(t);
    const app = join(parent, folder);
    assert.equal(initIn(parent, ["--init", flag]).status, 0);
    const worker = join(app, "first-job", "worker.mjs");
    const args = ["editor-demo", "--input-file", "sample.json"];
    assert.equal(initIn(app, ["request", ...args], worker).status, 0);
    const before = contents(app);
    for (const extra of [[], ["--separate-state"]]) {
      const retry = initIn(app, ["--init", flag, ...extra]);
      assert.equal(retry.status, 1);
      assert.equal(retry.stdout, "");
      assert.match(retry.stderr, /separate queue.*Do not resubmit.*confirm.*same ID and input bytes/);
      assert.equal(existsSync(join(app, folder)), false);
      assert.deepEqual(contents(app), before);
    }
    const saved = initIn(app, ["confirm", ...args], worker);
    assert.equal(saved.status, 0, saved.stderr);
    assert.deepEqual(JSON.parse(saved.stdout), { id: "editor-demo", status: "pending" });
  });
}

test("--init keeps a CSV retry in the original queue before and after submission", (t) => {
  const parent = tempDir(t);
  const starter = join(parent, "first-export");
  assert.equal(initIn(parent, ["--init"]).status, 0);
  const retry = (cwd) => {
    const before = contents(parent);
    const result = initIn(cwd, ["--init"]);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /separate queue.*do not resubmit.*stop writers.*node check-csv\.mjs ID YYYY-MM.*month/);
    assert.match(result.stderr, /Stop on an error or an uncertain restore/);
    assert.doesNotMatch(result.stderr, /work-checked|node worker\.mjs (?:status|work) /);
    assert.deepEqual(contents(parent), before);
    assert.equal(existsSync(join(starter, "first-export")), false);
  };
  retry(starter);
  const worker = join(starter, "worker.mjs");
  assert.equal(initIn(starter, ["request", "november", "2026-11"], worker).status, 0);
  retry(parent);
  retry(starter);
  const status = initIn(starter, ["status", "november"], worker);
  assert.deepEqual(JSON.parse(status.stdout), { id: "november", month: "2026-11", status: "pending" });
});

test("--init recognizes a renamed CSV starter before it has a database", (t) => {
  const parent = tempDir(t);
  const renamed = join(parent, "renamed");
  assert.equal(initIn(parent, ["--init"]).status, 0);
  renameSync(join(parent, "first-export"), renamed);
  for (const older of [false, true]) {
    if (older) rmSync(join(renamed, "save-csv.mjs"));
    const before = contents(renamed);
    const retry = initIn(renamed, ["--init"]);
    assert.equal(retry.status, 1);
    assert.match(retry.stderr, /CSV starter/);
    assert.deepEqual(contents(renamed), before);
  }
});

test("--init leaves restored CSV files alone and allows unrelated names", (t) => {
  for (const suffix of ["", "-journal", "-wal", "-shm"]) {
    const cwd = tempDir(t);
    const file = "first-export.sqlite" + suffix;
    writeFileSync(join(cwd, file), canary);
    const result = initIn(cwd, ["--init"]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Keep the SQLite files together/);
    if (suffix) {
      assert.match(result.stderr, /Stop.*matching database.*before opening/);
      assert.doesNotMatch(result.stderr, /node worker|status ID/);
    }
    assert.deepEqual(readdirSync(cwd), [file]);
    assert.equal(readFileSync(join(cwd, file), "utf8"), canary);
  }
  const app = join(tempDir(t), "first-export");
  mkdirSync(app);
  for (const name of ["worker.mjs", "worker.test.mjs", "first-export.sqlite.backup"]) writeFileSync(join(app, name), canary);
  assert.equal(initIn(app, ["--init"]).status, 0);
});

test("--init stops on linked CSV state before suggesting a status check", { skip: process.platform === "win32" }, (t) => {
  for (const suffix of ["", "-wal"]) {
    const cwd = tempDir(t);
    const db = join(cwd, "first-export.sqlite");
    if (suffix) writeFileSync(db, canary);
    symlinkSync("missing", db + suffix);
    const result = initIn(cwd, ["--init"]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Stop.*matching database.*before opening/);
    assert.doesNotMatch(result.stderr, /node worker|status ID/);
    assert.equal(existsSync(join(cwd, "first-export")), false);
  }
});

test("--init refuses to write through an existing directory link", { skip: process.platform === "win32" }, (t) => {
  const cwd = tempDir(t);
  const outside = tempDir(t);
  symlinkSync(outside, join(cwd, "first-export"));
  const result = spawnSync(process.execPath, [command, "--init"], { cwd, env: {}, timeout: 10_000 });
  assert.equal(result.status, 1);
  assert.deepEqual(readdirSync(outside), []);
});

test("--local-sample retries the real 200-row export offline and leaves no files by default", (t) => {
  const { script, log } = withHostedMock(t);
  copyFileSync(new URL("./worker-crash.mjs", import.meta.url), join(dirname(script), "worker-crash.mjs"));
  const scratch = tempDir(t);
  const check = (result, stderr = "") => {
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, stderr);
    assert.deepEqual(JSON.parse(result.stdout), {
      schemaVersion: 1, exercise: "local-sample", hosted: false, rows: 200,
      attempts: [42, 0], writes: 1, bytes: 1593,
      sha256: "276d2b32265d750026b009ccb6ae35e79b2d5d275381799a22b6e488c1182179",
    });
    assert.deepEqual(readdirSync(scratch), []);
    assert.equal(existsSync(log), false);
  };
  check(run(t, ["--local-sample"], script, scratch));

  if (!["darwin", "linux"].includes(process.platform)) return;
  const cwd = tempDir(t);
  const file = join(cwd, "report.csv");
  const save = () => spawnSync(process.execPath, [script, "--local-sample", "--save-csv", "report.csv"], {
    cwd, env: { [tempKey]: scratch }, encoding: "utf8", timeout: 10_000,
  });
  check(save(), "Saved the verified offline CSV in the current directory.\n");
  let csv = "id,total\n";
  for (let i = 1; i <= 200; i++) csv += i + "," + 10 * i + "\n";
  assert.deepEqual(readFileSync(file), Buffer.from(csv));
  assert.equal(statSync(file).mode & 0o777, 0o600);

  writeFileSync(file, "keep");
  const refused = save();
  assert.equal(refused.status, 1, refused.stderr);
  assert.equal(refused.stdout, "");
  assert.equal(readFileSync(file, "utf8"), "keep");
  assert.deepEqual(readdirSync(cwd), ["report.csv"]);
  assert.equal(existsSync(log), false);
});

test("--local-sample withholds output if the worker reports the right digest for the wrong CSV", (t) => {
  const { script, log } = withHostedMock(t);
  const wrong = {
    exits: [42, 0], writes: 1, rows: 200,
    sha256: "276d2b32265d750026b009ccb6ae35e79b2d5d275381799a22b6e488c1182179",
    csv: "id,total\n" + Array.from({ length: 200 }, (_, i) => (i + 1) + "," + (10 * (i + 1) + 1) + "\n").join(""),
  };
  assert.equal(Buffer.byteLength(wrong.csv), 1593);
  writeFileSync(join(dirname(script), "worker-crash.mjs"), `console.log(JSON.stringify(${JSON.stringify(wrong)}));`);
  const result = run(t, ["--local-sample"], script);
  assert.equal(result.status, 1, result.stderr);
  assert.equal(result.stdout, "");
  assert.match(result.stderr, /Could not verify/);
  assert.equal(existsSync(log), false);
});

test("--local-sample rejects mixed commands and invalid CSV paths before starting either worker", (t) => {
  const { script, marker, log } = withHostedMock(t);
  const local = "--local-sample", hosted = "--run-free-sample", save = "--save-csv";
  for (const args of [
    [local, hosted], [hosted, local], [local, local], [local, "--json"], [local, "--separate-state"],
    [local, save], [local, save, "dir/report.csv"], [local, save, canary], [local, save, "report.csv", hosted],
  ]) {
    const result = run(t, args, script);
    assert.equal(result.status, 2, result.stderr);
    assert.equal(result.stdout, "");
  }
  assert.equal(existsSync(marker), false);
  assert.equal(existsSync(log), false);
});

test("--help discloses what the hosted sample does", (t) => {
  const { script } = withHostedMock(t);
  const help = run(t, ["--help"], script).stdout.replace(/\s+/g, " ");
  for (const part of ["--run-free-sample [--save-csv NEW_FILE]", "Do not run the trial again", "real job on primitivesystems.dev", "200 synthetic rows", "shared, limited capacity", "explicit approval", "requests cleanup"]) {
    assert.ok(help.includes(part), part);
  }
});

test("offline options never import the hosted client", (t) => {
  const { script, log } = withHostedMock(t);
  for (const args of [[], ["--json"], ["--help"]]) {
    const result = run(t, args, script);
    assert.equal(result.status, 0, result.stderr);
  }
  // --init only copies these files, so placeholders are enough.
  const dir = dirname(script);
  mkdirSync(join(dir, "first-export/jobs"), { recursive: true });
  for (const file of ["README.md", "check-csv.mjs", "worker.mjs", "worker.test.mjs", "save-csv.mjs", "verify-job.mjs", "check-result.mjs", "check-result-sdk.mjs", "jobs/csv-export.ts", "jobs/csv-export.json"]) {
    writeFileSync(join(dir, "first-export", file), "placeholder");
  }
  writeFileSync(join(dir, "../LICENSE"), "placeholder");
  const init = spawnSync(process.execPath, [script, "--init"], {
    cwd: tempDir(t), env: {}, encoding: "utf8", timeout: 10_000,
  });
  assert.equal(init.status, 0, init.stderr);
  assert.equal(existsSync(log), false);
});

test("--run-free-sample rejects all other combinations without importing the hosted client", (t) => {
  const { script, marker, log } = withHostedMock(t);
  const flag = "--run-free-sample";
  const combinations = ["--json", "--check-input", "--init", "--help", flag, canary, ""].flatMap((other) => [[flag, other], [other, flag]]);
  const save = "--save-csv";
  const file = canary + ".csv";
  const invalidNames = ["", "../" + file, "/" + file, "dir/" + file, "dir\\" + file, ".hidden.csv",
    "--help.csv", "a b.csv", file + "\n", canary, "a".repeat(125) + ".csv"];
  for (const args of [
    ...combinations, [flag + "=true"], [flag + " "], [save, file], [save, file, flag],
    [flag, save], [flag, save, file, "--separate-state"], [flag, save, file, flag],
    [flag, save, file, save, file], ["--json", save, file], ["--init", save, file],
    ...invalidNames.map(name => [flag, save, name]),
  ]) {
    const result = run(t, args, script);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /^Unexpected arguments/);
  }
  assert.equal(existsSync(log), false);
  assert.equal(existsSync(marker), false);
});

test("--save-csv checks the destination before importing the hosted client", {
  skip: !["darwin", "linux"].includes(process.platform),
}, (t) => {
  const { script, log, marker } = withHostedMock(t);
  const cwd = realpathSync(tempDir(t));
  writeFileSync(join(cwd, "existing.csv"), "keep");
  mkdirSync(join(cwd, "directory.csv"));
  symlinkSync("existing.csv", join(cwd, "link.csv"));
  symlinkSync("missing", join(cwd, "dangling.csv"));
  for (const name of ["existing.csv", "directory.csv", "link.csv", "dangling.csv", "moved.csv"]) {
    const env = name === "moved.csv" ? { npm_lifecycle_event: "npx", INIT_CWD: join(cwd, "elsewhere") } : {};
    const result = spawnSync(process.execPath, [script, "--run-free-sample", "--save-csv", name], {
      cwd, env, encoding: "utf8", timeout: 10_000,
    });
    assert.equal(result.status, 1, result.stderr);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, name === "moved.csv" ? /--workspaces=false/ : /No request was sent/);
    assert.ok(!result.stderr.includes(name));
  }
  assert.deepEqual(readdirSync(cwd).sort(), ["dangling.csv", "directory.csv", "existing.csv", "link.csv"]);
  assert.equal(readFileSync(join(cwd, "existing.csv"), "utf8"), "keep");
  assert.equal(existsSync(log), false);
  assert.equal(existsSync(marker), false);
});

test("--run-free-sample runs the hosted client exactly once", (t) => {
  const { script, marker, log } = withHostedMock(t);
  const result = run(t, ["--run-free-sample"], script);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, "");
  assert.equal(result.stdout, JSON.stringify(sample, null, 2) + "\n");
  assert.equal(readFileSync(log, "utf8"), "import\nrun with terminal progress\n");
  assert.equal(existsSync(marker), false);
});

test("npx admission 429 offers the installed sample offline without running it", (t) => {
  const { script, marker } = withStandIn(t);
  const dir = dirname(script), cwd = realpathSync(tempDir(t));
  const calls = join(dir, "requests"), preload = join(dir, "offline.mjs");
  copyFileSync(new URL("./hosted-export.mjs", import.meta.url), join(dir, "hosted-export.mjs"));
  writeFileSync(join(dir, "../package.json"), JSON.stringify({
    name: "@primitivesystemsdev/first-worker", version: "1.2.3",
  }));
  writeFileSync(preload, `
    import { appendFileSync } from "node:fs";
    globalThis.fetch = async (url, { method }) => {
      appendFileSync(${JSON.stringify(calls)}, method + " " + new URL(url).pathname + "\\n");
      return new Response("${canary}", { status: 429 });
    };
  `);
  const args = ["--import", pathToFileURL(preload).href, script, "--run-free-sample"];
  if (["darwin", "linux"].includes(process.platform)) args.push("--save-csv", "report.csv");
  const result = spawnSync(process.execPath, args, {
    cwd, encoding: "utf8", timeout: 10_000, env: { npm_lifecycle_event: "npx", INIT_CWD: cwd },
  });
  assert.equal(result.status, 1, result.stderr);
  assert.equal(result.stdout, "");
  assert.match(result.stderr, /HTTP 429.*sent no job request.*Stop submitting jobs/);
  assert.deepEqual(result.stderr.split("\n").filter(line => line.startsWith("npx ")), [
    "npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@1.2.3 --local-sample",
  ]);
  assert.doesNotMatch(result.stderr, /--run-free-sample|report\.csv/);
  assert.ok(!result.stderr.includes(canary));
  assert.equal(readFileSync(calls, "utf8"), "POST /v1/trials\n");
  assert.equal(existsSync(marker), false);
  assert.deepEqual(readdirSync(cwd), []);
});

// run() also checks that the raw error, which contains the canary, stays hidden.
test("a failed hosted sample prints only the sanitized message and is not retried", (t) => {
  const { script, log } = withHostedMock(t, "run");
  const result = run(t, ["--run-free-sample"], script);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.equal(result.stderr, sanitized + "\n");
  assert.equal(readFileSync(log, "utf8"), "import\nrun with terminal progress\n");
});

test("a hosted client that cannot load fails without details", (t) => {
  for (const { script } of [withStandIn(t), withHostedMock(t, "load")]) {
    const result = run(t, ["--run-free-sample"], script);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.equal(result.stderr, "Could not load the hosted sample. No request was sent.\n");
  }
});
