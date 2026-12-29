import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

test("staging never replaces a file and verification only reads", t => {
  const cwd = mkdtempSync(join(tmpdir(), "stage csv "));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  copyFileSync(new URL("./stage.mjs", import.meta.url), join(cwd, "stage.mjs"));
  const dir = join(cwd, "stream");
  mkdirSync(dir);
  const file = join(cwd, "April invoices.csv");
  const target = join(dir, "april.csv");
  const csv = "PRIVATE".padEnd(65535, "x") + "é\n";
  function run(args, code) {
    const r = spawnSync(process.execPath, ["stage.mjs", ...args], { cwd, encoding: "utf8", env: {}, timeout: 5000 });
    assert.equal(r.status, code);
    assert.doesNotMatch(r.stdout + r.stderr, /PRIVATE|April invoices/);
    if (code) assert.equal(r.stdout, "");
    else return JSON.parse(r.stdout);
  }
  writeFileSync(file, Buffer.from([255]));
  run(["april", file], 1);
  writeFileSync(file, csv);
  run(["../april", file], 1);
  run(["april", file, "--verify"], 1);
  assert.deepEqual(readdirSync(dir), []);
  assert.deepEqual(run(["april", file], 0), { id: "april", status: "staged" });
  assert.equal(statSync(target).mode & 0o077, 0);
  assert.deepEqual(run(["april", file, "--verify"], 0), { id: "april", status: "matches" });
  writeFileSync(file, csv.replace("PRIVATE", "CHANGED"));
  run(["april", file], 1);
  run(["april", file, "--verify"], 1);
  assert.equal(readFileSync(target, "utf8"), csv);
  assert.deepEqual(readdirSync(dir), ["april.csv"]);
  symlinkSync(file, join(dir, "may.csv"));
  run(["may", file], 1);
  run(["may", file, "--verify"], 1);
});
