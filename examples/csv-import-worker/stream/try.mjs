// Preview a synthetic upload whose last invoice repeats the first, ten batches later.
// With --existing-billing, the last invoice repeats one already in billing instead.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { constants, copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const existing = process.argv[2] === "--existing-billing";
if (process.argv.length !== (existing ? 3 : 2)) {
  throw Error("Run stream/try.mjs without arguments or with --existing-billing. It uses only synthetic invoices.");
}
process.umask(0o077);
const id = "demo";
const count = 5001;
const prior = [`INV-${count}`, 250];
const invoices = Array.from({ length: count }, (_, i) =>
  `INV-${!existing && i === count - 1 ? 1 : i + 1},100,"First line\nSecond line"\n`);
const csv = "invoice_id,amount_cents,note\n" + invoices.join("");
const lineCount = csv.split("\n").length - 1;
const repeatLine = csv.slice(0, csv.lastIndexOf("INV-")).split("\n").length;

// Inside stream/, the copied importer can resolve the installed csv-parse.
const cwd = mkdtempSync(join(import.meta.dirname, ".trial-"));
const billing = join(cwd, "billing.sqlite");
const databases = () => [billing, join(cwd, "stream/progress.sqlite")].map(file => readFileSync(file));

function withBilling(options, use) {
  const db = new DatabaseSync(billing, options);
  try {
    return use(db);
  } finally {
    db.close();
  }
}

const run = (command, status, stderr, ...flags) =>
  runScript(["stream/import.mjs", command, id, ...flags], status, stderr);

function runScript(args, status, stderr) {
  const child = spawnSync(process.execPath, args, {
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
    ...(existing ? [["../stage.mjs", "stage.mjs"]] : []),
  ]) {
    copyFileSync(new URL(from, import.meta.url), join(cwd, to), constants.COPYFILE_EXCL);
  }
  if (existing) {
    // Seed only the table the billing check reads. No worker or queue is needed.
    withBilling({}, db => {
      db.exec("CREATE TABLE invoices (invoice_id TEXT PRIMARY KEY, amount_cents INTEGER NOT NULL) STRICT");
      db.prepare("INSERT INTO invoices VALUES (?, ?)").run(...prior);
    });
    writeFileSync(join(cwd, "second.csv"), csv, { flag: "wx" });
    assert.deepEqual(JSON.parse(runScript(["stage.mjs", id, "second.csv"], 0, "")), { id, status: "staged" });
  } else {
    writeFileSync(join(cwd, "stream", `${id}.csv`), csv, { flag: "wx" });
  }

  const pending = { id, status: "pending", rows: 0, offset: 0, size: Buffer.byteLength(csv) };
  assert.deepEqual(JSON.parse(run("request", 0, "")), pending);
  const problem = existing
    ? `Data record ${count} is already in billing. Check existing receipts. Do not submit it again.\n`
    : `Duplicate invoice at data record ${count}. First seen at data record 1.\n`;
  const before = existing && databases();
  if (existing) assert.deepEqual(JSON.parse(run("preview", 0, "")), { status: "previewed", rows: count });
  assert.equal(run("preview", 1, problem, ...(existing ? ["--check-billing"] : [])), "");

  // Exact listings also rule out the first-job/ queue and, by default, billing.sqlite.
  const extra = existing ? ["billing.sqlite", "second.csv", "stage.mjs"] : [];
  assert.deepEqual(readdirSync(cwd).sort(), ["invoices.mjs", "stream", ...extra].sort());
  assert.deepEqual(readdirSync(join(cwd, "stream")).sort(), [`${id}.csv`, "import.mjs", "progress.sqlite"]);
  assert.deepEqual(JSON.parse(run("check", 0, "")), pending);

  if (existing) {
    assert.deepEqual(databases(), before);
    const saved = withBilling({ readOnly: true }, db =>
      db.prepare("SELECT invoice_id, amount_cents FROM invoices").all());
    assert.deepEqual(saved.map(row => [row.invoice_id, row.amount_cents]), [prior]);
    console.log(`Billing starts with one invoice. Ordinary preview accepts a second file of ${count} unique invoices.`);
    console.log(`With --check-billing, preview refuses it. ${problem.trim()}`);
    console.log("Ten batches of 500 come before that record. None ran.");
    console.log("The upload is still pending. The original invoice is unchanged and still the only one in billing.");
  } else {
    console.log(`${count} invoices. The header and multiline notes bring the file to ${lineCount} lines.`);
    console.log(`${problem.trim()} The repeat starts on line ${repeatLine}.`);
    console.log(`In an empty database, ten batches of 500 could commit before the duplicate stops the import.`);
    console.log("After preview, the upload is still pending. No billing or queue files exist.");
  }
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
console.log("Temporary copy removed.");
