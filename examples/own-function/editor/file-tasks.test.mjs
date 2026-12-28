// Runs the real editor tasks against freshly generated invoice projects.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const generator = fileURLToPath(new URL("../../first-worker.mjs", import.meta.url));
const tasksFile = new URL("./file-tasks.json", import.meta.url);
const readTasks = (file) => JSON.parse(readFileSync(file, "utf8")).tasks;
const env = { PATH: `${dirname(process.execPath)}:/usr/bin:/bin` };
const answer = '{"count":3,"total":250}';
const pending = { id: "editor-demo", status: "pending" };
const conflict = { id: "editor-demo", status: "conflict" };
const succeeded = {
  id: "editor-demo", status: "succeeded", bytes: Buffer.byteLength(answer), sha256: hash("sha256", answer),
};
const pickupAndRead = ["primitive-run-saved", "primitive-read-saved"];
const savedOnly = ["primitive-confirm", ...pickupAndRead];
const labels = ["primitive-preview", "primitive-save", ...savedOnly];

const run = (cwd, command, args, input = "") =>
  spawnSync(command, args, { cwd, input, env, encoding: "utf8", timeout: 30_000 });

function ok(result) {
  assert.equal(result.status, 0, result.error?.message ?? result.stderr);
  return result.stdout.trim();
}

function project(t) {
  const root = mkdtempSync(join(tmpdir(), "editor tasks "));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  ok(run(root, process.execPath, [generator, "--init", "--example"]));
  const app = join(root, "invoice-worker");
  mkdirSync(join(app, ".vscode"));
  copyFileSync(tasksFile, join(app, ".vscode/tasks.json"));
  return app;
}

function runTask(app, label) {
  const matches = readTasks(join(app, ".vscode/tasks.json")).filter((task) => task.label === label);
  assert.equal(matches.length, 1, label);
  const [{ type, command, args, options }] = matches;
  assert.equal(type, "process");
  const expand = (value) => value.replaceAll("${workspaceFolder}", app);
  assert.equal(expand(options.cwd), app);
  return run(app, expand(command), args.map(expand));
}

// Every SQLite file with its bytes, so any write to the queue is visible.
const queue = (app) => readdirSync(app, { recursive: true })
  .filter((name) => name.includes(".sqlite")).sort()
  .map((name) => [name, readFileSync(join(app, name))]);

function confirms(app, expected) {
  const before = queue(app);
  assert.deepEqual(JSON.parse(ok(runTask(app, "primitive-confirm"))), expected);
  assert.deepEqual(queue(app), before, "primitive-confirm must not write to the queue");
}

function refuses(app, refused) {
  const before = queue(app);
  for (const label of refused) {
    const result = runTask(app, label);
    assert.ok(result.status > 0, `${label} must refuse: ${result.error?.message ?? result.stdout}`);
    assert.doesNotMatch(result.stdout + result.stderr, /total\D*250/, label);
    assert.deepEqual(queue(app), before, `${label} must not write to the queue`);
  }
}

test("the README downloads these tasks, which start Node directly and only when selected", () => {
  const readme = readFileSync(new URL("./README.md", import.meta.url), "utf8");
  const path = readme.match(/\/primitivesystemsdev\/examples\/main\/(\S+) -o \.vscode\/tasks\.json/)?.[1];
  assert.ok(path, "README.md must download tasks.json");
  assert.equal(new URL(path, new URL("../../../", import.meta.url)).href, tasksFile.href);

  const tasks = readTasks(tasksFile);
  assert.deepEqual(tasks.map((task) => task.label), labels);
  for (const { label, type, command, args, dependsOn, runOptions } of tasks) {
    assert.equal(type, "process", label);
    assert.equal(command, "node", label);
    assert.equal(args[0], "first-job/worker.mjs", label);
    assert.deepEqual(args.slice(-2), ["--input-file", "sample.json"], label);
    assert.equal(dependsOn, undefined, label);
    assert.equal(runOptions, undefined, label);
  }
});

const supported = ["darwin", "linux"].includes(process.platform);
test("the npm editor check finds the saved task even after a terminal success", { skip: !supported }, (t) => {
  const app = project(t);
  const readme = readFileSync(new URL("../../first-worker-package/README.md", import.meta.url), "utf8");
  const section = readme.split("### Use a file in an editor task")[1].split("\n### ")[0];
  const args = JSON.parse(section.match(/```json\n([^\n]+)\n```/)[1]);
  assert.deepEqual(args, readTasks(tasksFile).find(task => task.label === "primitive-confirm").args);
  const guide = readFileSync(join(app, "first-job/README.md"), "utf8");
  assert.ok(guide.includes("| `primitive-save` | `primitive-confirm` | `first-job` | `editor-demo` | `sample.json` |"));
  assert.ok(!guide.includes('"confirm", "demo-1"'));

  const input = readFileSync(join(app, "sample.json"));
  for (const action of ["request", "work-checked"]) {
    ok(run(app, process.execPath, ["first-job/worker.mjs", action, "demo-1"], input));
  }
  ok(runTask(app, "primitive-save")); // Discard the reply.
  const before = queue(app);
  assert.deepEqual(JSON.parse(ok(run(app, process.execPath, args))), pending);
  assert.deepEqual(queue(app), before);
});

