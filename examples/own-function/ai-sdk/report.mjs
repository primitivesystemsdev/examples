// Server only. The application chooses the owner and one immutable report revision.
import { tool } from "ai";
import { z } from "zod";

const missing = { status: "not_found" };
const unknown = { status: "unknown" };
const spec = {
  description: "Prepare the selected report for a separate worker.",
  inputSchema: z.strictObject({}),
};
const toolApproval = /** @type {const} */ ({ report: "user-approval" });

// The initial turn can propose work but has no execution function.
export const propose = { tools: { report: tool(spec) }, toolApproval };

// Call once on an authenticated yes, never from execute() or a recovery path.
// Never replace a row on a retry. Its attempted flag must survive the whole retry window.
export function recordApproval(db, { owner, key, approvalId, toolCallId, input }) {
  if (![owner, key, approvalId, toolCallId].every(v => typeof v === "string" && v.trim() && !v.includes("\0")) ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(key) ||
      !(input instanceof Uint8Array) || !input.length || input.length > 262144) {
    throw new Error("Expected an approved report revision and input bytes");
  }
  db.exec(`CREATE TABLE IF NOT EXISTS report_approvals (
    job TEXT PRIMARY KEY, owner TEXT NOT NULL, approval TEXT UNIQUE NOT NULL,
    call TEXT NOT NULL, input BLOB NOT NULL, attempted INTEGER NOT NULL DEFAULT 0
  ) STRICT`);
  db.prepare("INSERT INTO report_approvals(job,owner,approval,call,input) VALUES(?,?,?,?,?)")
    .run(key, owner, approvalId, toolCallId, input);
}

// Pass createJobHandler from the generated first-job/route.mjs for this calculation.
// authorize must check the current session and access to this revision on every call.
export function reportAction({ db, owner, key, approvalId, authorize, createJobHandler, selectResult }) {
  const scope = [key, owner, approvalId];
  const find = () => db.prepare(`SELECT call, input, attempted FROM report_approvals
    WHERE job=? AND owner=? AND approval=?`).get(...scope);
  const handle = createJobHandler({
    async lookup(_, action) {
      if (await authorize(action) !== true) return null;
      const row = find();
      return row?.attempted === 1 ? { key, input: row.input } : null;
    },
    selectResult,
  });

  async function run(call) {
    try {
      if (db.isTransaction) return unknown;
      let method = "GET";
      if (call !== undefined) {
        const row = find();
        if (!row || row.call !== call) return missing;
        if (!row.attempted) {
          if (await authorize("save") !== true) return missing;
          if (db.isTransaction) return unknown;
          // Commit before dispatch. A competing continuation can only read the result.
          const claim = db.prepare(`UPDATE report_approvals SET attempted=1
            WHERE job=? AND owner=? AND approval=? AND call=? AND attempted=0`);
          if (claim.run(...scope, call).changes === 1) method = "POST";
        }
      }
      // In process. No fetch, request body or model-supplied job ID.
      const response = await handle(new Request("https://report.invalid/", { method }));
      return await response.json();
    } catch {
      return unknown;
    }
  }

  return {
    read: () => run(),
    settings: {
      tools: {
        report: tool({
          ...spec,
          execute: async (_, { toolCallId, messages }) => {
            // Two chats may reuse a provider's tool call ID. Match the saved decision too.
            const last = messages.at(-1);
            const part = last?.role === "tool" && last.content.length === 1 ? last.content[0] : null;
            if (part?.type !== "tool-approval-response" ||
                part.approvalId !== approvalId || part.approved !== true) return missing;
            return run(toolCallId);
          },
        }),
      },
      toolApproval,
    },
  };
}
