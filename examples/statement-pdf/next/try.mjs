// Offline walkthrough. Lose a POST reply, then recover the same PDF without a second POST.
// Run node next/try.mjs [--save] after installing the locked dependencies.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { snapshot } from "../fixture.mjs";
import { render } from "../jobs/statements.ts";
import { statementRoute } from "./statement.mjs";
import { getStatement } from "./status.mjs";

const [flag, ...extra] = process.argv.slice(2);
if (extra.length || (flag !== undefined && flag !== "--save")) {
  throw new Error("Use node next/try.mjs [--save]");
}

// Use a new private folder and remove this trial’s queue on exit.
const root = join(import.meta.dirname, "..");
const dir = mkdtempSync(join(root, ".statement-try-"));
process.once("exit", () => rmSync(dir, { recursive: true, force: true }));
process.once("SIGINT", () => process.exit(130));
process.once("SIGTERM", () => process.exit(143));

// Generate the real SQLite queue and worker.
mkdirSync(join(dir, "jobs"));
for (const name of ["local.mts", "sqlite-loader.mjs", "jobs/statements.ts"]) {
  copyFileSync(join(root, name), join(dir, name));
}
const run = (...args) => execFileSync(process.execPath, args, {
  cwd: dir, env: {}, encoding: "utf8", timeout: 30_000,
});
run(join(root, "../first-worker.mjs"), "--init", "--from", "./local.mts#renderStatement", "--name", "statements");
const worker = () => JSON.parse(run("first-job-statements/worker.mjs", "work-next")).status;

// Stand in for the app's database with one approved revision and a grant for each site.
const { account, month, sites } = snapshot;
const revision = "r7";
const db = new DatabaseSync(":memory:");
db.exec(`
  CREATE TABLE approved_statements(account, revision, month, page_count);
  CREATE TABLE statement_pages(account, revision, page, code, received, picked, returns);
  CREATE TABLE site_access(viewer, account, code);
`);
db.prepare("INSERT INTO approved_statements VALUES (?,?,?,?)").run(account, revision, month, sites.length);
for (const [i, site] of sites.entries()) {
  db.prepare("INSERT INTO statement_pages VALUES (?,?,?,?,?,?,?)")
    .run(account, revision, i + 1, site.code, site.received, site.picked, site.returns);
  db.prepare("INSERT INTO site_access VALUES (?,?,?)").run("reader", account, site.code);
}

// Call the real route directly. The session is synthetic and only one POST is authorized.
const origin = "https://statements.invalid";
process.env.STATEMENT_ORIGIN = origin;
process.env.STATEMENT_PDF_DIR = dir;
let posts = 0;
const handle = statementRoute({
  database: () => db,
  readSession: () => ({ sessionId: "demo", viewerId: "reader", accountId: account }),
  canSubmit: () => ++posts === 1,
});
function send(path, { method }) {
  assert.equal(path, `/api/statements/${account}/${revision}/pdf`);
  return handle(new Request(origin + path, { method, headers: { origin } }), {
    params: Promise.resolve({ account, revision }),
  });
}
async function check(expected) {
  const result = await getStatement({ account, revision, fetchImpl: send });
  assert.equal(result.state, expected);
  assert.equal(Boolean(result.blob), expected === "ready");
  console.log(`GET ${revision}  ${result.state}. ${result.message}`);
  return result;
}

// Ignore the reply, even its status. The next GET must find the saved job.
await send(`/api/statements/${account}/${revision}/pdf`, { method: "POST" });
console.log(`POST ${revision}  reply lost (simulated)`);
await check("pending");

assert.equal(worker(), "succeeded");
console.log("Worker finished the saved job in a separate process.");

const { blob } = await check("ready");
const pdf = new Uint8Array(await blob.arrayBuffer());
assert.deepEqual(pdf, await render(snapshot, new AbortController().signal));
console.log(`PDF  ${sites.length} pages, ${pdf.length} bytes, exact match with the approved snapshot`);
if (flag) {
  const file = join(root, "next-statement.pdf");
  writeFileSync(file, pdf, { flag: "wx", mode: 0o600 });
  console.log("Saved next-statement.pdf");
}

db.prepare("DELETE FROM site_access WHERE code = ?").run(sites[0].code);
console.log(`Access  ${sites[0].code} revoked (simulated)`);
await check("unavailable");

db.close();
assert.equal(posts, 1);
assert.equal(worker(), "idle");
console.log("Done  1 POST, 1 PDF job, nothing left in the queue");
