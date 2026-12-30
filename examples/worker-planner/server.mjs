import { readFileSync } from "node:fs";
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import {
  registerAppResource, registerAppTool, RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import { choose, describePlacement } from "./placement.mjs";
import { describe, plan } from "./plan.mjs";
import { describeExample, nextReport, placementExamples, svelteReports } from "./placement-example.mjs";
import { placementInput, placementResult } from "./placement-schema.mjs";
import { sizingInput, sizingResult } from "./schemas.mjs";

const resourceUri = "ui://primitive-worker-planner/comparison.html";
const html = readFileSync(new URL("./comparison.html", import.meta.url), "utf8");
const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

serveStdio(() => {
  const server = new McpServer({ name: "primitive-worker-planner", version: "1.5.0" });

  registerAppTool(server, "compare_worker_counts", {
    title: "Compare background worker counts",
    description: "Estimate how many equal-speed workers can meet a deadline for a FIFO queue. " +
      "Use example for six synthetic jobs, or timings for up to 128 arrival and run times. " +
      "No task runs. Excludes startup, retries and contention.",
    inputSchema: sizingInput,
    outputSchema: sizingResult,
    annotations,
    _meta: { ui: { resourceUri } },
  }, async input => {
    try {
      const result = plan(input);
      return { content: [{ type: "text", text: describe(result) }], structuredContent: result };
    } catch {
      return {
        isError: true,
        content: [{ type: "text", text: "Use example without jobs, or timings with jobs in arrival order." }],
      };
    }
  });

  server.registerTool("choose_worker_placement", {
    title: "Choose where a background job runs",
    description: "Suggest where a job could run, using only the declared facts. " +
      "Ask about missing facts. Use unknown for uncertain size or sensitivity. " +
      "Runs locally. It starts no jobs and sends no data. " +
      "Only on request, set exampleFor for monthly Next.js orders or a first SvelteKit latency report, or includeExample for a general example. " +
      "Never send both. Any action requires separate approval.",
    inputSchema: placementInput,
    outputSchema: placementResult,
    annotations,
  }, async ({ includeExample, exampleFor, ...facts }) => {
    if (includeExample !== undefined && exampleFor !== undefined) {
      return { isError: true, content: [{ type: "text", text: "Provide either exampleFor or includeExample, never both." }] };
    }
    const result = choose(facts);
    if (exampleFor === "nextjs_monthly" && result.path === "database_queue" &&
        facts.calculation === "other" && (facts.jobSize === "small" || facts.jobSize === "unknown")) {
      result.nextCheck = "If a save is uncertain, follow recovery only. For a new monthly report, review the plan and stop before setup. " +
        "The app and worker will need the same PostgreSQL primary.";
      result.nextReport = nextReport;
    } else if (exampleFor === "sveltekit_latency" && svelteReports[result.path] &&
        facts.calculation === "standalone_typescript" && facts.jobSize === "small" && facts.data === "non_sensitive") {
      result.nextCheck = "Already tried to save or approve this report? Check the original request first and stop. For a new example, follow the SvelteKit steps below.";
      result.svelteReport = svelteReports[result.path];
    } else if (includeExample && placementExamples[result.path]) {
      result.example = placementExamples[result.path];
    }
    const example = result.nextReport ?? result.svelteReport ?? result.example;
    const text = describePlacement(result) + (example ? "\n\n" + describeExample(example) : "");
    return { content: [{ type: "text", text }], structuredContent: result };
  });

  registerAppResource(server, "Worker comparison", resourceUri, {
    description: "Inspect the wait, finish time and missed deadlines for each worker count.",
  }, async () => ({
    contents: [{
      uri: resourceUri,
      mimeType: RESOURCE_MIME_TYPE,
      text: html,
      _meta: { ui: { csp: { connectDomains: [], resourceDomains: [] } } },
    }],
  }));
  return server;
});
