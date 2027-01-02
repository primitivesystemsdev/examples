import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { PgBoss } from "pg-boss";
import { checkReport, NoNewJob, ReportQueueError, submitReport } from "./report.mts";

const [, , action, which] = process.argv;
if (process.argv.length !== 4 || (action !== "submit" && action !== "check") ||
    (which !== "first" && which !== "second")) {
  console.error("Usage: node trial.mts submit|check first|second");
  process.exit(2);
}

const { PGHOST: host, PGDATABASE: database } = process.env;
if (database !== "primitive_worker_demo" || !host?.startsWith("/") || /[,:]/.test(host)) {
  console.error("Use the local demo database and a Unix socket directory.");
  process.exit(2);
}

const reportId = which === "first"
  ? "00000000-0000-4000-8000-000000000001"
  : "00000000-0000-4000-8000-000000000002";
const accountId = "green";
const options = { host, database, max: 3, connectionTimeoutMillis: 3000 };
const pool = new Pool(options);
function connectionError() {
  console.error("Database error. Check the original request before continuing.");
  process.exitCode = 1;
}
pool.on("error", connectionError);

try {
  if (action === "check") {
    console.log(await checkReport(pool, accountId, reportId) ?? "missing");
  } else {
    const boss = new PgBoss({ ...options, createSchema: false, schedule: false, supervise: false });
    boss.on("error", connectionError);
    try {
      await boss.start();
      await boss.createQueue("build-report", { policy: "exclusive" });
      console.log(await submitReport(drizzle(pool), boss, accountId, reportId));
    } finally {
      await boss.stop({ graceful: false });
    }
  }
} catch (error) {
  if (error instanceof NoNewJob) {
    console.log(error.message);
  } else if (error instanceof ReportQueueError) {
    console.error(error.message);
    process.exitCode = 1;
  } else {
    console.error(`Outcome unknown. Run node trial.mts check ${which} in the original project and database.`);
    process.exitCode = 1;
  }
} finally {
  await pool.end();
}
