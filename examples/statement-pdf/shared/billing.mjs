// Call once from the app's approval transaction, after it has authorized and
// frozen these billing rows. Never take the approval fields from the PDF request.
export async function copyApprovedPages(client, { account, revision, month, pageCount }) {
  if (!Number.isInteger(pageCount) || pageCount < 1 || pageCount > 16) {
    throw new RangeError("Expected 1 to 16 approved sites");
  }

  // Read the whole revision, including an extra row to detect overflow.
  // The target keys and checks enforce distinct sites and pages 1..pageCount.
  const { rows } = await client.query(`
    WITH lines AS (
      SELECT month, page, code, received, picked, returns
      FROM billing.approved_usage
      WHERE account = $1 AND revision = $2
      LIMIT 17
    ), header AS (
      INSERT INTO statement_pdf.approved_statements (account, revision, month, page_count)
      SELECT $1, $2, $3, $4
      WHERE (SELECT count(*) FROM lines) = $4::integer
        AND NOT EXISTS (SELECT FROM lines WHERE month IS DISTINCT FROM $3)
      RETURNING 1
    )
    INSERT INTO statement_pdf.statement_pages
      (account, revision, page_count, page, code, received, picked, returns)
    SELECT $1, $2, $4, page, code, received, picked, returns
    FROM lines CROSS JOIN header
    RETURNING 1`, [account, revision, month, pageCount]);

  if (rows.length !== pageCount) throw new Error("Billing rows do not match the approval");
}
