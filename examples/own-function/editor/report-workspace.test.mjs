import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { choose } from "../../worker-planner/placement.mjs";

test("a new report workspace connects the decision to the existing manual tasks", t => {
  const base = mkdtempSync(join(tmpdir(), "report trial "));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const root = join(base, "new report");
  const create = path => spawnSync(process.execPath,
    [fileURLToPath(new URL("./report-workspace.mjs", import.meta.url)), path],
    { encoding: "utf8", env: {}, timeout: 10000 });
  const first = create(root);
  assert.equal(first.status, 0, first.stderr);
  assert.equal(create(root).status, 1);
  const link = join(base, "alias");
  symlinkSync(root, link, "dir");
  assert.equal(create(link).status, 1);

  const skill = ".github/skills/plan-latency-report/SKILL.md";
  const files = {
    "src/report.ts": "../src/report.ts",
    "report-input.json": "../sample.json",
    ".vscode/tasks.json": "report-tasks.json",
    [skill]: "plan-latency-report.md",
  };
  const written = readdirSync(root, { recursive: true, withFileTypes: true })
    .filter(item => !item.isDirectory())
    .map(item => join(item.parentPath, item.name));
  assert.deepEqual(written.sort(), Object.keys(files).map(name => join(root, name)).sort());
  for (const [path, source] of Object.entries(files)) {
    assert.deepEqual(readFileSync(join(root, path)), readFileSync(new URL(source, import.meta.url)));
  }

  const guide = readFileSync(join(root, skill), "utf8");
  assert.match(guide, /^---\nname: plan-latency-report\ndescription: [^\n]{1,1024}\n---\n/);
  const inputs = [...guide.matchAll(/^```json\n(.+)\n```$/gm)].map(match => JSON.parse(match[1]));
  assert.deepEqual(inputs.map(input => choose(input).path), ["existing_queue", "local_worker"]);
  assert.deepEqual(inputs[1], { ...inputs[0], existingQueueMeetsDeadline: false });
  const { tasks } = JSON.parse(readFileSync(join(root, ".vscode/tasks.json")));
  assert.equal(tasks.length, 6);
  for (const task of tasks) {
    assert.ok(guide.includes(task.label));
    assert.equal(task.type, "process");
    assert.equal(task.runOptions, undefined);
  }
});
