type DB = {
  query(sql: string, values: string[]): Promise<{ rows: Record<string, unknown>[] }>
}

export async function buildReport(db: DB, job: { owner: string, input: unknown }) {
  const { owner, input } = job
  if (!input || typeof input !== "object" || Object.keys(input).length !== 1 ||
      !("before" in input) || typeof input.before !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(input.before)) {
    throw new Error("Expected a cutoff date")
  }
  const { rows } = await db.query(
    `SELECT count(*)::int AS overdue
       FROM public.sample_bills
      WHERE owner = $1 AND due < $2::date AND NOT paid`,
    [owner, input.before],
  )
  return rows[0]
}
