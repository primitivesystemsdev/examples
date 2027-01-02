import { readFileSync } from "node:fs";
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import {
  registerAppResource, registerAppTool, RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import { choose, describePlacement } from "./placement.mjs";
import { describe, plan } from "./plan.mjs";
import {
  describeExample, fastapiCsv, fastifyReport, lambdaForecast, localTypescriptFunction, nextReport, niceguiInvoice, placementExamples, pythonFunction, savedBills, svelteReports, typescriptFunction, typescriptSetup,
} from "./placement-example.mjs";
import { placementInput, placementResult } from "./placement-schema.mjs";
import { sizingInput, sizingResult } from "./schemas.mjs";
import recoverGuide from "../../worker-pilot/agent/recover.md";
import nodeGuide from "../../worker-pilot/agent/node.md";
import pythonGuide from "../../worker-pilot/agent/python.md";
import nextGuide from "../../worker-pilot/agent/next.md";
import hostedGuide from "../../worker-pilot/agent/hosted.md";

const resourceUri = "ui://primitive-worker-planner/comparison.html";
const html = readFileSync(new URL("./comparison.html", import.meta.url), "utf8");
const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

serveStdio(() => {
  const server = new McpServer({ name: "primitive-worker-planner", version: "1.13.0" });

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
    description: "Choose where a new slow report or export should run when a request times out or a tab closes. " +
      "If a save may have succeeded, stop and check the original request in the app. Do not send IDs or payloads. " +
      "Ask about missing facts. Use unknown for uncertain size or sensitivity. " +
      "Runs locally. It starts no jobs and sends no data. " +
      "Only on request, set exampleFor to see monthly Next.js orders, a PostgreSQL overdue bills trial, an approved Fastify build report, a SvelteKit latency report, a FastAPI CSV export, a NiceGUI invoice match, an AWS Lambda stock forecast, or a first check of a trusted Python calculate(batch). " +
      "For a standalone TypeScript report, request typescript_function for a temporary trial or typescript_setup only to plan the first saved report with no existing queue. " +
      "Use includeExample for a general example. " +
      "Never send both. Any action requires separate approval.",
    inputSchema: placementInput,
    outputSchema: placementResult,
    annotations,
  }, async ({ includeExample, exampleFor, ...facts }) => {
    if (includeExample !== undefined && exampleFor !== undefined) {
      return { isError: true, content: [{ type: "text", text: "Provide either exampleFor or includeExample, never both." }] };
    }
    const result = choose(facts);
    const smallStandalone = facts.calculation === "standalone_typescript" && facts.jobSize === "small" && facts.data === "non_sensitive";
    if (exampleFor === "nextjs_monthly" && result.path === "database_queue" &&
        facts.calculation === "other" && (facts.jobSize === "small" || facts.jobSize === "unknown")) {
      result.nextCheck = "If a save is uncertain, follow recovery only. For a new monthly report, review the plan and stop before setup. " +
        "The app and worker will need the same PostgreSQL primary.";
      result.nextReport = nextReport;
    } else if (exampleFor === "postgres_bills" && result.path === "database_queue" &&
        facts.calculation === "other" && facts.jobSize === "small" && facts.data === "non_sensitive") {
      result.nextCheck = "If a save is uncertain, check the original request and stop. Only a new trial needs setup.";
      result.example = savedBills;
    } else if (exampleFor === "fastapi_csv" && result.path === "database_queue" && facts.calculation === "other") {
      result.nextCheck = "If a save is uncertain, check the exact original ID as its original owner and stop. " +
        "For a new synthetic trial, get approval, run the service test once on a disposable database and check that test_build_expire_and_stop passed without a skip.";
      result.example = fastapiCsv;
    } else if (exampleFor === "nicegui_invoice" && result.path === "local_worker" &&
        facts.calculation === "other" && facts.jobSize === "small") {
      result.nextCheck = "If a save is uncertain, reopen the original account and database, choose Check again and stop. " +
        "For a new synthetic trial, get approval, save North's request once, stop the app and run the worker. Reopen North and expect a minimum of two invoices.";
      result.example = niceguiInvoice;
    } else if (exampleFor === "python_function" && result.path === "local_worker" &&
        facts.calculation === "other" && facts.jobSize === "small" && facts.data === "non_sensitive") {
      result.nextCheck = "If a save is uncertain, use only the read-only check below and stop. " +
        "For a new synthetic trial, get approval before any download, install, file read or code run. Check one known answer before wiring FastAPI.";
      result.example = pythonFunction;
    } else if (exampleFor === "fastify_approved" && result.path === "local_worker" && smallStandalone) {
      result.reason = "The Fastify app and a separate worker can share a private SQLite queue on persistent local disk.";
      result.nextCheck = "If a save is uncertain, check the original request and stop. Only a new trial needs setup.";
      result.fastifyReport = fastifyReport;
    } else if (exampleFor === "sveltekit_latency" && svelteReports[result.path] && smallStandalone) {
      result.nextCheck = "Already tried to save or approve this report? Check the original request first and stop. For a new example, follow the SvelteKit steps below.";
      result.svelteReport = svelteReports[result.path];
    } else if (exampleFor === "lambda_forecast" && result.path === "compare_hosted" && smallStandalone) {
      result.example = lambdaForecast;
    } else if (exampleFor === "typescript_function" && result.path === "compare_hosted" && smallStandalone) {
      result.nextCheck = "If a submission is uncertain, check the original request and stop. " +
        "For a fresh case, check the input and function path below before running any code. Stop before choosing a host.";
      result.example = typescriptFunction;
    } else if (exampleFor === "typescript_function" && result.path === "local_worker" && smallStandalone) {
      result.nextCheck = "If a save is uncertain, make only a read-only check of the original request and stop. " +
        "For a fresh case, check the input and function path below, then stop before running any code. " +
        "The app and worker must share a private directory on persistent local disk. Get separate permission before any worker setup.";
      result.example = localTypescriptFunction;
    } else if (exampleFor === "typescript_setup" && result.path === "local_worker" && smallStandalone) {
      result.nextCheck = "If a save is uncertain, check the original request and stop. For a first worker, review the file plan before approving setup. " +
        "Verify the new files before any edits or execution.";
      result.typescriptSetup = typescriptSetup;
    } else if (includeExample && placementExamples[result.path]) {
      result.example = placementExamples[result.path];
    }
    const example = result.nextReport ?? result.fastifyReport ?? result.svelteReport ?? result.typescriptSetup ?? result.example;
    let text = describePlacement(result);
    if (example === lambdaForecast || example === typescriptFunction || example === localTypescriptFunction || example === typescriptSetup) {
      // People checking an existing report should see the read path before setup.
      const { existingJob, ...steps } = example;
      text = [existingJob, "", text, "", describeExample(steps)].join("\n");
    } else if (example) {
      text += "\n\n" + describeExample(example);
    }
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

  // Serve only the five texts bundled at build time. A request never selects a file.
  function registerGuide(name, text, details) {
    const uri = `primitive-worker://guides/${name}.md`;
    const mimeType = "text/markdown";
    server.registerResource(name, uri, { ...details, mimeType }, () => ({
      contents: [{ uri, mimeType, text }],
    }));
  }
  registerGuide("recover", recoverGuide, {
    title: "Check a job after a lost reply",
    description: "Find out whether the original request was saved without submitting it again.",
  });
  registerGuide("node", nodeGuide, {
    title: "Run your first Node.js background job",
    description: "Save a fee report locally, reopen the queue and check the result.",
  });
  registerGuide("python", pythonGuide, {
    title: "Run a FastAPI report with SQLite",
    description: "Save a report on one host and finish it in a separate Python worker after a restart.",
  });
  registerGuide("next", nextGuide, {
    title: "Run a Next.js report with PostgreSQL",
    description: "Plan a route and a separate Node.js worker so an order report can finish after the tab closes.",
  });
  registerGuide("hosted", hostedGuide, {
    title: "Try a hosted TypeScript report",
    description: "Check a small, non-sensitive input locally before deciding whether to run the report on Primitive.",
  });
  return server;
});
