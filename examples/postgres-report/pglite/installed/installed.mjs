// Save a report request, let the process exit, then finish it from another one.
// Local exercise with synthetic bills only.
//
// Copy this file into a fresh folder on macOS or Linux with Node 24.24+ (24.x)
// or 26.15.1+ (26.x). Install these exact versions there as local dependencies.
//   @primitivesystemsdev/first-worker@0.76.0  @electric-sql/pglite@0.6.4
//
//   node installed.mjs start     {"status":"pending"}
//   node installed.mjs confirm   {"status":"pending","now":2}
//   node installed.mjs work      {"status":"succeeded"}
//   node installed.mjs confirm   {"status":"succeeded","saved":2,"now":2}
//   node installed.mjs pay       {"paid":1}
//   node installed.mjs confirm   {"status":"succeeded","saved":2,"now":1}
//
// Run one command at a time. Two processes must not open the same PGlite data.
// After start, read query.mts, queue.mjs and schema.sql in
// saved-report-demo/postgres-worker/server. Those are the files that run here.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readFileSync, rmdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const demo = join(import.meta.dirname, "saved-report-demo");
const server = join(demo, "postgres-worker", "server");
const busy = join(demo, "running");
const ready = join(demo, "ready");
const alice = { owner: "alice", id: "due-1", input: { before: "2026-12-01" } };

class Stop extends Error {}
function check(ok, message) {
  if (!ok) throw new Stop(message);
}

function isPackage(manifest, name, version) {
  const pkg = JSON.parse(readFileSync(manifest, "utf8"));
  return pkg.name === name && pkg.version === version;
}

function installed(name, version) {
  const root = join(import.meta.dirname, "node_modules", name);
  const manifest = join(root, "package.json");
  check(existsSync(manifest) && isPackage(manifest, name, version),
    `Install ${name}@${version} beside this script first.`);
  return root;
}

function fingerprint() {
  const hash = createHash("sha256");
  for (const name of ["query.mts", "queue.mjs", "schema.sql"]) hash.update(readFileSync(join(server, name)));
  return hash.digest("hex");
}

// Only reopen a private directory where start finished and the code is unchanged.
function requireReady() {
  const info = lstatSync(demo, { throwIfNoEntry: false });
  check(info?.isDirectory() && info.uid === process.getuid() && (info.mode & 0o077) === 0 && existsSync(ready),
    "No completed private demo here. Run start in a fresh folder.");
  const data = join(demo, "data");
  for (const dir of [data, join(demo, "postgres-worker"), server]) {
    check(lstatSync(dir, { throwIfNoEntry: false })?.isDirectory(), "The demo folder has changed. Stop here.");
  }
  for (const file of [ready, join(data, "PG_VERSION"), ...["query.mts", "queue.mjs", "schema.sql"].map(f => join(server, f))]) {
    check(lstatSync(file, { throwIfNoEntry: false })?.isFile(), "The demo is incomplete. Stop here.");
  }
  check(readFileSync(ready, "utf8") === fingerprint(),
    "The generated worker changed after start. Use a new folder.");
}

// Each command opens the saved database, does one thing and closes it.
async function withWorker(run) {
  try {
    mkdirSync(busy, { mode: 0o700 });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    throw new Stop("Another command may be using this demo. Wait for it to finish before retrying.");
  }
  try {
    return await openAndRun(run);
  } finally {
    rmdirSync(busy);
  }
}

async function openAndRun(run) {
  const queue = await import(pathToFileURL(join(server, "queue.mjs")));
  const { buildReport } = await import(pathToFileURL(join(server, "query.mts")));
  const { PGlite } = await import("@electric-sql/pglite");
  const db = await PGlite.create(join(demo, "data"));
  const calculate = (input, { owner }) => db.transaction(async tx => {
    await tx.exec("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY");
    return buildReport(tx, { owner, input });
  });
  try {
    return await run({ db, queue, calculate });
  } finally {
    await db.close();
  }
}

async function start(worker) {
  check(!lstatSync(demo, { throwIfNoEntry: false }),
    "saved-report-demo already exists. Run confirm. If start was interrupted, use a new folder.");
  mkdirSync(demo, { mode: 0o700 });

  const cli = join(worker, "examples", "first-worker.mjs");
  const init = spawnSync(process.execPath, [cli, "--init", "--postgres", "--bills"],
    { cwd: demo, stdio: "ignore" });
  check(init.status === 0, "The installed CLI could not create the worker. Check your Node version.");
  const bundled = readFileSync(join(worker, "examples/postgres-report/compose/bills.mts"));
  check(readFileSync(join(server, "query.mts")).equals(bundled),
    "The generated query does not match the installed package.");

  const saved = await withWorker(async ({ db, queue }) => {
    await db.exec(readFileSync(join(server, "schema.sql"), "utf8"));
    await db.exec(`
      CREATE TABLE public.sample_bills (owner text NOT NULL, due date NOT NULL, paid boolean NOT NULL);
      INSERT INTO public.sample_bills VALUES
        ('alice', '2026-10-11', false), ('alice', '2026-11-30', false),
        ('alice', '2026-12-01', false), ('alice', '2026-11-10', true),
        ('bob',   '2026-11-18', false);
    `);
    return queue.submit(db, alice);
  });
  // Written last, so an interrupted start is never mistaken for a finished one.
  writeFileSync(ready, fingerprint(), { flag: "wx", mode: 0o600 });
  return saved;
}

function work() {
  return withWorker(async ({ db, queue, calculate }) => {
    const pass = await queue.workOne(db, calculate);
    check(["succeeded", "idle"].includes(pass.status), `This pass ended as ${pass.status}. Run confirm next.`);
    return pass;
  });
}

// Compare the saved answer with a fresh count of Alice's bills.
function confirm() {
  return withWorker(async ({ db, queue, calculate }) => {
    const { status, result } = await queue.confirm(db, alice);
    check(["pending", "succeeded"].includes(status), `Alice's due-1 request is ${status}. Stop and investigate.`);
    const now = await calculate(alice.input, alice);
    return { status, saved: result?.overdue, now: now.overdue };
  });
}

function pay() {
  return withWorker(async ({ db, queue }) => {
    const { status } = await queue.confirm(db, alice);
    check(status === "succeeded", "Run work first so there is a saved count to compare.");
    const { rows } = await db.query(
      `UPDATE public.sample_bills SET paid = true
        WHERE owner = $1 AND due = $2 AND NOT paid RETURNING due`,
      [alice.owner, "2026-11-30"],
    );
    return { paid: rows.length };
  });
}

try {
  const commands = { start, work, confirm, pay };
  const [name, ...extra] = process.argv.slice(2);
  check(typeof process.getuid === "function", "Use macOS or Linux for this local demo.");
  check(Object.hasOwn(commands, name) && !extra.length, "Usage: node installed.mjs start|work|confirm|pay");
  const worker = installed("@primitivesystemsdev/first-worker", "0.76.0");
  installed("@electric-sql/pglite", "0.6.4");
  if (name !== "start") requireReady();
  console.log(JSON.stringify(await commands[name](worker)));
  process.exitCode = 0;
} catch (error) {
  // Unexpected errors can contain local paths, so print only their code.
  console.error(error instanceof Stop ? error.message : `Stopped on ${error?.code ?? error?.name ?? "an error"}.`);
  process.exitCode = 1;
}
