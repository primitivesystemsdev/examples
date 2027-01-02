// Compare queue delays and placement choices through the local server, without starting a model.
// After building, use npm run demo -- --python to preview a local calculate(batch) trial.
// Use node demo.mjs --guide <recover|node|python|next|hosted> to print one short Markdown guide.
// Use node demo.mjs --setup to preview a first saved TypeScript report. Nothing is set up or run.
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { join } from "node:path";

const client = new Client({ name: "worker-count-example", version: "1.0.0" });
const jobs = [
  { arrivalMs: 0, runMs: 4000 },
  { arrivalMs: 0, runMs: 4000 },
  { arrivalMs: 1000, runMs: 2000 },
  { arrivalMs: 9000, runMs: 1000 },
];
const facts = {
  mayRunInRequest: false, existingQueueMeetsDeadline: false, mayRunInBrowser: false,
  sharedPrivateDisk: true, calculation: "standalone_typescript",
  jobSize: "small", data: "non_sensitive",
};
// Returned fields in reading order. Recovery comes before any setup.
const start = {
  existingJob: "Recovery first", reason: "Why this placement", nextCheck: "Next check",
};
const finish = {
  run: "Run command, only after separate approval",
  expected: "Expected result", limits: "Limits", guide: "Guide",
};
const typescriptLabels = {
  ...start, before: "Before you start", setup: "Prepare",
  checkInput: "Input check command", inputResult: "Input check result",
  checkFunction: "Function check command", functionResult: "Function check result",
  review: "Review before running", ...finish,
};
const pythonLabels = {
  ...start, confirm: "Read-only check for an earlier trial",
  before: "Before a new trial", review: "Review before setup", setup: "Prepare",
  test: "Run the eight setup tests unless the uv setup already ran them", next: "Review calculate(batch) and the synthetic case",
  ...finish,
};
const setupLabels = {
  existingJob: "Recovery first", before: "Before you start",
  beforePlan: "Before planning", plan: "Plan", review: "Review the plan",
  beforeSetup: "Before setup", setup: "Setup, only after separate approval",
  beforeCheck: "Before checking", check: "Check",
  expected: "Expected result", guide: "Guide",
};

// Print the checklist as text. Its commands are never run here.
async function previewFunction(exampleFor) {
  const python = exampleFor === "python_function";
  const labels = python ? pythonLabels : typescriptLabels;
  const input = python ? { ...facts, calculation: "other" } : facts;
  const placements = [[true, "local_worker"]];
  if (!python) placements.push([false, "compare_hosted"]);
  const previews = [];
  for (const [sharedPrivateDisk, path] of placements) {
    const { isError, content, structuredContent: result } = await client.callTool({
      name: "choose_worker_placement",
      arguments: { ...input, sharedPrivateDisk, exampleFor },
    });
    if (isError && python) throw new Error("The server refused python_function. Check that dist/server.mjs includes the Python selector.");
    if (isError) throw new Error(`Could not get the ${path} checklist. ${content?.[0]?.text ?? "The server gave no reason."}`);
    if (result?.path !== path) throw new Error(`Expected placement ${path}, got ${result?.path ?? "none"}.`);
    const { reason, nextCheck, guide, example } = result;
    const fields = { ...example, reason, nextCheck, guide };
    const missing = Object.keys(labels).filter(key => typeof fields[key] !== "string" || !fields[key].trim());
    if (missing.length) {
      throw new Error(`The ${path} checklist has missing or invalid fields (${missing.join(", ")}). Check that dist/server.mjs is up to date.`);
    }
    previews.push({ title: `Placement: ${path} (sharedPrivateDisk ${sharedPrivateDisk})`, fields });
  }
  console.log("Preview only. No checklist command has been run.\n");
  const shown = new Set();
  for (const { title, fields } of previews) {
    // Repeat recovery for each placement, but print other identical text once.
    const keys = Object.keys(labels).filter(key => key === "existingJob" || !shown.has(fields[key]));
    const lines = keys.map(key => `${labels[key]}\n  ${fields[key]}`);
    if (keys.length < Object.keys(labels).length) lines.push("Steps not repeated here match the placement above.");
    console.log([title, ...lines].join("\n") + "\n");
    for (const key of keys) shown.add(fields[key]);
  }
}

