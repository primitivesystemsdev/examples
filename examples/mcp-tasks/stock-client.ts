import { hash } from "node:crypto";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { z } from "zod";
import { report } from "./risk.ts";

// No arguments means read. Only the exact word "request" can submit.
const args = process.argv.slice(2);
const submit = args[0] === "request";
if (args.length && !(submit && args.length === 1)) {
  console.error("Run node stock-client.ts [request]");
  process.exit(2);
}

const id = "stock-320";
const read = { name: "read_stock_report", arguments: { id } };
const request = { name: "request_stock_report", arguments: {} };
const call = submit ? request : read;
const menu = submit ? [request.name, read.name] : [read.name];
const limit = { timeout: 10_000 };

const pending = z.strictObject({ id: z.literal(id), status: z.literal("pending") });
const succeeded = pending.extend({
  status: z.literal("succeeded"),
  bytes: z.int().positive(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
});
const finished = succeeded
  .extend({ report: report.extend({ stock: z.literal(320) }) })
  .refine((saved) => {
    const json = JSON.stringify(saved.report);
    return saved.bytes === Buffer.byteLength(json) && saved.sha256 === hash("sha256", json);
  });
const receipt = submit ? z.union([pending, succeeded]) : z.union([pending, finished]);

// What to tell the user if the next step fails.
let advice = "Unexpected tools or setup failure. No tool was called. Check local.ts and keep the original queue.";

async function callOnce() {
  const client = new Client({ name: "stock-client", version: "1.0.0" });
  try {
    await client.connect(new StdioClientTransport({
      command: process.execPath,
      args: [join(import.meta.dirname, "local.ts"), ...(submit ? [] : ["--read-only"])],
      cwd: import.meta.dirname,
      stderr: "ignore",
    }), limit);

    // Older copies of local.ts ignore --read-only and still offer the request tool.
    const { tools, nextCursor } = await client.listTools(undefined, limit);
    const reader = tools.find((tool) => tool.name === read.name);
    if (nextCursor !== undefined || tools.length !== menu.length ||
        !menu.every((name) => tools.some((tool) => tool.name === name)) ||
        reader?.annotations?.readOnlyHint !== true) {
      throw new Error("Unexpected tools");
    }

    advice = submit
      ? `No verified reply. ${id} may already be saved. Do not request it again. Check it with node stock-client.ts`
      : `Could not verify ${id}. This read did not submit or run anything. Check the original queue before any new request.`;
    const result = await client.callTool(call, limit);
    if (result.isError) {
      if (result.content.some((part) => part.type === "text" && part.text.startsWith("Conflict: "))) {
        advice = `${id} was saved with different input or a different job definition. Stop and inspect the local queue.`;
      }
      throw new Error("Tool error");
    }
    return receipt.parse(result.structuredContent);
  } finally {
    await client.close();
  }
}

try {
  console.log(JSON.stringify(await callOnce()));
} catch {
  console.error(advice);
  process.exitCode = 1;
}
