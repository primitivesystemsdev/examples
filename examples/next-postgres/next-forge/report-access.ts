// Local exercise only. Copy to apps/app/lib/report-access.ts.
import "server-only";
import { auth } from "@repo/auth/server";
import { Pool } from "pg";

export const reportOrigin = "http://localhost:3000";
export const pool = new Pool({
  host: "127.0.0.1", database: "primitive_worker_demo", max: 2, connectionTimeoutMillis: 5000,
});
pool.on("error", () => console.error("An idle demo database connection closed."));

// The dashboard layout doesn't guard /reports. Recheck the active organization,
// signed-in user and separate report permission on every save and read.
export async function authorizedReportOwner(): Promise<string | null> {
  if (process.env.NODE_ENV === "production") return null;
  const { orgId, userId } = await auth();
  if (!orgId || !userId) return null;
  const { rows } = await pool.query<{ owner: string }>(
    `SELECT owner FROM primitive_reports.demo_access
     WHERE org_id = $1 AND user_id = $2 AND enabled`,
    [orgId, userId],
  );
  return rows.length === 1 && rows[0]?.owner === "demo-alice" ? "demo-alice" : null;
}
