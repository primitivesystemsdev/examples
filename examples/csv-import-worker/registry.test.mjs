// Exercise the shadcn target layout without an install or the source checkout's generator.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { constants, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";

test("the installed CSV worker distinguishes a validated file from an imported batch", t => {
  const root = new URL("../../", import.meta.url);
  const { items } = JSON.parse(readFileSync(new URL("registry.json", root)));
  const matches = items.filter(item => item.name === "csv-import-worker");
  assert.equal(matches.length, 1);
  const { files } = matches[0];
  assert.equal(files.length, 11);
  const cwd = mkdtempSync(join(tmpdir(), "invoice app "));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const prefix = "~/csv-import-worker/";
  for (const { path, type, target } of files) {
    assert.equal(type, "registry:file");
    assert.ok(target.startsWith(prefix));
    const relative = target.slice(prefix.length);
    for (const name of [path, relative]) {
      assert.ok(name.split("/").every(part => /^(?!\.{1,2}$)[\w.-]+$/.test(part)));
    }
    const to = join(cwd, relative);
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(new URL(path, root), to, constants.COPYFILE_EXCL);
  }

  const run = (args, input) => execFileSync(process.execPath, args, { cwd, env: {}, input, timeout: 15_000 });
  const csv = readFileSync(join(cwd, "invoices.csv"));
  const check = () => JSON.parse(run(["app.mjs", "check", "apr"], csv));
  run(["app.mjs", "request", "apr"], csv);
  assert.deepEqual(check(), { id: "apr", status: "pending" });
  run(["first-job/worker.mjs", "work-next", "--id", "apr"]);
  assert.deepEqual(check(), { id: "apr", status: "validated", rows: 3 });
  assert.equal(existsSync(join(cwd, "billing.sqlite")), false);
  run(["app.mjs", "apply-checked", "apr"], csv); // Lose the reply, then reopen from a separate process.
  assert.deepEqual(check(), { id: "apr", status: "imported", rows: 3 });
});
