// Local fixture only. The process owner selects a synthetic session, never the MCP caller.
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { Pool } from "pg";
import { reportServer } from "./report-tool.mts";

const [session, ...extra] = process.argv.slice(2);
const host = process.env.PGHOST;
if (extra.length || !["original", "other", "changed", "revoked"].includes(session) ||
    process.env.PGDATABASE !== "primitive_worker_demo" ||
    !(host?.startsWith("/") || host === "127.0.0.1" || host === "::1")) {
  throw new Error("Expected a demo session and local primitive_worker_demo database.");
}
const pool = new Pool({
  max: 1, allowExitOnIdle: true, connectionTimeoutMillis: 3000,
  statement_timeout: 3000, options: "-c default_transaction_read_only=on",
});
pool.on("error", () => console.error("Demo connection closed."));
const owner = session === "other" ? "demo-bob" : "demo-alice";
let checks = 0;
serveStdio(() => reportServer(pool, async () => {
  if (session === "revoked" && ++checks > 1) return null;
  return { member: owner, owner, id: "november", month: session === "changed" ? "2026-10" : "2026-11" };
}));
