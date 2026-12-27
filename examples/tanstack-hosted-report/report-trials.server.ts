// src/lib/report-trials.server.ts. Adapt these two existing server imports.
// pool is an autocommit pg.Pool on the primary. authorizedReportOwner(request)
// checks the live session, membership and report permission every time and
// returns the stable account + user key used at preparation, or null.
import { pool } from "./db.server";
import { authorizedReportOwner } from "./permissions.server";

// Exact public app origin, e.g. https://orders.example. Never derive from Host.
export const reportOrigin = process.env.REPORT_ORIGIN;

export function query(sql: string, values: unknown[]) {
  return pool.query(sql, values);
}

export async function authorize(request: Request, id: string, action: "check" | "approve") {
  const owner = await authorizedReportOwner(request);
  if (!owner) return null;

  const { rows } = await query(
    `SELECT 1 FROM report_trials WHERE owner_id = $1 AND request_id = $2
       AND ($3::text = 'check' OR ($3 = 'approve'
         AND receipt::jsonb->>'status' = 'prepared'
         AND spend_review_sha256 = receipt::jsonb->>'reviewSha256'))`,
    [owner, id, action],
  );
  if (rows.length !== 1) return null;

  // Separate server secrets from the same development project. Use Read only
  // for checks. Omit the Read and run key entirely on a check-only server.
  const read = process.env.REPORT_TRIAL_READ_KEY;
  const run = process.env.REPORT_TRIAL_RUN_KEY;
  if (!read || read === run) return null;
  const apiKey = action === "check" ? read : run;
  return apiKey ? { owner, apiKey } : null;
}
