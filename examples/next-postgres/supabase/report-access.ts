// Local orders exercise. Copy to lib/report-access.ts in the with-supabase starter.
import "server-only";
import { Pool } from "pg";
import { createClient } from "@/lib/supabase/server";

export const reportOrigin = "http://localhost:3000";
export const pool = new Pool({
  host: "127.0.0.1", database: "primitive_worker_demo", max: 2, connectionTimeoutMillis: 5000,
});
pool.on("error", () => console.error("An idle demo database connection closed."));

export async function authorizedReportOwner(): Promise<string | null> {
  const allowed = process.env["REPORT_USER_ID"];
  if (process.env.NODE_ENV !== "development" || !allowed) return null;

  // Read this request's cookies, including on GET and after a fresh sign-in.
  const client = await createClient();
  const { data, error } = await client.auth.getUser();
  if (error) {
    if (error.name === "AuthSessionMissingError" || error.status === 401 || error.status === 403) return null;
    throw new Error("Could not verify the report user.");
  }
  const user = data.user;
  // Keep the UUID as the owner. Changing the grant must never transfer an old job.
  return user && !user.is_anonymous && user.id === allowed ? user.id : null;
}
