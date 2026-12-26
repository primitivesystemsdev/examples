// Run one action per process. Only point this demo at a fresh local database.
// approve tries to save. check only reads, so it is safe after a restart.
import { Pool } from "pg";
import { approveReport, confirmReport } from "./report.mjs";

const action = process.argv[2];
const host = process.env.PGHOST;
if (process.argv.length !== 3 || !["approve", "check"].includes(action)) {
  console.error("Usage: node trial.mjs approve|check");
  process.exit(2);
}
if (process.env.PGDATABASE !== "primitive_worker_demo" ||
    !(host?.startsWith("/") || host === "127.0.0.1" || host === "::1")) {
  console.error("Set PGDATABASE=primitive_worker_demo and PGHOST to your local socket directory or loopback IP.");
  process.exit(2);
}

const pool = new Pool({ max: 1, connectionTimeoutMillis: 5000 });
pool.on("error", () => console.error("An idle database connection closed."));

try {
  const run = action === "approve" ? approveReport : confirmReport;
  console.log(JSON.stringify(await run(pool, "demo-alice", "november", "2026-11")));
} catch {
  console.error(action === "approve"
    ? "The approval may or may not have been saved. Run node trial.mjs check before doing anything else."
    : "Could not check the approval. Check the database and schema, then run node trial.mjs check again.");
  process.exitCode = 1;
} finally {
  await pool.end();
}
