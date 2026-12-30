import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { installBills } from "../../postgres-report/install.mjs";
import { installActions } from "./install-actions.mjs";

function app(t, prefix = "") {
  const cwd = process.cwd();
  const dir = mkdtempSync(join(tmpdir(), "bills-app-"));
  t.after(() => {
    process.chdir(cwd);
    rmSync(dir, { recursive: true, force: true });
  });
  process.chdir(dir);
  writeFileSync("package.json", '{"type":"module"}');
  mkdirSync(prefix + "app/bills", { recursive: true });
  writeFileSync(prefix + "app/bills/page.tsx", "existing page");
  mkdirSync(prefix + "lib");
  installBills();
}

for (const prefix of ["", "src/"]) {
  test(`plan and install beside ${prefix}app/bills without loading the app`, t => {
    app(t, prefix);
    const dest = prefix + "app/_bills";
    assert.throws(() => installActions([]), /billing\.ts/);
    writeFileSync(prefix + "lib/billing.ts", 'throw new Error("never load me");');
    assert.ok(installActions([]).includes("--write " + dest));
    assert.throws(() => installActions(["--write", "../other"]), /exact planned/);
    assert.equal(existsSync(dest), false);

    installActions(["--write", dest]);
    const read = file => readFileSync(dest + "/" + file, "utf8");
    assert.deepEqual(readdirSync(dest).sort(), ["SavedBills.tsx", "actions.ts", "overdue.ts", "saved.ts"]);
    const queue = (prefix ? "../../../" : "../../") + "postgres-worker/server/queue.mjs";
    assert.ok(read("overdue.ts").includes(JSON.stringify(queue)));
    assert.ok(read("actions.ts").startsWith('"use server";'));
    assert.ok(readFileSync(new URL("README.md", import.meta.url), "utf8").includes(read("actions.ts")));
    assert.equal(readFileSync(prefix + "app/bills/page.tsx", "utf8"), "existing page");

    writeFileSync(dest + "/actions.ts", "custom");
    assert.throws(() => installActions(["--write", dest]), /existing|exists/);
    assert.equal(read("actions.ts"), "custom");
  });
}

test("reject links, conflicting layouts and a mismatched worker before writing", t => {
  app(t);
  const write = () => installActions(["--write", "app/_bills"]);
  symlinkSync("../package.json", "lib/billing.ts");
  assert.throws(write, /billing\.ts/);
  rmSync("lib/billing.ts");
  writeFileSync("lib/billing.ts", "");
  mkdirSync("src/app", { recursive: true });
  assert.throws(write, /exactly one/);
  rmSync("src/app", { recursive: true });
  symlinkSync("../lib", "app/_bills", "dir");
  assert.throws(write, /exists/);
  assert.deepEqual(readdirSync("lib"), ["billing.ts"]);
  rmSync("app/_bills");
  writeFileSync("postgres-worker/server/queue.mjs", 'throw new Error("wrong worker");');
  assert.throws(write, /queue.mjs differs/);
  assert.equal(existsSync("app/_bills"), false);
});
