import { fileURLToPath } from "node:url";
import { adaptToolsToMap } from "@framers/agentos/api/runtime/toolAdapter";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const day = 86_400_000;
const validMs = (value, min = 1) => Number.isInteger(value) && value >= min && value <= day;

async function compare(jobs, deadlineMs) {
  const client = new Client({ name: "report-capacity", version: "1.0.0" }, { logger: {} });
  const controller = new AbortController();
  client.onerror = () => controller.abort();
  const options = { timeout: 5_000, signal: controller.signal };
  try {
    const cli = import.meta.resolve("@primitivesystemsdev/first-worker/examples/first-worker.mjs");
    await client.connect(new StdioClientTransport({
      command: process.execPath, args: [fileURLToPath(cli), "--mcp"],
      stderr: "ignore", maxBufferSize: 256 * 1024,
    }), options);
    const result = await client.callTool({
      name: "compare_worker_counts",
      arguments: { source: "timings", jobs, deadlineMs, maxWorkers: 2 },
    }, options);
    const plan = result.structuredContent;
    if (result.isError || plan?.source !== "timings" || plan.count !== 2 ||
        plan.deadlineMs !== deadlineMs || plan.maxWorkers !== 2) return null;

    // Return the decision without passing the full timing comparison to the caller.
    const { firstOnTimeSlots: slots, lateEvenWithoutWaiting: tooSlow } = plan;
    if (slots === null && (tooSlow === 1 || tooSlow === 2)) return { slots, tooSlow };
    if ((slots === 1 || slots === 2) && tooSlow === 0) return { slots, tooSlow };
    return null;
  } finally {
    await client.close();
  }
}

// Bind the app's two durations and arrival gap once. Only the deadline can change.
export function reportTool(firstMs, secondMs, gapMs = 0) {
  if (!validMs(firstMs) || !validMs(secondMs) || !validMs(gapMs, 0)) {
    throw new RangeError("Use positive whole milliseconds and a nonnegative gap, up to one day.");
  }
  const jobs = [{ arrivalMs: 0, runMs: firstMs }, { arrivalMs: gapMs, runMs: secondMs }];
  return adaptToolsToMap({
    size_reports: {
      description: "Estimate slots for two reports. Null means at least one misses even with no wait.",
      hasSideEffects: false,
      parameters: {
        type: "object", required: ["deadlineMs"], additionalProperties: false,
        properties: { deadlineMs: { type: "integer", minimum: 1, maximum: day } },
      },
      async execute(input) {
        // Direct tool calls can bypass schema validation.
        const deadlineMs = input && typeof input === "object" && Reflect.ownKeys(input).length === 1
          ? Object.getOwnPropertyDescriptor(input, "deadlineMs")?.value : undefined;
        if (!validMs(deadlineMs)) {
          throw new Error("Supply only deadlineMs as whole milliseconds from 1 to 86400000.");
        }
        const decision = await compare(jobs, deadlineMs).catch(() => null);
        if (!decision) throw new Error("Check the installed planner and Node versions, then retry.");
        return decision;
      },
    },
  }).size_reports;
}

if (import.meta.main) {
  for (const [gap, target] of [[90, 120], [0, 120], [0, 60]]) {
    const tool = reportTool(90_000, 90_000, gap * 1000);
    const result = await tool.execute({ deadlineMs: target * 1000 }, {});
    if (!result.success) {
      console.error(result.error);
      process.exitCode = 1;
      break;
    }
    const { slots, tooSlow } = result.output;
    const advice = slots === null ? `${tooSlow} miss even without waiting` : `Minimum slots = ${slots}`;
    console.log(`Gap ${gap}s, target ${target}s from arrival. ${advice}`);
  }
}
