// Each write runs in its own process. Keep its exit code but discard its reply.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

if (process.argv.length !== 2) throw Error("Run try.mjs without arguments. It uses only the sample invoices.");
process.umask(0o077);
const id = "apr";
const cwd = mkdtempSync(join(tmpdir(), "csv-import-try-"));
const billing = join(cwd, "billing.sqlite");

function run(args, { input, stdout = "ignore" } = {}) {
  const child = spawnSync(process.execPath, args, {
    cwd, input, env: {}, encoding: "utf8", stdio: ["pipe", stdout, "pipe"],
    timeout: 15_000, killSignal: "SIGKILL",
  });
  assert.ifError(child.error);
  assert.equal(child.status, 0, child.stderr);
  return child.stdout;
}

// Opening SQLite in write mode would create a database before the import.
function totals() {
  if (!existsSync(billing)) return { count: 0, cents: 0 };
  const db = new DatabaseSync(billing, { readOnly: true });
  try {
    assert.deepEqual(db.prepare("SELECT id FROM imports").all().map(row => row.id), [id]);
    const invoices = db.prepare("SELECT * FROM invoices ORDER BY invoice_id").all();
    assert.deepEqual(invoices.map(row => [row.invoice_id, row.amount_cents, row.batch]),
      [["INV-101", 1250, id], ["INV-102", 900, id], ["INV-103", 350, id]]);
    return db.prepare("SELECT count(*) AS count, sum(amount_cents) AS cents FROM invoices").get();
  } finally {
    db.close();
  }
}

function reopen(step, expected) {
  const reply = JSON.parse(run(["app.mjs", "status", id], { stdout: "pipe" }));
  assert.deepEqual(reply, { id, ...expected });
  assert.equal(existsSync(billing), reply.status === "imported");
  const { count, cents } = totals();
  assert.equal(cents, reply.status === "imported" ? 2500 : 0);
  const rows = reply.rows ? ` (${reply.rows} rows)` : "";
  console.log(`After ${step}, ${id} is ${reply.status}${rows}. Billing has ${count} invoices and ${cents} cents.`);
}

try {
  for (const name of ["app.mjs", "invoices.mjs", "invoices.csv"]) {
    copyFileSync(new URL(name, import.meta.url), join(cwd, name));
  }
  run([join(import.meta.dirname, "../first-worker.mjs"), "--init", "--from", "./invoices.mjs#parseInvoices"]);

  console.log(`Dropping each reply and checking ${id} in a new process.`);
  const upload = join(cwd, "invoices.csv");
  run(["app.mjs", "request", id], { input: readFileSync(upload) });
  unlinkSync(upload); // Only the temporary upload. The worker must use the saved bytes.
  reopen("save", { status: "pending" });

  run(["first-job/worker.mjs", "work-next", "--id", id]);
  reopen("validation", { status: "validated", rows: 3 });

  run(["app.mjs", "apply", id]);
  reopen("apply", { status: "imported", rows: 3 });
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
console.log("Temporary copy removed.");
