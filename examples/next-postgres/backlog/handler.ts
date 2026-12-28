import { confirm, submit, type QueryPool } from "../../postgres-worker/queue.mjs";

type Review = { id: string; owner: string; before: string };
type Authorize = (id: string, action: "start" | "check") => Promise<Review | null>;
type Context = { params: Promise<{ id: string }> };

function day(value: unknown): value is string {
  return typeof value === "string" && /^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

function count(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function reply(status: string, code: number, data?: object) {
  return Response.json({ status, ...data }, {
    status: code, headers: { "Cache-Control": "private, no-store" },
  });
}

// Only the ID comes from the URL. The server supplies the approved cutoff and owner.
export function backlogRoute(pool: QueryPool, origin: string, authorize: Authorize) {
  return async function report(request: Request, { params }: Context) {
    const start = request.method === "POST";
    if (!start && request.method !== "GET") return reply("denied", 405);
    if (start && (!origin || origin === "null" || request.headers.get("origin") !== origin)) {
      return reply("denied", 403);
    }

    try {
      const { id } = await params;
      if (typeof id !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(id)) {
        return reply("denied", 403);
      }
      const approved = await authorize(id, start ? "start" : "check");
      if (!approved || approved.id !== id || !day(approved.before)) return reply("denied", 403);
      const { owner, before } = approved;
      const run = start ? submit : confirm;
      const saved = await run(pool, { owner, id, input: { before } });

      const current = await authorize(id, "check");
      if (!current || current.id !== id || current.owner !== owner || current.before !== before) {
        return reply("denied", 403);
      }
      switch (saved.status) {
        case "missing": return reply("missing", 404);
        case "conflict": return reply("conflict", 409);
        case "failed": return reply("failed", 422);
        case "pending": return reply("pending", start ? 202 : 200);
        case "succeeded": {
          const row = saved.result;
          if (row && typeof row === "object" && "waiting" in row && "urgent" in row && "oldest" in row) {
            const { waiting, urgent, oldest } = row;
            if (count(waiting) && count(urgent) && urgent <= waiting &&
                (waiting === 0 ? oldest === null : day(oldest) && oldest < before)) {
              return reply("succeeded", 200, { waiting, urgent, oldest });
            }
          }
        }
      }
    } catch {
      // Even a disconnected INSERT may have committed. Keep the same ID for GET.
    }
    return reply("unknown", 503);
  };
}
