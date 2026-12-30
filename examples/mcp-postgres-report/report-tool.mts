// Bind this server to one authenticated session. Keep the full answer in the app.
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { confirm, type QueryPool } from "../postgres-worker/queue.mjs";
import { isReportInput } from "../postgres-worker/input.mjs";

type Approval = { member: string; owner: string; id: string; month: string };
type Authorize = () => Promise<Approval | null>;
export const reply = z.strictObject({
  status: z.enum(["pending", "succeeded", "failed", "unknown"]),
});

async function readStatus(pool: QueryPool, authorize: Authorize): Promise<z.infer<typeof reply>> {
  const unknown = { status: "unknown" } as const;
  try {
    const approved = await authorize();
    if (!approved) return unknown;
    const { member, owner, id, month } = approved;
    if (typeof member !== "string" || !member.trim() || !isReportInput({ month })) return unknown;
    const saved = await confirm(pool, { owner, id, input: { month } });
    // The user may have switched accounts or lost access during the query.
    const now = await authorize();
    if (!now || now.member !== member || now.owner !== owner || now.id !== id || now.month !== month) {
      return unknown;
    }
    if (saved.status === "missing" || saved.status === "conflict") return unknown;
    return reply.parse({ status: saved.status });
  } catch {
    return unknown;
  }
}

export async function checkReport(pool: QueryPool, authorize: Authorize) {
  const value = await readStatus(pool, authorize);
  return { content: [{ type: "text" as const, text: JSON.stringify(value) }], structuredContent: value };
}

export function reportServer(pool: QueryPool, authorize: Authorize) {
  const server = new McpServer({ name: "monthly-report", version: "1.0.0" });
  server.registerTool("check_report", {
    description: "Read the status of the approved monthly report. For unknown, stop and ask the operator. Never resubmit.",
    inputSchema: z.strictObject({}),
    outputSchema: reply,
    annotations: { readOnlyHint: true, idempotentHint: true, destructiveHint: false, openWorldHint: false },
  }, () => checkReport(pool, authorize));
  return server;
}
