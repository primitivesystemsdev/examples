// Lets an agent read the status of one saved CSV. Uses the worker's Node version.
import { tool, createSdkMcpServer } from "@anthropic-ai/claude-agent-sdk";
import { execFile } from "node:child_process";
import { isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);
// Keep this file unbundled so the path still points into the trusted source tree.
const checker = fileURLToPath(new URL("../first-export/check-csv.mjs", import.meta.url));
const replies = new Map([
  ['{"status":"pending"}\n', "pending"],
  ['{"status":"succeeded"}\n', "succeeded"],
]);
const description = `Read the status of the one report selected by the app.
pending means no result is saved. It does not show whether a worker is active.
succeeded means the saved CSV passed its consistency check.
If unverified, stop. The report may still exist.`;

/**
 * Create an in-process MCP server with one no-argument tool, get_report_status.
 *
 * Authorize the ticket and stop all writers before calling this. Keep writers
 * stopped while the tool is available. Create one server per authorized ticket
 * and take the binding from app data, never from a prompt or model output.
 *
 * @param {{ folder: string, id: string, month: string }} binding
 *   Absolute path of the original starter folder, original ID and expected YYYY-MM
 */
export function createReportServer({ folder, id, month }) {
  if (![folder, id, month].every((value) => typeof value === "string") || !isAbsolute(folder)) {
    throw new TypeError("Expected an absolute folder and a string ID and month.");
  }

  const getStatus = tool("get_report_status", description, {}, async () => {
    try {
      const { stdout } = await run(process.execPath, [checker, id, month], {
        cwd: folder,
        // Node copies NODE_V8_COVERAGE into children unless this key is present.
        env: { NODE_V8_COVERAGE: undefined },
        shell: false,
        timeout: 5_000,
        killSignal: "SIGKILL",
        maxBuffer: 16_384,
        windowsHide: true,
      });
      const status = replies.get(stdout);
      if (status) return { content: [{ type: "text", text: status }] };
    } catch {
      // The error can contain the folder, ID, month and child stderr. Drop it.
    }
    return { content: [{ type: "text", text: "unverified" }], isError: true };
  }, { annotations: { readOnlyHint: true, openWorldHint: false } });

  return createSdkMcpServer({ name: "report", version: "1.0.0", tools: [getStatus] });
}
