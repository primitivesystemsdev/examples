import { hash } from "node:crypto";
import { readJobResult, readJobStatusChecked, requestJobChecked } from "./first-job/client.mjs";

const denied = "Plan unavailable. Check the workspace, account and plan name.";
const unknown = "Unconfirmed. Use /capacity status PLAN with the original name. Do not request it again.";

async function reply(event, loadPlan) {
  const match = /^(request|status) ([a-z0-9][a-z0-9-]{0,31})$/.exec(event.text.trim());
  if (!match) return "Use /capacity request PLAN once, or /capacity status PLAN to check.";
  const [, action, plan] = match;
  const { api_app_id: app, team_id: team, user_id: user } = event.raw ?? {};
  if (![app, team, user].every(id => typeof id === "string" && id.length > 0) ||
      user !== event.user.userId) return denied;

  // Recheck access on every command. The app supplies the original approved
  // bytes, never arrival numbers or an owner typed into Slack.
  const input = await loadPlan({ app, team, user, plan, action });
  if (!input) return denied;
  const id = hash("sha256", JSON.stringify(["capacity", app, team, user, plan]));
  const check = "/capacity status " + plan;
  const run = action === "request" ? requestJobChecked : readJobStatusChecked;
  const saved = await run(id, input);
  if (!saved.ok) {
    return saved.outcome === "conflict"
      ? "Different plan or worker. Restore the original version before checking."
      : unknown;
  }
  if (saved.receipt.status === "pending") return "Saved. Check later with " + check;
  const result = await readJobResult(saved.receipt);
  const { late, patterns } = result.ok ? result.value ?? {} : {};
  if (!Number.isSafeInteger(late) || !Number.isSafeInteger(patterns) ||
      late < 0 || late > patterns || patterns < 1) return unknown;
  return `Finished. Work carried over in ${late} of ${patterns} patterns.`;
}

export function registerCapacity(bot, loadPlan) {
  bot.onSlashCommand("/capacity", async event => {
    if (event.adapter.name !== "slack") return;
    const text = await reply(event, loadPlan).catch(() => unknown);
    await event.channel.postEphemeral(event.user, text, { fallbackToDM: false });
  });
}
