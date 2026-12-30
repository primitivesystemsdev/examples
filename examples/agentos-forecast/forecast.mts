import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { hash, randomUUID } from "node:crypto";
import { createInterface } from "node:readline/promises";
import type { ITool } from "@framers/agentos/core/tools/ITool";
import {
  readJobResult, readJobStatusChecked, requestJobChecked,
} from "./forecast-worker/first-job/client.mjs";

type Plan = { owner: string; revision: string; stock: number };
type Review = (message: string) => Promise<boolean>;

function planRequest({ owner, revision, stock }: Plan) {
  if (!owner || !revision || !Number.isInteger(stock) || stock < 0 || stock > 10_000) {
    throw new Error("Expected an owner, a plan revision and stock between 0 and 10000.");
  }

  // AgentOS tool-call IDs change between turns. Keep the business key stable.
  const id = hash("sha256", JSON.stringify(["forecast", owner, revision]));
  const input = Buffer.from(JSON.stringify({ seed: 2026, stock, trials: 1_000_000 }));
  return { owner, revision, id, input };
}

// Bind one tool to a trusted application record. Omit review in later sessions.
export function forecastTool(
  plan: Plan,
  review?: Review,
): ITool<Record<string, never>> {
  const { owner, revision, id, input } = planRequest(plan);
  const name = review ? "save_forecast" : "check_forecast";

  return {
    id: `inventory-${name}`,
    name,
    displayName: review ? "Save forecast" : "Check forecast",
    description: review
      ? "Ask to save this inventory plan for a separate worker."
      : "Read this plan's saved status and completed forecast.",
    hasSideEffects: Boolean(review),
    requiredCapabilities: [review ? "forecast:save" : "forecast:read"],
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    async execute(_, { userContext, signal }) {
      if (userContext.userId !== owner) return { success: false, error: "Wrong owner" };
      if (signal?.aborted) return { success: false, error: "Cancelled" };
      if (review) {
        const approved = await review(`Save plan ${revision} with ${input}?`);
        if (approved !== true || signal?.aborted) {
          return { success: false, error: "Stopped before save" };
        }
      }

      const reply = review
        ? await requestJobChecked(id, input)
        : await readJobStatusChecked(id, input);
      if (!reply.ok) return { success: false, error: reply.outcome };
      const { receipt } = reply;
      if (review || receipt.status === "pending") {
        return { success: true, output: { status: receipt.status } };
      }
      const result = await readJobResult(receipt);
      if (!result.ok) return { success: false, error: result.outcome };
      return { success: true, output: { status: receipt.status, result: result.value } };
    },
  };
}

async function ask(message: string) {
  const prompt = createInterface(process.stdin, process.stdout);
  try {
    return await prompt.question(`${message} [yes/no] `) === "yes";
  } finally {
    prompt.close();
  }
}

// Terminal only. The installed CLI confirms the completed request and job
// definition against these exact bytes before creating a private directory.
function stage(plan: Plan) {
  const { id, input } = planRequest(plan);
  const root = new URL("./forecast-worker/", import.meta.url);
  const child = spawnSync(process.execPath, [
    "../node_modules/.bin/primitive-first-worker", "--stage-job", id, "measure", "review",
  ], { cwd: root, input, env: {} });
  if (child.status !== 0) {
    console.error("Stop. Run node forecast.mts check and inspect any existing review folder.");
    process.exitCode = 1;
    return;
  }
  try {
    writeFileSync(new URL("review/input.json", root), input, { flag: "wx", mode: 0o600 });
    console.log("Staged locally. Inspect input.json and jobs/ in forecast-worker/review before comparing.");
  } catch {
    console.error("Incomplete stage. Stop before comparison and keep the original queue.");
    process.exitCode = 1;
  }
}

async function runTool(plan: Plan, action: "save" | "check") {
  const { ToolExecutor } = await import("@framers/agentos/core/tools/ToolExecutor");
  const tool = forecastTool(plan, action === "save" ? ask : undefined);
  const executor = new ToolExecutor(undefined, undefined, undefined, { builtInTools: false });
  await executor.registerTool(tool);
  const reply = await executor.executeTool({
    gmiId: "inventory", personaId: "planner",
    personaCapabilities: [action === "save" ? "forecast:save" : "forecast:read"],
    userContext: { userId: plan.owner },
    toolCallRequest: { id: randomUUID(), name: tool.name, arguments: {} },
  });
  if (!reply.success) {
    console.error(reply.error);
    process.exitCode = 1;
  } else {
    console.log(reply.output);
    if (action === "check" && reply.output.status === "pending") {
      console.log(`node forecast-worker/first-job/worker.mjs work-next --id ${planRequest(plan).id} --timeout-ms 30000`);
    }
  }
}

if (import.meta.main) {
  const plan = { owner: "demo", revision: "winter-1", stock: 350 };
  const action = process.argv[2];
  if (process.argv.length !== 3 || (action !== "save" && action !== "check" && action !== "stage")) {
    throw new Error("Use save, check or stage.");
  }
  if (action === "stage") stage(plan);
  else await runTool(plan, action);
}
