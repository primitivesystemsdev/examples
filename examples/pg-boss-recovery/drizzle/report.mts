// Call on the server. Authorize the account again for every check.
import { sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { pgTable, text, uuid } from "drizzle-orm/pg-core";
import type { Pool } from "pg";
import { fromDrizzle, type PgBoss } from "pg-boss";

const requests = pgTable("report_requests", {
  id: uuid("id").primaryKey(),
  accountId: text("account_id").notNull(),
});

export class NoNewJob extends Error {}
export class ReportQueueError extends Error {}

export async function submitReport<T extends Record<string, unknown>>(
  db: NodePgDatabase<T>, boss: PgBoss, accountId: string, reportId: string,
) {
  // createQueue leaves an existing queue's policy in place.
  const queue = "build-report";
  if ((await boss.getQueue(queue))?.policy !== "exclusive") {
    throw new ReportQueueError("No request sent. Check that build-report is a dedicated exclusive queue.");
  }
  return db.transaction(async (tx) => {
    await tx.insert(requests).values({ id: reportId, accountId });
    const id = await boss.send(queue, { reportId }, {
      db: fromDrizzle(tx, sql),
      id: reportId,
      singletonKey: accountId,
    });
    // A second job for a busy account can resolve to null. Undo the insert.
    if (id === null) throw new NoNewJob("No new job. The request rolled back.");
    return id;
  });
}

export async function checkReport(pool: Pool, accountId: string, reportId: string) {
  const { rows } = await pool.query<{ id: string }>(
    "SELECT id FROM report_requests WHERE account_id = $1 AND id = $2",
    [accountId, reportId],
  );
  return rows[0]?.id ?? null;
}
