// Run with node --test examples/postgres-service/prepare.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const prepare = fileURLToPath(new URL("prepare.mjs", import.meta.url));
const sample = readFileSync(new URL("fly/fly.example.toml", import.meta.url), "utf8");
const blueprint = readFileSync(new URL("render-worker.yaml", import.meta.url), "utf8");
const command = "node postgres-worker/server/service.mjs";
const entry = "postgres-worker/server";

function app(t) {
  const root = mkdtempSync(join(tmpdir(), "report worker "));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = join(root, entry);
  mkdirSync(dir, { recursive: true });
  for (const name of ["input.mjs", "queue.mjs", "report.mts"]) {
    copyFileSync(new URL("../postgres-worker/" + name, import.meta.url), join(dir, name));
  }
  for (const file of ["fly.toml", "render-worker.yaml"]) {
    writeFileSync(join(root, file), "# existing configuration");
  }
  return {
    root, dir,
    run(action, expected) {
      const result = spawnSync(process.execPath, [prepare, action], {
        cwd: root, env: {}, encoding: "utf8", timeout: 5000,
      });
      assert.ifError(result.error);
      assert.equal(result.status, expected, result.stderr);
      for (const file of ["fly.toml", "render-worker.yaml"]) {
        assert.equal(readFileSync(join(root, file), "utf8"), "# existing configuration");
      }
      return result;
    },
  };
}

test("stage once and check the worker without importing the app pool", t => {
  const { dir, run } = app(t);
  assert.ok(sample.split("\n").includes(`  worker = "${command}"`));
  assert.ok(blueprint.split("\n").includes(`    startCommand: ${command}`));
  assert.ok(run("--stage", 0).stdout.includes(command));
  assert.equal(run("--stage", 0).stdout.trim(), command);
  assert.match(run("--check", 1).stderr, /pool\.mjs/);
  writeFileSync(join(dir, "pool.mjs"), 'throw Error("must not load")');
  assert.ok(run("--check", 0).stdout.includes(command));
  assert.deepEqual(readFileSync(join(dir, "service.mjs")), readFileSync(new URL("service.mjs", import.meta.url)));
});

test("leave existing worker code alone", t => {
  const { dir, run } = app(t);
  const file = join(dir, "service.mjs");
  writeFileSync(file, "// customized");
  assert.match(run("--stage", 1).stderr, /differs/);
  assert.equal(readFileSync(file, "utf8"), "// customized");
});

test("stop before staging against a different queue", t => {
  const { dir, run } = app(t);
  writeFileSync(join(dir, "queue.mjs"), "// other queue");
  assert.match(run("--stage", 1).stderr, /queue\.mjs differs/);
  assert.throws(() => readFileSync(join(dir, "service.mjs")), { code: "ENOENT" });
});

test("the worker command starts at the app root and drains on SIGTERM", { skip: process.platform === "win32" }, t => {
  const { root, dir, run } = app(t);
  run("--stage", 0);
  writeFileSync(join(dir, "pool.mjs"), `
    import { EventEmitter } from "node:events";
    export const pool = new EventEmitter();
    pool.query = async () => {
      console.log("checked");
      setImmediate(() => process.kill(process.pid, "SIGTERM"));
      return { rows: [] };
    };
    pool.end = async () => console.log("closed");
  `);
  const [, entryPoint] = sample.match(/^  worker = "node ([^"]+)"$/m);
  assert.equal(entryPoint, `${entry}/service.mjs`);
  const result = spawnSync(process.execPath, [entryPoint], {
    cwd: root, env: {}, encoding: "utf8", timeout: 5000, killSignal: "SIGKILL",
  });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, "Report worker polling.\nchecked\nclosed\n");
});
