import { postgresStatementLoader } from "./load.mjs";

function privateReply(reply) {
  reply.headers.set("Cache-Control", "private, no-store");
  reply.headers.set("X-Content-Type-Options", "nosniff");
  reply.headers.set("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
  return reply;
}

const empty = (status) => privateReply(new Response(null, { status }));

// Mount at /statements/:account/:revision. Keep the exact path after a lost POST.
// Supply the local worker client or a response function bound to the PostgreSQL queue.
export function postgresStatementRoute({ client, readSession, canSubmit, origin, statementResponse }) {
  return async function handle(request) {
    try {
      const { method } = request;
      if (method !== "GET" && method !== "POST") {
        return privateReply(new Response(null, { status: 405, headers: { Allow: "GET, POST" } }));
      }
      const path = new URL(request.url).pathname;
      const match = /^\/statements\/(AC-[0-9]{5})\/([A-Za-z0-9_-]{1,64})$/.exec(path);
      if (!match) return empty(404);
      const [, account, revision] = match;
      const session = await readSession(request);
      if (!session?.sessionId || !session.viewerId) return empty(401);
      const { sessionId, viewerId } = session;
      if (session.accountId !== account) return empty(404);

      if (method === "POST") {
        if (!origin || origin === "null" || request.headers.get("origin") !== origin) return empty(403);
        if (await canSubmit(request, { sessionId, viewerId, account, revision }) !== true) return empty(403);
      }

      const load = postgresStatementLoader(client, { viewerId, account, revision });
      return privateReply(await statementResponse(method, async () => {
        // The worker client calls us again before sending a completed PDF.
        const now = await readSession(request);
        if (now?.sessionId !== sessionId || now.viewerId !== viewerId || now.accountId !== account) return null;
        return load();
      }, { account, revision }));
    } catch {
      return empty(503);
    }
  };
}
