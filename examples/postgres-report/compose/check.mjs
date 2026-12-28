import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, readFileSync } from "node:fs";

assert.equal(process.cwd(), "/app/run");
const read = file => readFileSync(file, "utf8");
const cli = JSON.parse(read("../node_modules/@primitivesystemsdev/first-worker/package.json"));
assert.equal(cli.version, "0.55.0");
copyFileSync("../bills.mts", "bills.mts");
execFileSync(process.execPath, [
  "../node_modules/.bin/primitive-first-worker", "--init", "--postgres", "--report", "./bills.mts#buildReport",
], { env: {}, timeout: 15000, stdio: ["ignore", "ignore", "inherit"] });

const server = "postgres-worker/server/";
function run(file, args, input = "", expected = 0) {
  const child = spawnSync(process.execPath, [server + file, ...args], {
    input, encoding: "utf8", timeout: 15000, stdio: ["pipe", "pipe", "inherit"],
  });
  if (child.error) throw child.error;
  assert.equal(child.status, expected, [file, ...args].join(" "));
  return JSON.parse(child.stdout);
}
const job = JSON.parse(read(server + "job.json"));
assert.deepEqual(run("report.mjs", []), { status: "loaded", schema: job.schema });

// Use the generated loopback-only pool. It verifies PostgreSQL 17 and the demo database.
const { pool } = await import("./run/postgres-worker/server/pool.mjs");
try {
  await pool.query(read(server + "schema.sql"));
  await pool.query(`
    CREATE TABLE public.sample_bills (owner text NOT NULL, due date NOT NULL, paid boolean NOT NULL);
    INSERT INTO public.sample_bills VALUES
      ('alice', '2026-10-11', false), ('alice', '2026-11-30', false),
      ('alice', '2026-12-01', false), ('alice', '2026-11-10', true),
      ('bob',   '2026-11-18', false);
  `);
} finally {
  await pool.end();
}

const id = "due-1";
const input = '{"before":"2026-12-01"}';
const confirm = (owner, code = 0, body = input) => run("demo.mjs", ["confirm", id, owner], body, code);

// Lose Alice's JSON reply. The next process can only read the original request.
execFileSync(process.execPath, [server + "demo.mjs", "submit", id, "alice"], {
  input, timeout: 15000, stdio: ["pipe", "ignore", "inherit"],
});
assert.deepEqual(confirm("alice"), { status: "pending" });
assert.deepEqual(confirm("alice", 3, '{"before":"2026-12-02"}'), { status: "conflict" });
assert.deepEqual(confirm("bob", 4), { status: "missing" });
assert.deepEqual(run("demo.mjs", ["submit", id, "bob"], input), { status: "pending" });

// Each worker can take either owner's job. Confirm each result independently.
for (let pass = 0; pass < 2; pass++) {
  assert.deepEqual(run("service.mjs", ["--once"]), { status: "succeeded" });
}
const alice = confirm("alice");
const bob = confirm("bob");
assert.deepEqual(alice, { status: "succeeded", result: { overdue: 2 } });
assert.deepEqual(bob, { status: "succeeded", result: { overdue: 1 } });
console.log(JSON.stringify({ status: "verified", id, alice: alice.result.overdue, bob: bob.result.overdue }));
