// Server only. The caller checks current access and supplies the original draft.
import { isReportInput } from "../postgres-worker/input.mjs";
import { confirm, submit } from "../postgres-worker/queue.mjs";

function request(owner, id, month) {
  const input = { month };
  if (!isReportInput(input)) throw new TypeError("Expected a month in YYYY-MM format.");
  return { owner, id, input };
}

// Bind the queue's validated values to fixed Prisma statements. Only an insert
// by this transaction can approve a draft. An old pending job is insufficient.
export async function approveReport(db, owner, id, month) {
  const job = request(owner, id, month);
  return db.transaction(async tx => {
    const saved = await submit({
      async query(sql, values) {
        if (!sql.startsWith("INSERT INTO primitive_reports.jobs ") || values.length !== 3) {
          throw new Error("Unexpected queue write.");
        }
        const [account, key, input] = values;
        const insert = tx.raw.sql`
          INSERT INTO primitive_reports.jobs (owner, id, input) VALUES (${account}, ${key}, ${input})
          ON CONFLICT (owner, id) DO NOTHING RETURNING status
        `.returnsRow({ status: "pg/text@1" }).build();
        const rows = await tx.query(insert);
        if (rows.length !== 1) throw new Error("Request ID in use. Check the original report.");
        return { rows };
      },
    }, job);

    const count = await tx.orm.public.ReportDraft
      .where({ owner, id, month, approved: false })
      .updateAndCount({ approved: true });
    if (count !== 1) throw new Error("No matching draft to approve.");
    return saved;
  });
}

// One read checks the current approval and job together. confirm() compares
// the original input before returning a result, even for a completed report.
export async function confirmReport(db, owner, id, month) {
  return confirm({
    async query(sql, values) {
      if (!sql.startsWith("SELECT ") || values.length !== 2) {
        throw new Error("Unexpected queue read.");
      }
      const [account, key] = values;
      const read = db.raw.sql`
        SELECT j.input, j.status, j.result
        FROM primitive_reports.jobs AS j
        JOIN public."ReportDraft" AS d ON d.owner = j.owner AND d.id = j.id
          AND d.approved AND d.month = (j.input::json ->> 'month')
        WHERE j.owner = ${account} AND j.id = ${key}
      `.returnsRow({
        input: "pg/text@1", status: "pg/text@1", result: { codecId: "pg/text@1", nullable: true },
      }).build();
      return { rows: await db.query(read) };
    },
  }, request(owner, id, month));
}
