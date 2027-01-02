import "server-only";
import { authorizedReportOwner, pool } from "./report-access";

type Lookup =
  | { match: "one"; id: string; month: string }
  | { match: "none" | "multiple" | "denied" | "invalid" | "unknown" };

/** Find a committed monthly report on the signed-in page. Only confirm() checks its status. */
export async function findOrderReport(month: string): Promise<Lookup> {
  if (typeof month !== "string" || !/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    return { match: "invalid" };
  }
  try {
    const owner = await authorizedReportOwner();
    if (typeof owner !== "string" || !owner || owner !== owner.trim() || !owner.isWellFormed() ||
        /[\x00-\x1f\x7f]/.test(owner) || Buffer.byteLength(owner) > 256) return { match: "denied" };

    // The monthly queue stores this exact JSON text. Count all states, including failed jobs.
    const { rows } = await pool.query<{ id: string }>(
      `SELECT id FROM primitive_reports.jobs
       WHERE owner = $1 AND input COLLATE "C" = $2 LIMIT 2`,
      [owner, JSON.stringify({ month })],
    );
    if (await authorizedReportOwner() !== owner) return { match: "denied" };
    if (rows.length > 1) return { match: "multiple" };
    const job = rows[0];
    return job ? { match: "one", id: job.id, month } : { match: "none" };
  } catch {
    // A failed read tells us nothing about the original save.
    return { match: "unknown" };
  }
}
