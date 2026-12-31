import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import { copyFile, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";

const id = "stock-320";

test("refuse unsafe calls, then recover a lost reply from a new process", async (t) => {
  const cwd = await mkdtemp(join(import.meta.dirname, ".stock-client-"));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  for (const file of ["risk.ts", "local.ts", "stock-client.ts"])
    await copyFile(join(import.meta.dirname, file), join(cwd, file));

  function run(...args: string[]) {
    return execFileSync(process.execPath, args, { cwd, env: {}, encoding: "utf8", timeout: 10_000 });
  }
  function client(...args: string[]) {
    return spawnSync(process.execPath, ["stock-client.ts", ...args], {
      cwd, env: {}, encoding: "utf8", timeout: 45_000,
    });
  }
  function readSaved() {
    const { status, stdout, stderr } = client();
    assert.equal(status, 0, stderr);
    return JSON.parse(stdout);
  }
  function assertRefused(result: ReturnType<typeof client>, status: number, message: RegExp) {
    assert.equal(result.status, status);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, message);
    assert.doesNotMatch(result.stderr, /^\s+at /m);
  }
  run(join(import.meta.dirname, "../first-worker.mjs"), "--init", "--from", "./risk.ts#runRisk");

  assertRefused(client("--read-only"), 2, /^Run node /);
  assertRefused(client("request", "extra"), 2, /^Run node /);
  assertRefused(client(), 1, /Could not verify stock-320/);

  // An older server ignores the flag and still offers the request tool.
  const server = await readFile(join(cwd, "local.ts"), "utf8");
  const older = server.replace('if (!values["read-only"])', "if (true)");
  assert.notEqual(older, server);
  await writeFile(join(cwd, "local.ts"), older);
  assertRefused(client(), 1, /No tool was called/);
  await writeFile(join(cwd, "local.ts"), server);
  assert.deepEqual(JSON.parse(run("first-job/worker.mjs", "pending")), { ids: [], more: false });

  // Throw away the first reply. Only the exit code is checked.
  assert.equal(client("request").status, 0);
  assert.deepEqual(readSaved(), { id, status: "pending" });

  // The trusted worker step is manual. No client or MCP server is running.
  const receipt = JSON.parse(run("first-job/worker.mjs", "work-next", "--id", id));
  const report = { stock: 320, months: 100_000, shortages: 26_805 };
  const json = JSON.stringify(report);
  assert.deepEqual(receipt, {
    id, status: "succeeded", bytes: Buffer.byteLength(json), sha256: hash("sha256", json),
  });
  assert.deepEqual(readSaved(), { ...receipt, report });

  // A report can look plausible and still belong to a different receipt.
  const changed = server.replace("report: checked.data", "report: { ...checked.data, shortages: 1 }");
  assert.notEqual(changed, server);
  await writeFile(join(cwd, "local.ts"), changed);
  assertRefused(client(), 1, /Could not verify stock-320/);
  await writeFile(join(cwd, "local.ts"), server);
  assert.deepEqual(readSaved(), { ...receipt, report });
  assert.deepEqual(JSON.parse(run("first-job/worker.mjs", "pending")), { ids: [], more: false });
});
