// For a saved receipt. Keep this file beside route.mjs and load.mjs.
// app/api/statements/[account]/[revision]/pdf/route.js (Node, Cache Components off)
//
//   import { nextStatementDownload } from "@/lib/statements/postgres/next-download.mjs";
//   import { hostedPickup } from "@/lib/statements/postgres/pickup.mjs";
//   import { pool, readSession, reader } from "@/lib/statements/access";
//
//   export const runtime = "nodejs";
//   export const dynamic = "force-dynamic";
//   export const GET = nextStatementDownload({
//     client: pool, readSession, statementResponse: hostedPickup(pool, reader),
//   });
//
// Supply a primary pool, a read-only SDK client and a fresh server session lookup.
// Mount only GET. Keep the same account and revision link after a lost reply.
import { postgresStatementRoute } from "./route.mjs";

const empty = (status, extra) => new Response(null, {
  status, headers: { "Cache-Control": "private, no-store", ...extra },
});

export function nextStatementDownload({ client, readSession, statementResponse }) {
  return async function GET(request, { params }) {
    if (request.method !== "GET") return empty(405, { Allow: "GET" });
    try {
      const { account, revision } = await params;
      if (typeof account !== "string" || typeof revision !== "string") return empty(404);

      // Route params exclude the Next.js basePath. Give the existing loader its
      // canonical path but keep the original NextRequest for every permission check.
      const path = "/statements/" + encodeURIComponent(account) + "/" + encodeURIComponent(revision);
      const handle = postgresStatementRoute({
        client, readSession: () => readSession(request), statementResponse,
      });
      return handle(new Request(new URL(path, request.url)));
    } catch {
      return empty(503);
    }
  };
}
