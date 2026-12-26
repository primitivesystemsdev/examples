// Server only. Recheck permission and derive owner from the session on each call.
import { and, eq } from "drizzle-orm";
import { boolean, pgSchema, pgTable, text } from "drizzle-orm/pg-core";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { isReportInput } from "../postgres-worker/input.mjs";
import { confirm, submit } from "../postgres-worker/queue.mjs";

// Query mappings only. Use draft.sql and schema.sql to create the demo tables.
const drafts = pgTable("ReportDraft", {
  owner: text("owner").notNull(),
  id: text("id").notNull(),
  month: text("month").notNull(),
  approved: boolean("approved").notNull(),
});
const jobs = pgSchema("primitive_reports").table("jobs", {
  owner: text("owner").notNull(),
  id: text("id").notNull(),
  input: text("input").notNull(),
  status: text("status").notNull().default("pending"),
  result: text("result"),
});

export type Approval = Pick<typeof drafts.$inferSelect, "id" | "month">;

function request(owner: string, { id, month }: Approval) {
  const input = { month };
  if (!isReportInput(input)) throw new TypeError("Expected a month in YYYY-MM format.");
  return { owner, id, input };
}

export async function approveReport<T extends Record<string, unknown>>(
  db: PostgresJsDatabase<T>, owner: string, approval: Approval,
) {
  const job = request(owner, approval);
  return db.transaction(async tx => {
    const updated = await tx.update(drafts).set({ approved: true }).where(and(
      eq(drafts.owner, owner), eq(drafts.id, job.id),
      eq(drafts.month, job.input.month), eq(drafts.approved, false),
    )).returning({ id: drafts.id });
    if (updated.length !== 1) throw new Error("No matching unapproved draft.");

    // Use the queue's validated key and canonical JSON. A matching old job
    // cannot approve a draft. Throw inside the transaction to undo the update.
    return submit({
      async query(statement, values) {
        const [account, id, input] = values ?? [];
        if (!statement.startsWith("INSERT INTO primitive_reports.jobs ") ||
            values?.length !== 3 || !account || !id || !input) {
          throw new Error("Unexpected queue write.");
        }
        const rows = await tx.insert(jobs).values({ owner: account, id, input })
          .onConflictDoNothing().returning({ status: jobs.status });
        if (rows.length !== 1) throw new Error("Job already exists. Check the original draft.");
        return { rows };
      },
    }, job);
  });
}

// The join checks the approved draft and its job in the same snapshot.
// confirm compares the stored input before exposing a completed result.
export async function confirmReport<T extends Record<string, unknown>>(
  db: PostgresJsDatabase<T>, owner: string, approval: Approval,
) {
  const job = request(owner, approval);
  return confirm({
    async query(statement, values) {
      const [account, id] = values ?? [];
      if (!statement.startsWith("SELECT ") || values?.length !== 2 || !account || !id) {
        throw new Error("Unexpected queue read.");
      }
      const rows = await db.select({ input: jobs.input, status: jobs.status, result: jobs.result })
        .from(jobs).innerJoin(drafts, and(eq(drafts.owner, jobs.owner), eq(drafts.id, jobs.id)))
        .where(and(eq(jobs.owner, account), eq(jobs.id, id),
          eq(drafts.month, job.input.month), eq(drafts.approved, true)))
        // The separate pg worker cannot invalidate Drizzle's query cache.
        .$withCache(false);
      return { rows };
    },
  }, job);
}
