// Lose one approval reply, recover it, then finish 501 synthetic invoices in a temporary copy.
// Choose a full checkout or the standalone registry bundle. Both need csv-parse beside this script.
// In a full checkout, --next also reads progress through the Next.js GET handler.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { constants, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const registry = process.argv[2] === "--registry";
const withNext = process.argv[2] === "--next";
if (process.argv.length !== (registry || withNext ? 3 : 2)) {
  throw Error("Use node try-approval.mjs [--next | --registry] with synthetic invoices only.");
}
const generator = fileURLToPath(new URL("../../first-worker.mjs", import.meta.url));
if (!registry && !existsSync(generator)) throw Error("Use a full checkout or run the bundle with --registry.");
if (!existsSync(join(import.meta.dirname, "node_modules/csv-parse"))) {
  throw Error("Install csv-parse@7.0.3 beside the script first. See the README.");
}
process.umask(0o077);

const id = "demo";
const expected = Array.from({ length: 501 }, (_, i) => [`INV-${i + 1}`, i + 1]);
const csv = "invoice_id,amount_cents,note\n" +
  expected.map(([invoice, cents]) => `${invoice},${cents},"First line\nSecond line"\n`).join("");

// Inside stream/, the copied importer can resolve the installed csv-parse.
const cwd = mkdtempSync(join(import.meta.dirname, ".trial-"));
const source = join(cwd, "invoices.csv");
const billing = join(cwd, "billing.sqlite");

// Every call is a fresh process.
function run(args, stdout = "pipe") {
  const child = spawnSync(process.execPath, args, {
    cwd, env: {}, encoding: "utf8", stdio: ["ignore", stdout, "pipe"], timeout: 60_000,
  });
  assert.ifError(child.error);
  assert.equal(child.status, 0, child.stderr);
  return child.stdout;
}
const step = (action, ...approval) => ["stream/approval.mjs", action, id, source, ...approval];
const reply = (...args) => JSON.parse(run(step(...args)));

// Compare every saved ID and amount, then return the total read from SQLite.
function verifyBilling(count, batches) {
  const db = new DatabaseSync(billing, { readOnly: true });
  try {
    const rows = db.prepare("SELECT invoice_id, amount_cents FROM invoices ORDER BY rowid").all();
    assert.deepEqual(rows.map(row => [row.invoice_id, row.amount_cents]), expected.slice(0, count));
    assert.equal(db.prepare("SELECT count(*) n FROM imports").get().n, batches);
    return `${rows.length} invoices, ${rows.reduce((sum, row) => sum + row.amount_cents, 0)} cents`;
  } finally {
    db.close();
  }
}

// Call the real handler in this process. No server or Next.js app is involved.
let GET;
const progress = [];
async function checkProgress(when, status, checkpointRows) {
  if (!GET) return;
  const response = await GET(new Request("http://localhost/api/import-progress"));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body, { status, checkpointRows });
  progress.push(`GET ${when}: ${response.status} ${JSON.stringify(body)}`);
}

let first, next, partialTotal, finalTotal;
try {
  if (registry) {
    const { prepareRegistryTrial } = await import("./registry-trial.mjs");
    prepareRegistryTrial(cwd);
  } else {
    mkdirSync(join(cwd, "stream"));
    for (const name of ["app.mjs", "invoices.mjs", "stage.mjs", "stream/approval.mjs", "stream/import.mjs"]) {
      copyFileSync(new URL(`../${name}`, import.meta.url), join(cwd, name), constants.COPYFILE_EXCL);
    }
    run([generator, "--init", "--from", "./invoices.mjs#parseInvoices"]);
  }
  writeFileSync(source, csv, { flag: "wx" });
  if (withNext) {
    const { importProgress } = await import("./next/progress.ts");
    const owner = "demo-owner";
    GET = importProgress({ owner, id, file: source, directory: cwd }, async () => owner);
  }

  const start = reply("prepare");
  assert.deepEqual(start, { id, status: "pending", rows: 0, total: 501, approval: `${id}:0:500` });
  await checkProgress("before approval", "pending", 0);
  assert.equal(existsSync(billing), false);
  first = start.approval;

  // The approval succeeds. Only its stdout is discarded.
  assert.equal(run(step("approve", first), "ignore"), null);
  partialTotal = verifyBilling(500, 1);
  const committed = readFileSync(billing);
  await checkProgress("after lost reply", "partial", 500);

  // Review finds the saved batch and proposes the next range without applying it.
  const partial = { id, status: "partial", rows: 500 };
  const review = reply("review");
  assert.deepEqual(review, { ...partial, total: 501, approval: `${id}:500:501` });
  next = review.approval;

  // The same approval returns the saved result and leaves invoice 501 alone.
  assert.deepEqual(reply("approve", first), partial);
  await checkProgress("after repeat", "partial", 500);
  assert.deepEqual(readFileSync(billing), committed);
  verifyBilling(500, 1);

  // A real operator must authorize this second range separately.
  assert.notEqual(next, first);
  assert.deepEqual(reply("approve", next), { id, status: "imported", rows: 501 });
  await checkProgress("after final approval", "imported", 501);
  finalTotal = verifyBilling(501, 2);
} finally {
  rmSync(cwd, { recursive: true, force: true });
}

for (const line of progress) console.log(line);
console.log(`Reply lost for ${first}. Review the same upload first. Billing already had ${partialTotal}.`);
console.log(`Repeating ${first} left billing unchanged. Invoice 501 is still waiting.`);
console.log(`Invoice 501 needs its own approval, ${next}. Final billing has ${finalTotal}. Temporary copy removed.`);
