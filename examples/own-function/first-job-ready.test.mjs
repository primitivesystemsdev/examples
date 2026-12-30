// Run offline with node --test examples/own-function/first-job-ready.test.mjs
import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import {
  closeSync, copyFileSync, mkdtempSync, openSync, readdirSync, readFileSync,
  realpathSync, rmSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../first-worker.mjs", import.meta.url));
const source = fileURLToPath(new URL("./first-job-ready.mjs", import.meta.url));
const id = "private-id-7";
const input = '{"note":"private-input","values":[20,22]}\n';
const maxBytes = 262144;

// Comparing all output exactly also proves that nothing private leaked.
const succeeded = { code: 0, stdout: "succeeded\n", stderr: "" };
const unknown = { code: 1, stdout: "unknown\n", stderr: "" };
const pending = { code: 2, stdout: "pending\n", stderr: "" };
const conflict = { code: 3, stdout: "conflict\n", stderr: "" };

function createApp(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "first-job-ready-")));
  // Without force, a failed cleanup fails the test.
  t.after(() => rmSync(root, { recursive: true }));
  const script = join(root, "first-job-ready.mjs");
  copyFileSync(source, script);

  // Pass a real file as stdin, like < original.json in a shell.
  function run(args, bytes = "", cwd = root) {
    const file = join(root, "original.json");
    writeFileSync(file, bytes, { mode: 0o600 });
    const fd = openSync(file, "r");
    try {
      const child = spawnSync(process.execPath, args, {
        cwd, env: {}, encoding: "utf8", stdio: [fd, "pipe", "pipe"],
        timeout: 30_000, killSignal: "SIGKILL",
      });
      return { code: child.status, stdout: child.stdout, stderr: child.stderr };
    } finally {
      closeSync(fd);
    }
  }

  return {
    root,
    script,
    run,
    // Start elsewhere to check that the client path ignores the working directory.
    ready: (args, bytes) => run([script, ...args], bytes, tmpdir()),
    worker(action, bytes) {
      const reply = run(["first-job/worker.mjs", action, id], bytes);
      assert.equal(reply.code, 0, reply.stderr);
    },
  };
}

function createWorker(t) {
  const app = createApp(t);
  writeFileSync(join(app.root, "report.mjs"), `export function buildReport(input) {
  return { note: "private-result", total: input.values.reduce((sum, n) => sum + n, 0) };
}
`, { mode: 0o600 });
  const reply = app.run([cli, "--init", "--from", "./report.mjs#buildReport"]);
  assert.equal(reply.code, 0, reply.stderr);
  return app;
}

// Hash the generated files and the queue. Skip SQLite's temporary companion files.
function snapshot({ root }) {
  const directory = join(root, "first-job");
  return readdirSync(directory).filter((name) => !/-(?:journal|wal|shm)$/.test(name)).sort()
    .map((name) => [name, hash("sha256", readFileSync(join(directory, name)))]);
}

// Leave the pipe open so only the script itself can stop waiting.
function runOpen(args, bytes, timeout) {
  return new Promise((resolve) => {
    const child = execFile(process.execPath, args, {
      env: {}, timeout, killSignal: "SIGKILL",
    }, (error, stdout, stderr) => resolve({ code: error ? error.code : 0, stdout, stderr }));
    child.stdin.on("error", () => {}); // The script can close its end first.
    if (bytes) child.stdin.write(bytes);
  });
}

test("reports each saved state without changing the worker or queue", (t) => {
  const app = createWorker(t);

  const fresh = snapshot(app);
  assert.deepEqual(app.ready([id], input), unknown, "absent queue");
  assert.deepEqual(snapshot(app), fresh);

  app.worker("request", input);
  const saved = snapshot(app);
  assert.deepEqual(app.ready([id], input), pending);
  assert.deepEqual(app.ready([id], input + " "), conflict);
  assert.deepEqual(app.ready(["missing-id"], input), unknown);
  assert.deepEqual(app.ready([id], ""), unknown, "empty input");
  for (const args of [[], [""], ["../private"], ["a".repeat(65)], [id, "extra"]]) {
    assert.deepEqual(app.ready(args, input), unknown, "malformed arguments");
  }
  assert.deepEqual(snapshot(app), saved);

  app.worker("work-checked", input);
  const finished = snapshot(app);
  assert.deepEqual(app.ready([id], input), succeeded);
  assert.deepEqual(app.ready([id], input + " "), conflict);
  assert.deepEqual(snapshot(app), finished);
});

test("reports unknown when the generated folder is absent", (t) => {
  const app = createApp(t);
  assert.deepEqual(app.ready([id], input), unknown);
});

test("stays silent when imported", (t) => {
  const app = createApp(t);
  const reply = app.run(["--input-type=module", "-e", 'await import("./first-job-ready.mjs")'], input);
  assert.deepEqual(reply, { code: 0, stdout: "", stderr: "" });
});

test("limits input and never waits forever", async (t) => {
  const app = createWorker(t);
  const largest = "[20,22]".padEnd(maxBytes);
  app.worker("request", largest);
  assert.deepEqual(app.ready([id], largest), pending);

  // The first two must stop before the script's 10-second input deadline.
  const tooLarge = await runOpen([app.script, id], largest + " ", 8_000);
  assert.deepEqual(tooLarge, unknown);
  // Simulate a terminal because Node has no built-in way to open one.
  const terminal = "data:text/javascript,process.stdin.isTTY=true";
  assert.deepEqual(await runOpen(["--import", terminal, app.script, id], "", 8_000), unknown);
  assert.deepEqual(await runOpen([app.script, id], input, 30_000), unknown, "unclosed pipe");
});
