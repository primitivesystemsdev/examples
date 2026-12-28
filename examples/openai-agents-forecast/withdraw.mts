// One private, freshly generated demo. No real approvals or model calls.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { Agent, Runner, RunState, setTracingDisabled } from "@openai/agents";
import { ScriptedModel, assistantMessage, functionCall } from "@openai/agents/testing";
import { forecastTools } from "./forecast.mts";

assert(import.meta.main && process.argv.length === 3 && process.argv[2] === "--approve-save",
  "Use --approve-save only to save the sample in a fresh project.");
assert.equal(process.cwd(), join(import.meta.dirname, "forecast-worker"), "Run inside forecast-worker.");
const input = readFileSync("sample.json");
assert(input.equals(Buffer.from('{ "seed": 2026, "stock": 350, "trials": 10000 }\n')), "Use the original sample.");
const files = readdirSync("first-job");
assert(!files.some((name) => name === "state" || name.startsWith("requests.sqlite")),
  "Keep the existing queue. Use a fresh project for this test.");

// The owner keeps read access. Only permission to save changes.
const owner = "demo-owner";
const kept = "route-demo-1";
const withdrawn = "withdraw-gone-1";
const approvals = new Set([kept, withdrawn]);
setTracingDisabled(true);
const runner = new Runner({ tracingDisabled: true });

async function callTool(kind: "save" | "check", key: string, whilePaused = () => {}) {
  const lookups: string[] = [];
  const model = new ScriptedModel([
    [functionCall(`${kind}_forecast`, {}, { callId: `demo-${kind}` })],
    [assistantMessage("Done.")],
  ]);
  function makeAgent() {
    const tools = forecastTools({
      owner,
      resolve: async (action) => {
        lookups.push(action);
        return { owner, key, input, saveApproved: approvals.has(key) };
      },
    });
    return new Agent({ name: `Forecast ${kind}`, model, tools: [tools[kind]] });
  }

  let result = await runner.run(makeAgent(), `${kind} the forecast.`);
  if (kind === "save") {
    assert.equal(result.interruptions.length, 1);
    assert.deepEqual(lookups, [], "The tool ran before SDK approval.");
    const checkpoint = result.state.toString();
    whilePaused();

    const agent = makeAgent();
    const restored = await RunState.fromString<undefined, typeof agent>(agent, checkpoint);
    const [pending, ...others] = restored.getInterruptions();
    assert(pending?.name === "save_forecast" && !others.length);
    // Deliberately approve the SDK call even if the app withdrew permission.
    restored.approve(pending);
    result = await runner.run(agent, restored);
  }

  model.assertComplete();
  assert.equal(result.interruptions.length, 0);
  assert.deepEqual(lookups, [kind === "save" ? "save" : "read"]);
  const replies = result.newItems.flatMap((item) => item.type === "tool_call_output_item" ? [item.output] : []);
  assert.equal(replies.length, 1);
  assert(typeof replies[0] === "string");
  return JSON.parse(replies[0]);
}

// Withdrawal after a save cannot cancel a job already in the queue.
assert.deepEqual(await callTool("save", kept), { status: "pending" });
approvals.delete(kept);
const denied = await callTool("save", withdrawn, () => approvals.delete(withdrawn));
assert.deepEqual(denied, { status: "not_found" });

const saved = await callTool("check", kept);
const missing = await callTool("check", withdrawn);
assert.deepEqual(saved, { status: "pending" });
assert.deepEqual(missing, { status: "unknown" });

// "unknown" can also mean a failed read. Confirm that the saved job is the only one.
const queue = JSON.parse(execFileSync(process.execPath, ["first-job/worker.mjs", "summary"], {
  encoding: "utf8", env: {}, timeout: 10_000,
}));
assert.deepEqual(queue, { pending: 1, completed: 0 });
console.log(JSON.stringify({
  savedRead: saved.status, withdrawnSave: denied.status, withdrawnRead: missing.status, queue,
}));
