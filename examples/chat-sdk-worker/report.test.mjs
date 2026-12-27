import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { capacity } from "./capacity.mts";

test("a quiet slot can clear earlier work", () => {
  // Of LL, LH, HL, HH only LH and HH end with tickets waiting.
  assert.deepEqual(capacity({ perSlot: 8, arrivals: [[6, 10], [6, 10]] }), { late: 2, patterns: 4 });
  assert.throws(() => capacity({ perSlot: 8, arrivals: Array(23).fill([1, 3]) }));
});

test("check after losing the entire first reply, even after the bot restarts", async t => {
  // Generate a separate worker. Never open the example user's own first-job/.
  const cwd = mkdtempSync(join(import.meta.dirname, ".capacity-test-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const file of ["capacity.mts", "report.mjs", "offline.mjs"]) {
    copyFileSync(join(import.meta.dirname, file), join(cwd, file));
  }
  const run = (...args) => execFileSync(process.execPath, args,
    { cwd, encoding: "utf8", timeout: 20000, env: {} }).trim();
  const worker = action => JSON.parse(run("first-job/worker.mjs", action));
  run(fileURLToPath(import.meta.resolve("@primitivesystemsdev/first-worker/examples/first-worker.mjs")),
    "--init", "--from", "./capacity.mts#capacity", "--separate-state");
  worker("prepare-state");

  const { command, snapshot } = await import(pathToFileURL(join(cwd, "offline.mjs")));
  const queue = join(cwd, "first-job/state/requests.sqlite");
  const state = () => [statSync(queue).mtimeMs, readFileSync(queue)];
  const status = options => command("status peak", options).then(calls => calls.at(-1).text);
  const before = state();
  assert.match(await status(), /^Unconfirmed/);
  assert.match((await command("request peak", { user: "U009" })).at(-1).text, /^Plan unavailable/);
  assert.match(await status({ loadPlan: () => null }), /^Plan unavailable/);
  assert.match((await command("request peak U001")).at(-1).text, /^Use /);
  assert.deepEqual(state(), before);

  run("offline.mjs", "request"); // Discard stdout. That bot and all its in-memory state are gone.
  assert.match(run("offline.mjs", "status"), /^Saved/);
  // A redelivered command and a second invocation race against an existing receipt.
  const retries = await Promise.all([command("request peak"), command("request peak")]);
  for (const retry of retries) assert.match(retry.at(-1).text, /^Saved/);
  assert.deepEqual(worker("summary"), { pending: 1, completed: 0 });
  const pending = state();
  const changed = { loadPlan: () => Buffer.from("{}") };
  assert.match(await status(changed), /^Different plan/);
  assert.match((await command("request peak", changed)).at(-1).text, /^Different plan/);
  assert.match(await status({ loadPlan: () => null }), /^Plan unavailable/);
  assert.deepEqual(state(), pending);

  assert.equal(worker("work-next").status, "succeeded");
  const done = state();
  const expected = "Finished. Work carried over in 863820 of 1048576 patterns.";
  assert.equal(run("offline.mjs", "status"), expected);
  const calls = await command("status peak", { channel: "C009" });
  assert.deepEqual(calls.map(c => c.method), ["users.info", "chat.postEphemeral"]);
  assert.deepEqual(calls.at(-1), { method: "chat.postEphemeral", user: "U001", channel: "C009", text: expected });

  // Even another authorized reader with identical data cannot see this job.
  for (const change of [{ user: "U009" }, { team: "T009" }, { app: "A009" }]) {
    assert.match(await status({ ...change, loadPlan: () => snapshot }), /^Unconfirmed/);
  }
  assert.match(await status({ loadPlan: () => { throw Error("private failure"); } }), /^Unconfirmed/);
  assert.deepEqual(state(), done);
  assert.equal(run("offline.mjs", "request"), expected);
  assert.deepEqual(worker("summary"), { pending: 0, completed: 1 });
});
