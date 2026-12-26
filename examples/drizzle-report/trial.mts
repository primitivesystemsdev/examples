import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { approveReport, confirmReport } from "./report.mts";

const action = process.argv[2];
const host = process.env.PGHOST;
if (process.argv.length !== 3 || (action !== "approve" && action !== "check")) {
  console.error("Usage: node trial.mts approve|check");
  process.exit(2);
}
if (process.env.PGDATABASE !== "primitive_worker_demo" ||
    !host?.startsWith("/") || /[,:]/.test(host)) {
  console.error("Use PGDATABASE=primitive_worker_demo and set PGHOST to the local socket directory.");
  process.exit(2);
}

const client = postgres({
  host, database: "primitive_worker_demo", max: 1, connect_timeout: 5,
});
try {
  const db = drizzle(client);
  const run = action === "approve" ? approveReport : confirmReport;
  const reply = await run(db, "demo-alice", { id: "november", month: "2026-11" });
  console.log(JSON.stringify(reply));
} catch {
  console.error(action === "approve"
    ? "Approval uncertain. Use check with the original database before doing anything else."
    : "Could not confirm. Check database access and retry only the read.");
  process.exitCode = 1;
} finally {
  await client.end({ timeout: 2 });
}
