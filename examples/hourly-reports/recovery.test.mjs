import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readFileSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const root = import.meta.dirname;

for (const hour of [1, 2]) {
  test(`a retry leaves the ${hour === 1 ? "missing" : "older"} queue alone`, (t) => {
    // A private child directory can resolve the example's installed dependencies.
    const cwd = mkdtempSync(join(root, ".hourly-test-"));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    for (const file of ["count.ts", "reports.mjs"]) copyFileSync(join(root, file), join(cwd, file));
    const queue = join(cwd, "first-job/requests.sqlite");
    const original = join(cwd, "completed.sqlite");
    const older = join(cwd, "first-hour.sqlite");

    function run(args, code = 0) {
      const child = spawnSync(process.execPath, args, { cwd, env: {}, encoding: "utf8", timeout: 15_000 });
      assert.equal(child.status, code, child.error?.message ?? child.stderr + child.stdout);
      return child.stdout;
    }
    const report = (action, code) => JSON.parse(run(["reports.mjs", action], code));
    function finish() {
      run(["reports.mjs", "save"]); // Discard the save response.
      const receipt = report("next", 1);
      assert.equal(receipt.status, "pending");
      run(["first-job/worker.mjs", "work-next", "--id", receipt.id]);
    }

    const history = join(cwd, "hourly-v1.sqlite");
    if (hour === 1) {
      // A premature save must leave the folder ready for setup.
      run(["reports.mjs", "save"], 1);
      assert.equal(existsSync(history), false);
    }
    const setup = run(["reports.mjs", "setup"]);
    assert.match(setup, /node reports\.mjs save/);
    assert.doesNotMatch(setup, /demo-1|sample\.json/);
    assert.equal(existsSync(queue), false);
    assert.equal(existsSync(history), false);
    assert.deepEqual(JSON.parse(run(["first-job/worker.mjs", "check-module"])), { status: "loaded" });
    finish();
    if (hour === 1) {
      // A queue without its matching history is not a new installation.
      const backup = join(cwd, "history.sqlite");
      const before = readFileSync(queue);
      renameSync(history, backup);
      run(["reports.mjs", "save"], 1);
      assert.equal(existsSync(history), false);
      assert.deepEqual(readFileSync(queue), before);
      renameSync(backup, history);
    } else {
      assert.equal(report("next").count, 1);
      copyFileSync(queue, older);
      finish();
    }

    // All writers have exited. Restore only the queue to an earlier point in time.
    renameSync(queue, original);
    if (hour === 2) copyFileSync(older, queue);
    const before = report("status");
    assert.equal(report("next", 1).status, "unknown");
    assert.equal(report("save", 1).status, "unknown");
    assert.deepEqual(report("status"), before);
    if (hour === 1) {
      assert.equal(existsSync(queue), false);
      renameSync(join(cwd, "first-job"), join(cwd, "backup"));
      run(["reports.mjs", "setup"], 1);
      assert.equal(existsSync(join(cwd, "first-job")), false);
      renameSync(join(cwd, "backup"), join(cwd, "first-job"));
    } else assert.deepEqual(readFileSync(queue), readFileSync(older));

    renameSync(original, queue);
    assert.equal(report("next").count, hour);
  });
}
