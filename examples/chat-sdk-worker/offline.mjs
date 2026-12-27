// Exercise a real webhook with a local Slack Web API transport. No live tokens.
import { createHmac } from "node:crypto";
import { Chat } from "chat";
import { createSlackAdapter } from "@chat-adapter/slack";
import { createMemoryState } from "@chat-adapter/state-memory";
import { registerCapacity } from "./report.mjs";

const signingSecret = "local-test-only";
export const snapshot = Buffer.from(JSON.stringify({
  arrivals: Array.from({ length: 20 }, () => [6, 10]), perSlot: 8,
}));

function approved({ app, team, user, plan }) {
  if (app === "A001" && team === "T001" && user === "U001" && plan === "peak") return snapshot;
}

export async function command(text, {
  team = "T001", user = "U001", app = "A001", channel = "C001", loadPlan = approved,
} = {}) {
  const calls = [];
  const slack = createSlackAdapter({
    mode: "webhook", apiUrl: "https://slack.invalid/api/",
    botToken: "local-test-only", botUserId: "U002", signingSecret,
    fetch: async () => { throw Error("No network in the offline example"); },
    webClientOptions: {
      retryConfig: { retries: 0 },
      adapter: async config => {
        const url = new URL(config.url, config.baseURL);
        if (url.origin !== "https://slack.invalid") throw Error("Unexpected destination");
        const method = url.pathname.slice("/api/".length);
        if (!["users.info", "chat.postEphemeral"].includes(method)) throw Error("Unexpected method");
        const form = new URLSearchParams(config.data);
        calls.push({ method, user: form.get("user"), channel: form.get("channel"),
          text: form.get("text") ?? form.get("markdown_text") });
        const data = method === "users.info" ? { ok: true, user: { id: user } }
          : { ok: true, message_ts: "123.000" };
        return { data, request: { path: url.pathname }, status: 200, statusText: "OK", headers: {}, config };
      },
    },
  });
  const bot = new Chat({ userName: "capacity", adapters: { slack }, state: createMemoryState(), logger: "silent" });
  registerCapacity(bot, loadPlan);
  const body = new URLSearchParams({ api_app_id: app, team_id: team, user_id: user,
    channel_id: channel, command: "/capacity", text }).toString();
  const stamp = String(Math.floor(Date.now() / 1000));
  const signature = createHmac("sha256", signingSecret).update("v0:" + stamp + ":" + body).digest("hex");
  const request = new Request("https://bot.invalid/slack", { method: "POST", body,
    headers: { "content-type": "application/x-www-form-urlencoded",
      "x-slack-request-timestamp": stamp, "x-slack-signature": "v0=" + signature } });
  const tasks = [];
  try {
    const response = await bot.webhooks.slack(request, {
      waitUntil: task => tasks.push(task), propagateHandlerErrors: true,
    });
    if (!response.ok) throw Error("Webhook rejected");
    await Promise.all(tasks);
    return calls;
  } finally {
    await bot.shutdown();
  }
}

if (import.meta.main) {
  const action = process.argv[2];
  if (process.argv.length !== 3 || !["request", "status"].includes(action)) throw Error("Use request or status.");
  const calls = await command(action + " peak");
  const reply = calls.find(call => call.method === "chat.postEphemeral");
  if (!reply?.text) throw Error("No ephemeral reply.");
  console.log(reply.text);
}
