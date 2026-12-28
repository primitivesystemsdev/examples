// Run only on a new, empty local database. See docs/retry-report.md.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { confirm, submit, workLongReport } from "./queue.mjs";

const { PGDATABASE: database, PGHOST: host, PGUSER: user } = process.env;
if (process.argv.length !== 3 || process.argv[2] !== "--disposable" ||
    database !== "primitive_claims_demo" || !host?.startsWith("/") || !user) {
  throw Error("Use --disposable, PGDATABASE=primitive_claims_demo, PGUSER and a local PGHOST socket directory.");
}

const { Pool } = await import("pg");
const options = { host, database, user, max: 1, connectionTimeoutMillis: 3000, statement_timeout: 5000 };
const a = new Pool(options);
const b = new Pool(options);

function report(input) {
  return { count: input.length, total: input.reduce((sum, n) => sum + n, 0) };
}

async function compete(id) {
  const job = { owner: "alice", id, input: [50, 75, 125] };
  assert.deepEqual(await submit(a, job), { status: "pending" });

  // Pause A inside the calculation. B has its own connection to the same queue.
  const started = Promise.withResolvers();
  const release = Promise.withResolvers();
  const first = workLongReport(a, async input => {
    started.resolve(input);
    await release.promise;
    return { count: 1, total: 999 }; // A stale answer must never reach the reader.
  });
  async function resume() {
    release.resolve();
    return first;
  }

  try {
    assert.deepEqual(await Promise.race([started.promise, first]), job.input);
    assert.deepEqual(await workLongReport(b, report), { status: "idle" });

    // Advance just this claim to expiry without sleeping for five minutes.
    const expired = await b.query(
      `UPDATE primitive_reports.jobs SET lease_until = clock_timestamp() - interval '1 second'
       WHERE owner = $1 AND id = $2 AND attempts = 1 AND lease_until > clock_timestamp()`,
      [job.owner, id],
    );
    assert.equal(expired.rowCount, 1);

    if (id === "expired") await resume();
    const second = await workLongReport(b, async input => {
      if (id === "retry-running") await resume();
      return report(input);
    });
    assert.deepEqual(second, { status: "succeeded" });
  } finally {
    // In the last case A resumes only after B commits. Also unblock A on failure.
    await resume();
  }

  assert.deepEqual(await first, { status: "lost" });
  const saved = await confirm(b, job);
  assert.deepEqual(saved, { status: "succeeded", result: { count: 3, total: 250 } });
  assert.deepEqual(await confirm(b, { ...job, owner: "bob" }), { status: "missing" });
  assert.deepEqual(await confirm(b, { ...job, input: [7] }), { status: "conflict" });
  console.log(id, "A lost, B succeeded, saved total", saved.result.total);
}

try {
  const { rows: [check] } = await a.query(`
    SELECT current_database() AS name, inet_server_addr() IS NULL AS local,
           NOT EXISTS (SELECT FROM pg_namespace WHERE nspname NOT IN ('public', 'information_schema')
                       AND nspname !~ '^pg_') AND
           NOT EXISTS (SELECT FROM pg_class WHERE relnamespace = 'public'::regnamespace) AS empty`);
  assert.deepEqual(check, { name: database, local: true, empty: true }, "Use a fresh private database.");
  await a.query(await readFile(new URL("./schema.sql", import.meta.url), "utf8"));
  for (const id of ["expired", "retry-running", "retry-complete"]) await compete(id);
  assert.deepEqual(await workLongReport(a, report), { status: "idle" });
} finally {
  await Promise.all([a.end(), b.end()]);
}
