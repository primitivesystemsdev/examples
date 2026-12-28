import { tool } from "ai";
import { z } from "zod";
import { backlogRoute } from "../../next-postgres/backlog/handler.ts";

type SavedReport = { owner: string; id: string; before: string };
type CheckAccess = (id: string, action: "check") => Promise<SavedReport | null>;

const empty = z.strictObject({});
const messages = {
  pending: "The report is saved. Check again later.",
  ready: "The report is ready. Open it in the app to see the counts.",
  failed: "The report failed. Check the original request in the app.",
  cannot_confirm: "I can't confirm the status. Check the original request in the app.",
};

function answer(status: keyof typeof messages) {
  return { status, message: messages[status] + " Don't click Start again." };
}

// Bind one approved report from the signed-in chat. IDs can repeat across accounts.
export function checkBacklog(
  pool: Parameters<typeof backlogRoute>[0],
  { owner, id, before }: SavedReport,
  authorize: CheckAccess,
) {
  // An empty origin also disables POST. The handler checks access before and after SELECT.
  const report = backlogRoute(pool, "", async () => {
    const current = await authorize(id, "check");
    if (!current || current.owner !== owner || current.id !== id || current.before !== before) {
      return null;
    }
    return { owner, id, before };
  });

  return tool({
    description: "Check the saved support report again when asked. Relay the message. " +
      "This tool only checks status. It cannot start work or return ticket counts.",
    inputSchema: empty,
    async execute(input) {
      if (!empty.safeParse(input).success) return answer("cannot_confirm");
      // Call the GET handler in process. Never pass its response body to the model.
      const request = new Request("https://backlog.invalid/", { method: "GET" });
      const response = await report(request, { params: Promise.resolve({ id }) });
      const { status } = await response.json();
      switch (status) {
        case "pending": return answer("pending");
        case "succeeded": return answer("ready");
        case "failed": return answer("failed");
        default: return answer("cannot_confirm");
      }
    },
  });
}
