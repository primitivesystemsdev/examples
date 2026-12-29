// Bind this GET handler to the app's session and shared database, never the queue.
function reply(status, body) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export function resultStatus({ currentUserId, store }) {
  return async function GET(request, { params }) {
    try {
      const owner = await currentUserId(request);
      if (typeof owner !== "string" || !owner.trim()) return reply(401, { error: "sign_in" });
      const { ticket } = await params;
      const missing = () => reply(404, { error: "not_found" });
      if (typeof ticket !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(ticket)) return missing();

      // open() deliberately omits finished rows. Read both states for this owner.
      const row = await store.readForOwner(ticket, owner);
      if (!row || row.ticket !== ticket || row.owner !== owner || row.approvedOwner !== owner) {
        return missing();
      }
      if (row.summary === null) return reply(202, { status: "awaiting_verification" });

      const { status, rows, bytes, sha256 } = row.summary;
      if (status !== "succeeded" || !Number.isSafeInteger(rows) || rows < 0 ||
          !Number.isSafeInteger(bytes) || bytes < 0 ||
          typeof sha256 !== "string" || !/^[0-9a-f]{64}$/.test(sha256)) {
        throw Error("Invalid summary");
      }
      return reply(200, { status, rows, bytes, sha256 });
    } catch {
      return reply(503, { error: "status_unavailable" });
    }
  };
}
