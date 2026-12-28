type DB = {
  query(sql: string, values: string[]): Promise<{ rows: Record<string, unknown>[] }>;
};

// One row per ticket. opened_on is a date in the support team's calendar.
export async function buildReport(db: DB, { owner, input }: { owner: string; input: unknown }) {
  if (!input || typeof input !== "object" || Object.keys(input).length !== 1 ||
      !("before" in input) || typeof input.before !== "string" ||
      !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(input.before) ||
      !Number.isFinite(Date.parse(input.before)) ||
      new Date(input.before).toISOString().slice(0, 10) !== input.before) {
    throw new Error("Expected a calendar date.");
  }

  // A raw date becomes a Date in pg. Queue results must be plain JSON.
  const { rows } = await db.query(
    `SELECT CAST(count(*) AS integer) AS waiting,
            CAST(count(*) FILTER (WHERE priority = 'urgent') AS integer) AS urgent,
            to_char(min(opened_on), 'YYYY-MM-DD') AS oldest
       FROM public.support_tickets
      WHERE owner = $1 AND opened_on < $2
        AND first_reply_on IS NULL AND closed_on IS NULL`,
    [owner, input.before],
  );
  return rows[0];
}
