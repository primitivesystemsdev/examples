// Read every page and its current permission in one statement. Reporting access
// per page, instead of filtering on it, keeps a revoked site from vanishing silently.
const QUERY = `
  SELECT s.month, s.page_count, p.page, p.code, p.received, p.picked, p.returns,
         EXISTS (
           SELECT 1 FROM statement_pdf.site_access a
           WHERE a.viewer = $1 AND a.account = p.account AND a.code = p.code
         ) AS allowed
  FROM statement_pdf.approved_statements s
  JOIN statement_pdf.statement_pages p USING (account, revision)
  WHERE s.account = $2 AND s.revision = $3
  ORDER BY p.page
  LIMIT 51
`;

// Pass a pg Pool, or a client outside any transaction, so each call sees current access.
// Take viewerId from the authenticated session. Database errors reject.
export function postgresStatementLoader(client, { viewerId, account, revision }) {
  const keys = [viewerId, account, revision];
  return async () => {
    // PostgreSQL text cannot hold NUL, so such a key can never match.
    if (!keys.every((key) => typeof key === "string" && key.length && !key.includes("\0"))) return null;
    const { rows } = await client.query(QUERY, keys);
    if (
      !rows.length ||
      rows.length > 50 ||
      rows.length !== rows[0].page_count ||
      rows.some((row, i) => row.page !== i + 1 || row.allowed !== true)
    ) {
      return null;
    }

    // Page and field order both contribute to the worker's request ID.
    return {
      month: rows[0].month,
      account,
      sites: rows.map(({ code, received, picked, returns }) => ({ code, received, picked, returns })),
    };
  };
}