test("editor file tasks run and read only the saved ID with its exact input", { skip: !supported, timeout: 120_000 }, (t) => {
  const app = project(t);
  const sample = join(app, "sample.json");
  const original = readFileSync(sample);
  // The same JSON value with only its final newline removed or added.
  const changed = original.at(-1) === 10 ? original.subarray(0, -1) : Buffer.concat([original, Buffer.from("\n")]);
  // The older job has its own input, so running it by mistake can't look like editor-demo.
  const worker = (...args) => ok(run(app, process.execPath, ["first-job/worker.mjs", ...args], '{"older":true}'));

  assert.equal(ok(runTask(app, "primitive-preview")), answer);
  assert.deepEqual(queue(app), []);
  worker("request", "older");
  const older = worker("status", "older");
  refuses(app, savedOnly); // Nothing is saved as editor-demo yet.

  ok(runTask(app, "primitive-save")); // Discard the reply, as if the editor closed.
  confirms(app, pending);
  refuses(app, ["primitive-read-saved"]);

  writeFileSync(sample, changed);
  confirms(app, conflict);
  refuses(app, ["primitive-save", ...pickupAndRead]);

  rmSync(sample);
  refuses(app, labels);

  writeFileSync(sample, original);
  confirms(app, pending);
  assert.deepEqual(JSON.parse(ok(runTask(app, "primitive-run-saved"))), succeeded);
  assert.equal(worker("status", "older"), older);
  assert.deepEqual(JSON.parse(worker("pending")), { ids: ["older"], more: false });
  confirms(app, succeeded);
  assert.equal(ok(runTask(app, "primitive-read-saved")), answer);

  const completed = queue(app);
  ok(runTask(app, "primitive-run-saved"));
  assert.equal(ok(runTask(app, "primitive-read-saved")), answer);
  assert.deepEqual(queue(app), completed);

  writeFileSync(sample, changed);
  confirms(app, conflict);
  refuses(app, pickupAndRead);

  const fresh = project(t);
  refuses(fresh, savedOnly);
  assert.deepEqual(queue(fresh), []);
});

test("the report tasks keep the invoice queue and input separate", { skip: !supported, timeout: 120_000 }, (t) => {
  const app = project(t);
  ok(runTask(app, "primitive-save"));
  const invoice = queue(app);
  const sample = readFileSync(join(app, "sample.json"));
  const report = readTasks(new URL("./report-tasks.json", import.meta.url));
  const file = join(app, ".vscode/tasks.json");
  const tasks = [...readTasks(file), ...report];
  assert.equal(new Set(tasks.map(task => task.label)).size, tasks.length);
  writeFileSync(file, JSON.stringify({ version: "2.0.0", tasks }));

  const [setup, ...steps] = report;
  assert.equal(setup.type, "process");
  assert.equal(setup.options.cwd, "${workspaceFolder}");
  assert.equal(setup.label, "primitive-report-setup");
  assert.equal(setup.command, "gh");
  assert.deepEqual(setup.args, ["first-worker", "init", "./src/report.ts#buildReport", "--name", "report"]);
  for (const task of report) {
    assert.equal(task.dependsOn, undefined);
    assert.equal(task.runOptions, undefined);
  }
  for (const task of steps) {
    assert.equal(task.command, "node");
    assert.equal(task.args[0], "first-job-report/worker.mjs");
  }

  // Use the generator directly so CI needs neither gh nor an extension install.
  mkdirSync(join(app, "src"));
  copyFileSync(new URL("../src/report.ts", import.meta.url), join(app, "src/report.ts"));
  const input = join(app, "report-input.json");
  const original = readFileSync(new URL("../sample.json", import.meta.url));
  const changed = Buffer.concat([original, Buffer.from("\n")]);
  writeFileSync(input, original);
  const init = () => run(app, process.execPath, [generator, "--init", "--from", ...setup.args.slice(2)]);
  const task = action => runTask(app, "primitive-report-" + action);
  const reply = action => JSON.parse(ok(task(action)));
  ok(init());
  const guide = readFileSync(join(app, "first-job-report/README.md"), "utf8");
  assert.ok(guide.includes("| `primitive-report-save` | `primitive-report-confirm` | `first-job-report` | `report-demo` | `report-input.json` |"));
  const preview = reply("preview");
  assert.equal(preview.p95Ms, 260);
  assert.equal(preview.overBudget, 2);
  assert.deepEqual(queue(app), invoice);
  ok(task("save")); // Lose the reply.
  const both = queue(app);
  assert.ok(init().status > 0);
  assert.deepEqual(reply("confirm"), { id: "report-demo", status: "pending" });
  writeFileSync(input, changed);
  assert.equal(reply("confirm").status, "conflict");
  assert.ok(task("run-saved").status > 0);
  assert.deepEqual(queue(app), both);
  writeFileSync(input, original);
  assert.equal(reply("run-saved").status, "succeeded");
  assert.deepEqual(reply("read-saved"), preview);
  writeFileSync(input, changed);
  assert.ok(task("read-saved").status > 0);
  assert.deepEqual(queue(app).filter(([path]) => path.startsWith("first-job/")), invoice);
  assert.deepEqual(readFileSync(join(app, "sample.json")), sample);
});
