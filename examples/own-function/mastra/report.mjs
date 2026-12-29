import { createTool } from "@mastra/core/tools";
import { MASTRA_RESOURCE_ID_KEY } from "@mastra/core/request-context";
import { hash } from "node:crypto";
import { z } from "zod";

// The host approves an immutable report revision before exposing this tool.
// loadApproved must check the current session and permission on every lookup.
export function reportTool({ db, loadApproved, createJobHandler, selectResult }) {
  db.exec(`CREATE TABLE IF NOT EXISTS report_dispatch (
    key TEXT PRIMARY KEY, owner TEXT NOT NULL, digest TEXT NOT NULL
  ) STRICT`);
  const claim = db.prepare("INSERT INTO report_dispatch(key, owner, digest) VALUES (?,?,?) ON CONFLICT(key) DO NOTHING");
  const saved = db.prepare("SELECT owner, digest FROM report_dispatch WHERE key = ?");
  const missing = { status: "not_found" };
  const unknown = { status: "unknown" };

  return createTool({
    id: "approved-report",
    description: "Start the approved report once or check it later. On pending, stop and let the user return later. On unknown, ask the operator to check the original request.",
    inputSchema: z.strictObject({}),
    async execute(_, context) {
      try {
        const owner = context?.requestContext?.get(MASTRA_RESOURCE_ID_KEY);
        const key = context?.requestContext?.get("reportRevision");
        if (typeof owner !== "string" || !owner.trim() || owner.includes("\0") ||
            typeof key !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(key)) return missing;
        const input = await loadApproved(owner, key);
        if (!(input instanceof Uint8Array)) return missing;
        const digest = hash("sha256", input);

        // Commit first. A restart can only read, even if the queue has disappeared.
        if (db.isTransaction) return unknown;
        const first = claim.run(key, owner, digest).changes === 1;
        const prior = saved.get(key);
        if (prior?.owner !== owner) return missing;
        if (prior.digest !== digest) return { status: "conflict" };

        const handle = createJobHandler({
          async lookup() {
            const bytes = await loadApproved(owner, key);
            if (!bytes || hash("sha256", bytes) !== digest) return null;
            return { key, input: bytes };
          },
          selectResult,
        });
        const method = first ? "POST" : "GET";
        const response = await handle(new Request("https://report.invalid/", { method }));
        return await response.json();
      } catch {
        return unknown;
      }
    },
  });
}
