// For src/lib/bills.server.ts, import "./overdue.server" instead. In that copy
// of overdue.ts, import "../../postgres-worker/server/queue.mjs" for this query.
import { overdueBills } from "../next-postgres/bills/overdue.ts";

type Action = "start" | "check";
type Authorize = Parameters<typeof overdueBills>[1];

// Export billsAccess from src/lib/bills-access.server.ts in your app.
export type BillsAccess = {
  pool: Parameters<typeof overdueBills>[0];
  /** Fixed app origin from server config, such as "https://app.example.com". */
  origin: string;
  /**
   * Check the live session and permission for this action on every call.
   * Return the signed-in owner's approved { id, owner, before } or null.
   * Use the stored cutoff and require read access even on start.
   * Don't read the request body.
   */
  authorize(request: Request, id: string, action: Action): ReturnType<Authorize>;
};

const routes = {
  start: { method: "POST", path: /^\/api\/bills\/([^/]+)\/start$/ },
  check: { method: "GET", path: /^\/api\/bills\/([^/]+)$/ },
};

const httpStatus = {
  succeeded: 200, failed: 200, pending: 202,
  denied: 403, missing: 404, conflict: 409, unknown: 503,
};

/** POST /api/bills/{id}/start. After an uncertain reply, use checkBills. */
export function startBills(request: Request, access: BillsAccess) {
  return handle(request, access, "start");
}

/** GET /api/bills/{id}. Only reads. */
export function checkBills(request: Request, access: BillsAccess) {
  return handle(request, access, "check");
}

// "error" means the request was rejected before authorization or any query.
// "status" is the answer from overdueBills, which also validates the ID.
async function handle(request: Request, access: BillsAccess, action: Action) {
  const { method, path } = routes[action];
  const id = path.exec(new URL(request.url).pathname)?.[1];
  if (!id) return reply(404, { error: "not_found" });
  if (request.method !== method) {
    return reply(405, { error: "method_not_allowed" }, { allow: method });
  }
  if (request.url.includes("?")) return reply(400, { error: "query_not_allowed" });

  const app = URL.parse(access.origin);
  if (!app || !["https:", "http:"].includes(app.protocol) || app.origin !== access.origin) {
    return reply(500, { error: "invalid_origin_config" });
  }
  const origin = request.headers.get("origin");
  // Browsers can omit Origin on a same-origin GET, but not on a POST.
  if (origin !== access.origin && (action === "start" || origin !== null)) {
    return reply(403, { error: "origin_not_allowed" });
  }
  if (await mayHaveBody(request)) return reply(400, { error: "body_not_allowed" });

  const result = await overdueBills(
    access.pool, (id, action) => access.authorize(request, id, action), action, id,
  );
  const headers = action === "start" && result.status === "pending"
    ? { location: `/api/bills/${id}` } : undefined;
  return reply(httpStatus[result.status], result, headers);
}

// Some servers supply a stream even when the body is empty. Stop at the first byte.
async function mayHaveBody(request: Request) {
  const length = request.headers.get("content-length");
  if (length !== null && !/^0+$/.test(length)) return true;
  if (!request.body) return request.headers.has("transfer-encoding");
  if (request.bodyUsed || request.body.locked) return true;
  const reader = request.body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return false;
      if (value.byteLength > 0) return true;
    }
  } catch {
    return true;
  } finally {
    reader.releaseLock();
  }
}

function reply(status: number, body: object, headers: Record<string, string> = {}) {
  return Response.json(body, {
    status, headers: { ...headers, "cache-control": "private, no-store" },
  });
}
