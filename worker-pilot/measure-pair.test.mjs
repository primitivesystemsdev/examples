import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const helper = fileURLToPath(new URL("./measure-pair.mjs", import.meta.url));
const spec = "./src/report.ts#buildReport";
const marker = "synthetic-private-value";
const sample = JSON.stringify({ marker, values: [1, 2, 3] });

// source receives the app path so a fixture can leave evidence that it ran.
function createApp(t, source) {
  const app = realpathSync(mkdtempSync(join(tmpdir(), "measure-pair-")));
  t.after(() => rmSync(app, { recursive: true, force: true }));
  mkdirSync(join(app, "src"));
  writeFileSync(join(app, "package.json"), '{"type":"module"}\n');
  writeFileSync(join(app, "src", "report.ts"), source(app));
  return app;
}

function measure(app, args, input = sample, env = {}) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [helper, ...args], {
    cwd: app, env, input, encoding: "utf8", timeout: 30000,
  });
  return { status, stdout, stderr };
}

function assertNoTrials(app) {
  assert.deepEqual(readdirSync(app).filter((name) => name.startsWith(".first-worker-try-")), []);
}

test("rejects missing opt-in, bad operands and bad input without running app code", (t) => {
  const app = createApp(t, (root) => `
import { mkdirSync } from "node:fs";
mkdirSync(${JSON.stringify(join(root, "ran"))}, { recursive: true });
export function buildReport() { return true; }
`);
  for (const args of [
    [], [spec, "1000"], [spec, "--review", "1000"], [spec, "--run-trusted"],
    [spec, "--run-trusted", "1000", "extra"], ["--help", "--run-trusted", "1000"],
    ...["0", "01", "1.5", "1e3", "120001"].map((deadline) => [spec, "--run-trusted", deadline]),
  ]) {
    const run = measure(app, args);
    assert.equal(run.status, 1);
    assert.equal(run.stdout, "");
    assert.match(run.stderr, /^Usage: [^\n]+\n$/);
  }
  assert.deepEqual(measure(app, [spec, "--run-trusted", "30000"], sample,
    { npm_lifecycle_event: "npx", INIT_CWD: join(app, "src") }), {
    status: 1, stdout: "", stderr: "npm changed directories. Run node directly from the intended app.\n",
  });
  for (const input of ["", '{"x":1,"x":2}', `{"${marker}"`, Buffer.from([0x22, 0xff, 0x22]), " ".repeat(262144) + "1"]) {
    assert.deepEqual(measure(app, [spec, "--run-trusted", "30000"], input), {
      status: 1, stdout: "", stderr: "Pipe one synthetic JSON value up to 256 KiB.\n",
    });
  }
  assert.equal(existsSync(join(app, "ran")), false);
  assertNoTrials(app);
});

test("reports only the aggregate for a matching pair", (t) => {
  const app = createApp(t, () => `
export function buildReport(input) {
  return { marker: input.marker, total: input.values.reduce((sum, value) => sum + value, 0) };
}
`);
  const run = measure(app, [spec, "--run-trusted", "60000"]);
  assert.equal(run.stderr, "");
  assert.equal(run.status, 0);
  assert.match(run.stdout, /^[^\n]+\n$/);
  const { elapsedMs, ...report } = JSON.parse(run.stdout);
  assert(Number.isInteger(elapsedMs) && elapsedMs > 0 && elapsedMs <= 60000);
  assert.deepEqual(report, {
    deadlineMs: 60000, resultsAgree: true, bothMetDeadline: true, modeledTwoSlotMisses: 0,
  });
  assertNoTrials(app);
});

test("a slow calculation reports a missed target even if startup takes longer than the deadline", (t) => {
  const app = createApp(t, () => `
export async function buildReport(input) {
  await new Promise((resolve) => setTimeout(resolve, 50));
  return input.marker;
}
`);
  const run = measure(app, [spec, "--run-trusted", "10"]);
  assert.equal(run.status, 0);
  assert.equal(run.stderr, "");
  const { elapsedMs, ...report } = JSON.parse(run.stdout);
  assert(elapsedMs > 10);
  assert.deepEqual(report, {
    deadlineMs: 10, resultsAgree: true, bothMetDeadline: false, modeledTwoSlotMisses: 2,
  });
  assertNoTrials(app);
});

test("suppresses mismatched results", (t) => {
  const app = createApp(t, () => `
import { randomUUID } from "node:crypto";
export function buildReport(input) { return { marker: input.marker, id: randomUUID() }; }
`);
  assert.deepEqual(measure(app, [spec, "--run-trusted", "60000"]), {
    status: 1, stdout: "", stderr: "The two trials returned different results.\n",
  });
  assertNoTrials(app);
});

test("waits for the other trial when one fails", (t) => {
  // The first call takes the lock and finishes late. The second fails at once.
  const app = createApp(t, (root) => `
import { mkdirSync } from "node:fs";
export function buildReport(input) {
  try {
    mkdirSync(${JSON.stringify(join(root, "lock"))});
  } catch {
    throw new Error(input.marker);
  }
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 400);
  mkdirSync(${JSON.stringify(join(root, "finished"))});
  return input.marker;
}
`);
  assert.deepEqual(measure(app, [spec, "--run-trusted", "60000"]), {
    status: 1, stdout: "", stderr: "A trial failed, timed out or was cancelled. Check for leftover .first-worker-try-* folders before continuing.\n",
  });
  assert.equal(existsSync(join(app, "finished")), true);
  assertNoTrials(app);
});
