// Run after installing the two pinned packages in README.md.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  appendFileSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
  realpathSync, rmSync, symlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

test("a rehearsal uses its own queue and keeps an interrupted save readable", t => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), "shop example "));
  t.after(() => rmSync(root, { recursive: true }));
  const temp = join(root, "private");
  const app = join(root, "apps/web");
  const existing = join(app, "forecast-worker/first-job/requests.sqlite");
  mkdirSync(temp);
  mkdirSync(dirname(existing), { recursive: true });
  writeFileSync(existing, "keep");
  for (const file of ["rehearse.mjs", "visit.mts", "routes.mts", "watch.mjs"]) {
    copyFileSync(join(import.meta.dirname, file), join(app, file));
  }
  // Hoist Hono and link First Worker into the app.
  const hono = dirname(dirname(fileURLToPath(import.meta.resolve("hono"))));
  const worker = dirname(fileURLToPath(import.meta.resolve("@primitivesystemsdev/first-worker/package.json")));
  mkdirSync(join(root, "node_modules"));
  symlinkSync(hono, join(root, "node_modules/hono"), "dir");
  mkdirSync(join(app, "node_modules/@primitivesystemsdev"), { recursive: true });
  symlinkSync(worker, join(app, "node_modules/@primitivesystemsdev/first-worker"), "dir");
  function run(...args) {
    return spawnSync(process.execPath, args, {
      cwd: root, env: { TMPDIR: temp }, encoding: "utf8", timeout: 120_000,
    });
  }
  const script = join(app, "rehearse.mjs");
  const passed = run(script);
  assert.equal(passed.status, 0, passed.stderr);
  assert.match(passed.stdout, /Read again: 200 succeeded, 6\.23% stockout risk/);
  assert.deepEqual(readdirSync(temp), []);

  // Fail after the real handler has accepted the synthetic request.
  appendFileSync(join(app, "visit.mts"), '\nif (action === "save") throw new Error("child detail");\n');
  const failed = run(script);
  assert.equal(failed.status, 1);
  assert.match(failed.stderr, /node visit\.mts read/);
  assert.doesNotMatch(failed.stderr, /child detail/);
  const [kept] = readdirSync(temp);
  const read = run(join(temp, kept, "visit.mts"), "read");
  assert.equal(read.status, 0, read.stderr);
  assert.equal(read.stdout.trim(), "202 pending");

  // A different local version must not silently fall through to the hoisted one.
  mkdirSync(join(app, "node_modules/hono"));
  writeFileSync(join(app, "node_modules/hono/package.json"), '{"name":"hono","version":"4.0.0"}');
  const wrong = run(script);
  assert.equal(wrong.status, 1);
  assert.match(wrong.stderr, /hono@5\.0\.5/);
  assert.deepEqual(readdirSync(temp), [kept]);
  assert.equal(readFileSync(existing, "utf8"), "keep");
});
