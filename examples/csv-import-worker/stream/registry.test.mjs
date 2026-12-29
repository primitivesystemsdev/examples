// Use the optional parser installed under stream/ and only the registry's files.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { constants, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";

test("the installed batch worker previews before billing and resumes the same file", t => {
  const root = new URL("../../../", import.meta.url);
  const { items } = JSON.parse(readFileSync(new URL("registry.json", root)));
  const matches = items.filter(item => item.name === "csv-batch-worker");
  assert.equal(matches.length, 1);
  const [{ dependencies, files }] = matches;
  assert.deepEqual(dependencies, ["csv-parse@7.0.3"]);
  assert.equal(files.length, 15);
  const app = mkdtempSync(join(import.meta.dirname, ".trial-"));
  t.after(() => rmSync(app, { recursive: true, force: true }));
  const cwd = join(app, "csv-batch-worker");
  for (const { path, type, target } of files) {
    assert.equal(type, "registry:file");
    assert.ok(target.startsWith("~/csv-batch-worker/"));
    for (const name of [path, target.slice(2)]) {
      assert.ok(name.split("/").every(part => /^(?!\.{1,2}$)[\w.-]+$/.test(part)));
    }
    const to = join(app, target.slice(2));
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(new URL(path, root), to, constants.COPYFILE_EXCL);
  }

  const read = name => readFileSync(join(cwd, name), "utf8");
  assert.match(read("README.md"), /node stream\/import\.mjs preview/);
  assert.ok(read(".gitignore").split("\n").includes("*.sqlite*"));
  const ignored = read("stream/.gitignore").split("\n");
  for (const rule of ["/*.csv", "/*.sqlite*", "/.trial-*/"]) assert.ok(ignored.includes(rule), rule);

  const run = (...args) => execFileSync(process.execPath, args, { cwd, env: {}, timeout: 15_000, encoding: "utf8" });
  const job = (command, ...flags) => JSON.parse(run("stream/import.mjs", command, "apr", ...flags));
  const file = join(app, "April invoices.csv");
  const rows = Array.from({ length: 501 }, (_, i) => `INV-${i},100,"two\nlines"\n`);
  writeFileSync(file, "invoice_id,amount_cents,note\n" + rows.join(""));
  assert.match(run("stream/try.mjs"), /Duplicate invoice at data record 5001/);
  run("stage.mjs", "apr", file);
  job("request");
  assert.equal(JSON.parse(run("stage.mjs", "apr", file, "--verify")).status, "matches");
  assert.equal(job("check").status, "pending");
  assert.deepEqual(job("preview"), { status: "previewed", rows: 501 });
  for (const name of ["billing.sqlite", "first-job/requests.sqlite"]) assert.ok(!existsSync(join(cwd, name)));
  const step = (action, ...args) => JSON.parse(run("stream/approval.mjs", action, "apr", file, ...args));
  const first = step("review");
  assert.equal(first.approval, "apr:0:500");
  step("approve", first.approval); // Lose the reply and reopen from another process.
  const saved = job("check");
  assert.equal(saved.status, "partial");
  assert.equal(saved.rows, 500);
  const next = step("review");
  assert.equal(next.approval, "apr:500:501");
  assert.equal(step("approve", first.approval).rows, 500);
  assert.equal(job("check").rows, 500);
  step("approve", next.approval);
  const done = job("check");
  assert.equal(done.status, "imported");
  assert.equal(done.rows, 501);
});