// Check every field before printing any of them. Labels set the order, whatever order the server uses.
async function previewSetup() {
  const { isError, structuredContent: result } = await client.callTool({
    name: "choose_worker_placement",
    arguments: { ...facts, exampleFor: "typescript_setup" },
  });
  const fields = result?.typescriptSetup;
  const keys = Object.keys(setupLabels);
  if (isError || result?.path !== "local_worker" || !fields || Object.keys(fields).length !== keys.length ||
    keys.some(key => typeof fields[key] !== "string" || !fields[key].trim())) {
    throw new Error("Unexpected setup preview.");
  }
  console.log("Preview only. Nothing has been set up or run.\n");
  console.log(keys.map(key => `${setupLabels[key]}\n  ${fields[key]}`).join("\n"));
}

// Print one guide exactly as the server returns it. Its commands are never run here.
async function printGuide(topic) {
  const uri = `primitive-worker://guides/${topic}.md`;
  const mimeType = "text/markdown";
  const { resources, nextCursor } = await client.listResources();
  const matches = resources.filter(resource => resource.uri === uri);
  if (nextCursor !== undefined || matches.length !== 1 || matches[0].name !== topic || matches[0].mimeType !== mimeType) {
    throw new Error("Unexpected guide listing.");
  }
  const { contents } = await client.readResource({ uri });
  const [guide] = contents;
  if (contents.length !== 1 || guide.uri !== uri || guide.mimeType !== mimeType ||
    typeof guide.text !== "string" || !guide.text.trim() || !guide.text.endsWith("\n")) {
    throw new Error("Unexpected guide content.");
  }
  process.stdout.write(guide.text);
}

// Guide and setup errors can carry server text, so print a fixed message. Other modes keep the original error.
function handleFailure(error) {
  if (!guideTopic && !setupPreview) throw error;
  console.error(setupPreview
    ? "Could not complete the setup preview. Check that dist/server.mjs is Worker Planner 1.13.0 or later."
    : "Could not complete the guide request. Check that dist/server.mjs is Worker Planner 1.12.0 or later.");
  process.exitCode = 1;
}

const guideTopics = ["recover", "node", "python", "next", "hosted"];
const args = process.argv.slice(2);
const guideMode = args.some(arg => arg.startsWith("--guide"));
if (guideMode && (args.length !== 2 || args[0] !== "--guide" || !guideTopics.includes(args[1]))) {
  console.error(`Usage: node demo.mjs --guide <${guideTopics.join("|")}>`);
  process.exit(2);
}
const guideTopic = guideMode ? args[1] : undefined;

const setupPreview = args.some(arg => arg.startsWith("--setup"));
if (setupPreview && (args.length !== 1 || args[0] !== "--setup")) {
  console.error("Usage: node demo.mjs --setup");
  process.exit(2);
}

const pythonPreview = process.argv.includes("--python");
if (pythonPreview && process.argv.length !== 3) throw new Error("Use --python alone. No files or inputs are needed.");

try {
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: [join(import.meta.dirname, "dist/server.mjs")],
    stderr: guideTopic || setupPreview ? "ignore" : "inherit",
  }));
  if (guideTopic) {
    await printGuide(guideTopic);
  } else if (setupPreview) {
    await previewSetup();
  } else if (pythonPreview) {
    await previewFunction("python_function");
  } else if (process.argv.includes("--typescript")) {
    await previewFunction("typescript_function");
  } else {
    for (const deadlineMs of [5000, 4000, 3999]) {
      const result = await client.callTool({
        name: "compare_worker_counts",
        arguments: { source: "timings", deadlineMs, maxWorkers: 3, jobs },
      });
      if (result.isError) throw new Error("Could not compare worker counts.");
      console.log(result.content[0].text + "\n");
    }
    // Change one constraint and compare the advice before choosing any infrastructure.
    for (const change of [{}, { sharedPrivateDisk: false }, { sharedPrivateDisk: false, calculation: "other" }]) {
      const result = await client.callTool({
        name: "choose_worker_placement",
        arguments: { ...facts, ...change },
      });
      if (result.isError) throw new Error("Could not compare worker options.");
      console.log(result.content[0].text + "\n");
    }
  }
} catch (error) {
  handleFailure(error);
} finally {
  await client.close().catch(handleFailure);
}
