import { hash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { confirm, submit } from "../../postgres-worker/queue.mjs";
import { approvedStatement, completePdf } from "./worker.mjs";

const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const codes = {
  pending: 202, invalid: 400, missing: 404, method_not_allowed: 405,
  conflict: 409, failed: 500, unavailable: 503,
};
const reply = (status, extra) =>
  Response.json({ status }, { status: codes[status], headers: { ...headers, ...extra } });

// The app checks POST permission and derives the account before calling this.
// loadApproved must recheck the session and access to every page on each call.
export function sharedStatementResponse(pool) {
  return async function respond(method, loadApproved, { account, revision }) {
    if (method !== "POST" && method !== "GET") return reply("method_not_allowed", { Allow: "POST, GET" });
    if (typeof revision !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(revision)) return reply("invalid");

    async function load() {
      const value = await loadApproved();
      if (!value) return { status: "missing" };
      try {
        return { input: approvedStatement(value, account) };
      } catch {
        return { status: "invalid" };
      }
    }

    try {
      const original = await load();
      if (!original.input) return reply(original.status);

      // A revision can start with _ or -, which the queue rejects. Its hex digest always fits.
      const job = { owner: account, id: hash("sha256", revision), input: original.input };
      const saved = await (method === "POST" ? submit : confirm)(pool, job);
      if (saved.status === "pending") return reply("pending", { "Retry-After": "2" });
      if (saved.status !== "succeeded") return reply(saved.status);

      let pdf;
      try {
        pdf = completePdf(saved.result);
      } catch {
        return reply("failed");
      }

      // Access or the snapshot may have changed while we read the result.
      const current = await load();
      if (!current.input) return reply(current.status);
      if (!isDeepStrictEqual(current.input, original.input)) return reply("conflict");
      return new Response(pdf, {
        headers: {
          ...headers,
          "Content-Type": "application/pdf",
          "Content-Disposition": 'attachment; filename="statements.pdf"',
        },
      });
    } catch {
      // A failed POST reply can hide a saved job. GET confirms it without adding work.
      return reply("unavailable");
    }
  };
}
