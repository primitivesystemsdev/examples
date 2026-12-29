// Preview a synthetic upload whose last invoice repeats the first, ten batches later.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { constants, copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

if (process.argv.length !== 2) throw Error("Run stream/try.mjs without arguments. It uses only synthetic invoices.");
process.umask(0o077);
const id = "demo";
const count = 5001;
const invoices = Array.from({ length: count }, (_, i) =>
  `INV-${i % (count - 1) + 1},100,"First line\nSecond line"\n`);
const csv = "invoice_id,amount_cents,note\n" + invoices.join("");
const lineCount = csv.split("\n").length - 1;
const repeatLine = csv.slice(0, csv.lastIndexOf("INV-")).split("\n").length;

// Inside stream/, the copied importer can resolve the installed csv-parse.
const cwd = mkdtempSync(join(import.meta.dirname, ".trial-"));

function run(command, status, stderr) {
  const child = spawnSync(process.execPath, ["stream/import.mjs", command, id], {
    cwd, env: {}, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
    timeout: 15_000, killSignal: "SIGKILL",
  });
  assert.ifError(child.error);
  assert.equal(child.stderr, stderr);
  assert.equal(child.status, status);
  return child.stdout;
}

try {
  mkdirSync(join(cwd, "stream"));
  for (const [from, to] of [
    ["../invoices.mjs", "invoices.mjs"], ["import.mjs", "stream/import.mjs"],
  ]) {
    copyFileSync(new URL(from, import.meta.url), join(cwd, to), constants.COPYFILE_EXCL);
  }
  writeFileSync(join(cwd, "stream", `${id}.csv`), csv, { flag: "wx" });

  const pending = { id, status: "pending", rows: 0, offset: 0, size: Buffer.byteLength(csv) };
  assert.deepEqual(JSON.parse(run("request", 0, "")), pending);
  const problem = `Duplicate invoice at data record ${count}. First seen at data record 1.\n`;
  assert.equal(run("preview", 1, problem), "");

  // Exact listings also rule out billing.sqlite and the first-job/ queue.
  assert.deepEqual(readdirSync(cwd).sort(), ["invoices.mjs", "stream"]);
  assert.deepEqual(readdirSync(join(cwd, "stream")).sort(), [`${id}.csv`, "import.mjs", "progress.sqlite"]);
  assert.deepEqual(JSON.parse(run("check", 0, "")), pending);

  console.log(`${count} invoices. The header and multiline notes bring the file to ${lineCount} lines.`);
  console.log(`${problem.trim()} The repeat starts on line ${repeatLine}.`);
  console.log(`In an empty database, ten batches of 500 could commit before the duplicate stops the import.`);
  console.log("After preview, the upload is still pending. No billing or queue files exist.");
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
console.log("Temporary copy removed.");
