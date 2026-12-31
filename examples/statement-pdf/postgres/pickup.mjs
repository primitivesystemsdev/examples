// Server only. Serves a PDF from a run your operator already submitted and recorded.
// Apply schema.sql, then receipt.sql. In a Next.js app/statements/[account]/[revision]/route.js
//
//   const reader = new Jobs({ baseUrl, apiKey: readOnlyKey, retries: 0, timeoutMs: 3000 });
//   export const GET = postgresStatementRoute({
//     client: pool, readSession, statementResponse: hostedPickup(pool, reader),
//   });
//
// In plain Node, pass Web Requests to the same handler. Without origin, the route refuses POST.
// The reader needs only the "read" scope and serves one approved project.
//
// Only approve PDFs up to 256 KiB. The SDK buffers the download before verification.
// The last access check happens after download, before building the response.
import { hostedStatementResponse } from "../hosted.mjs";

const QUERY = `
  SELECT a.approval, a.plan #>> '{params,idempotencyKey}' AS idempotency_key,
         r.run_id, r.version_id, r.job
  FROM statement_pdf.hosted_approvals a
  LEFT JOIN statement_pdf.hosted_receipts r USING (account, revision)
  WHERE a.account = $1 AND a.revision = $2
`;

// Pass a pg Pool, or a client outside any transaction. The route supplies the authorized
// loader and the trusted account and revision. Database errors reject and become its 503.
export function hostedPickup(client, reader) {
  return async function statementResponse(method, loadApproved, { account, revision }) {
    if (method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET" } });

    const { rows: [row] } = await client.query(QUERY, [account, revision]);
    if (!row || row.approval.revision !== revision) return new Response(null, { status: 404 });

    // No receipt means the submission outcome is unknown, so the reader returns 409.
    const receipt = row.run_id === null
      ? null
      : { id: row.run_id, versionId: row.version_id, job: row.job };

    // This loads current access before any provider call and again before delivery.
    // The input hash covers the account, so another account's approval returns 404.
    return hostedStatementResponse(
      reader, row.approval, { idempotencyKey: row.idempotency_key, receipt }, loadApproved,
    );
  };
}
