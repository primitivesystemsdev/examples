// Pass a pg.Pool pointed at the primary. The server supplies an authorized
// owner and id, plus the month the user confirmed.
import { isReportInput } from "../postgres-worker/input.mjs";
import { confirm, submit } from "../postgres-worker/queue.mjs";

function fail(code, message, cause) {
  return Object.assign(new Error(message, { cause }), { code });
}

function reportJob(owner, id, month) {
  const input = { month };
  if (!isReportInput(input)) throw fail("INVALID_JOB", "Invalid report month.");
  return { owner, id, input };
}

// submit accepts a matching existing job. An approval needs a new row, so
// refuse when its INSERT returns none.
function insertOnly(client) {
  return {
    async query(text, values) {
      const saved = await client.query(text, values);
      if (!saved.rows.length) throw fail("APPROVAL_REFUSED", "A job already exists for this draft.");
      return saved;
    },
  };
}

export async function approveReport(pool, owner, id, month) {
  const job = reportJob(owner, id, month);
  const client = await pool.connect();
  // pg also emits a lost connection as an event, which would crash the process
  // without a listener. The failed query reports the error to the caller.
  const ignore = () => {};
  client.on("error", ignore);
  let committing = false;
  let reusable = false;

  try {
    await client.query("BEGIN");
    const draft = await client.query(
      `UPDATE public."ReportDraft" SET approved = true
       WHERE owner = $1 AND id = $2 AND month = $3 AND NOT approved`,
      [owner, id, month],
    );
    if (draft.rowCount !== 1) throw fail("APPROVAL_REFUSED", "No matching unapproved draft.");
    const saved = await submit(insertOnly(client), job);

    committing = true;
    const { command } = await client.query("COMMIT");
    if (command !== "COMMIT") throw new Error("PostgreSQL did not confirm the commit.");
    reusable = true;
    return saved;
  } catch (error) {
    if (committing) {
      throw fail("APPROVAL_UNKNOWN", "The approval may have committed. Call confirmReport.", error);
    }
    // Reuse the client only after a clean refusal and rollback. Closing it
    // rolls back every other failure.
    if (error.code === "APPROVAL_REFUSED") {
      await client.query("ROLLBACK").then(() => { reusable = true; }, ignore);
    }
    throw error;
  } finally {
    client.release(!reusable);
    client.off("error", ignore);
  }
}

export async function confirmReport(pool, owner, id, month) {
  const job = reportJob(owner, id, month);
  // confirm sends one SELECT with owner and id as $1 and $2. Wrap it so the
  // draft and job are read in the same statement.
  const approvedOnly = {
    query: (text, values) => pool.query(
      `SELECT job.* FROM (${text}) AS job
       WHERE EXISTS (
         SELECT 1 FROM public."ReportDraft"
         WHERE owner = $1 AND id = $2 AND month = $3 AND approved
       )`,
      [...values, month],
    ),
  };
  return confirm(approvedOnly, job);
}
