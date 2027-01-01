import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { findPackageJSON } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

test("recovers a lost save, refuses changed orders and rereads the result", (t) => {
  const packageJson = findPackageJSON("@primitivesystemsdev/first-worker", import.meta.url);
  assert.ok(packageJson, "Install the workspace devDependencies first");
  const cli = join(dirname(packageJson), "examples/first-worker.mjs");

  const cwd = mkdtempSync(join(tmpdir(), "dispatch-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const name of ["plan.mts", "orders.json", "job.mjs"]) {
    copyFileSync(new URL(name, import.meta.url), join(cwd, name));
  }

  const run = (args, input) => {
    const result = spawnSync(process.execPath, args, {
      cwd, env: {}, input, stdio: "pipe", encoding: "utf8", timeout: 15_000, killSignal: "SIGKILL",
    });
    assert.ifError(result.error);
    return result;
  };
  const succeed = (args, input) => {
    const { status, stdout, stderr } = run(args, input);
    assert.equal(status, 0, stderr);
    return stdout;
  };

  succeed([cli, "--init", "--from", "./plan.mts#splitOrders"]);
  const ordersPath = join(cwd, "orders.json");
  const original = readFileSync(ordersPath, "utf8");

  // Drop the save output, then recover its status in a fresh process.
  succeed(["job.mjs", "request"]);
  assert.equal(succeed(["job.mjs", "confirm"]), "shift-1 pending\n");

  const marker = "1987";
  const times = JSON.parse(original);
  times[0] = Number(marker); // Still a valid duration, but a different order.
  const changed = JSON.stringify(times);
  assert.notEqual(changed, original);
  writeFileSync(ordersPath, changed);
  const refused = run(["job.mjs", "work-checked"]);
  assert.ok(refused.status > 0, "Changed orders must be refused");
  assert.equal(refused.stdout, "");
  assert.ok(!refused.stderr.includes(marker), "The refusal must not echo input");

  writeFileSync(ordersPath, original);
  assert.equal(succeed(["job.mjs", "confirm"]), "shift-1 pending\n");
  assert.equal(succeed(["job.mjs", "work-checked"]), "shift-1 succeeded\n");

  for (let read = 0; read < 2; read++) {
    const output = succeed(["first-job/worker.mjs", "result-checked", "shift-1"], original);
    assert.deepEqual(JSON.parse(output), [
      { orders: [1, 2], minutes: 15 },
      { orders: [3, 4, 5], minutes: 15 },
    ]);
  }
});
