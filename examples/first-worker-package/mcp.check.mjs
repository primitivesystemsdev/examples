// Check --mcp in an installed package. Offline, with no dependencies or credentials.
// node examples/first-worker-package/mcp.check.mjs /absolute/path/to/installed/examples/first-worker.mjs
import { deepEqual, doesNotMatch, equal, match, ok, rejects } from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import { once } from "node:events";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { isAbsolute, join } from "node:path";
import { createInterface } from "node:readline";

const [cli, ...extra] = process.argv.slice(2);
if (!cli || !isAbsolute(cli) || extra.length) {
  console.error("Usage: node mcp.check.mjs /absolute/path/to/installed/examples/first-worker.mjs");
  process.exit(2);
}

const cwd = mkdtempSync(join(tmpdir(), "first-worker-mcp-"));
// Home and temporary writes would land in the directory we check.
const env = { HOME: cwd, TMPDIR: cwd };
const child = spawn(process.execPath, [cli, "--mcp"], { cwd, env, stdio: ["pipe", "pipe", "inherit"] });
const exited = once(child, "exit");
const timer = setTimeout(() => child.kill("SIGKILL"), 15_000);
const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
child.stdin.on("error", () => {}); // An early exit is reported by the next read.

const send = message => child.stdin.write(JSON.stringify({ jsonrpc: "2.0", ...message }) + "\n");
let id = 0;
async function exchange(method, params) {
  send({ id: ++id, method, params });
  let reply;
  do {
    const { value, done } = await lines.next();
    ok(!done, `The server stopped or timed out before answering ${method}.`);
    reply = JSON.parse(value); // Anything but protocol on stdout fails here.
    equal(reply.jsonrpc, "2.0");
  } while (reply.id === undefined); // Skip notifications.
  equal(reply.id, id);
  return reply;
}
async function request(method, params) {
  const reply = await exchange(method, params);
  ok(reply.result, `${method} failed. ${JSON.stringify(reply.error)}`);
  return reply.result;
}
async function callResult(name, args) {
  const result = await request("tools/call", { name, arguments: args });
  ok(!result.isError, `${name} failed. ${JSON.stringify(result.content)}`);
  return result;
}
async function call(name, args) {
  return (await callResult(name, args)).structuredContent;
}

// SHA-256 of worker-pilot/agent/<name>.md at c6917770ccbcfb7a57fe175d549504a44c284757.
// Check the installed bytes, including the final newline, without a source checkout.
const guides = {
  recover: "d2d4c213e471afce70b9aedd470184d2f126bd0bfb3821520747e67b080621e8",
  node: "a44845ba634e22cc5958eebdd5654bd7a464d30a3a672e1676572dc4370b0f04",
  python: "de26af4b37f8a545ff8e8655e6adcc34b9ed19dcd0df9fe234158405769551e0",
  next: "de5163d9d8aabe28cdaef35951c914e98ea764b5541f7fbb44bf1ba7d38fac8f",
  hosted: "249b196ecb1e4c7aba3392b1733f79efe07cb648c83972de31c8ddf8092308e0",
};
const guideUri = name => `primitive-worker://guides/${name}.md`;
const viewUri = "ui://primitive-worker-planner/comparison.html";

async function readResource(uri) {
  const { contents } = await request("resources/read", { uri });
  equal(contents.length, 1);
  equal(contents[0].uri, uri);
  equal(typeof contents[0].text, "string");
  equal(contents[0].blob, undefined);
  return contents[0];
}

async function checkResources() {
  const { resources } = await request("resources/list", {});
  const listed = resources.filter(item => !item.uri.startsWith("ui://"));
  deepEqual(listed.map(item => item.uri).sort(), Object.keys(guides).map(guideUri).sort());
  ok(resources.some(item => item.uri === viewUri));
  for (const [name, digest] of Object.entries(guides)) {
    const uri = guideUri(name);
    const item = listed.find(resource => resource.uri === uri);
    equal(item.name, name);
    match(item.title, /\S/, uri);
    ok(item.title.trim() !== name, `Expected a human-readable title for ${uri}`);
    equal(item.mimeType, "text/markdown");
    const guide = await readResource(uri);
    equal(guide.mimeType, "text/markdown");
    equal(hash("sha256", guide.text), digest, uri);
  }

  // A missing guide must return a protocol error and leave this session usable.
  const missing = await exchange("resources/read", { uri: guideUri("unknown") });
  equal(missing.result, undefined);
  ok(Number.isInteger(missing.error?.code));
  match(missing.error.message, /\S/);
  const view = await readResource(viewUri);
  match(view.mimeType, /^text\/html(?:;|$)/);
  match(view.text, /<html\b/i);
}

try {
  const protocolVersion = "2025-06-18";
  const hello = await request("initialize", {
    protocolVersion, capabilities: {}, clientInfo: { name: "first-worker-check", version: "1.0.0" },
  });
  equal(hello.protocolVersion, protocolVersion);
  equal(hello.serverInfo.name, "primitive-worker-planner");
  equal(hello.serverInfo.version, "1.13.0");
  ok(hello.capabilities.resources);
  send({ method: "notifications/initialized" });

  await checkResources();
  const { tools } = await request("tools/list", {});
  deepEqual(tools.map(tool => tool.name).sort(), ["choose_worker_placement", "compare_worker_counts"]);

  const placement = await call("choose_worker_placement", {
    mayRunInRequest: false, existingQueueMeetsDeadline: false,
    mayRunInBrowser: false, sharedPrivateDisk: true,
    calculation: "other", jobSize: "large", data: "sensitive",
  });
  equal(placement.path, "local_worker");

  // The standalone OpenCode plugin has its own selector test in verify.mjs.
  const chooser = tools.find(tool => tool.name === "choose_worker_placement");
  deepEqual(chooser.inputSchema.properties.exampleFor.enum, ["nextjs_monthly", "sveltekit_latency", "fastify_approved", "postgres_bills", "fastapi_csv", "nicegui_invoice", "lambda_forecast", "typescript_function", "python_function", "typescript_setup"]);
  const fixed = await callResult(chooser.name, {
    mayRunInRequest: false, existingQueueMeetsDeadline: false,
    mayRunInBrowser: false, sharedPrivateDisk: false,
    calculation: "other", jobSize: "unknown", data: "sensitive",
  });
  equal(fixed.structuredContent.path, "database_queue");
  const next = fixed.structuredContent.nextCheck;
  match(next, /^If a save is uncertain, skip setup and do not resubmit.*approved statement.*immutable.*unchanged.*Only if later edits.*live PostgreSQL/);
  ok(fixed.content[0].text.includes(next));

  const monthly = await call(chooser.name, {
    mayRunInRequest: false, existingQueueMeetsDeadline: false,
    mayRunInBrowser: false, sharedPrivateDisk: false,
    calculation: "other", jobSize: "unknown", data: "sensitive", exampleFor: "nextjs_monthly",
  });
  equal(monthly.path, "database_queue");
  equal(monthly.example, undefined);
  equal(monthly.svelteReport, undefined);
  match(monthly.nextReport.recovery, /orderReport\(id,\s*month\)\.confirm\(\)/);
  equal(monthly.nextReport.plan, "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --plan-next-report --json");
  match(monthly.nextReport.refused, /REVIEW_BY_HAND.*workerStatus unknown.*stop/);
  match(monthly.nextReport.found, /REVIEW_EXISTING_WORKER.*Skip setup/);
  match(monthly.nextReport.missing, /REVIEW_BEFORE_SETUP.*workerStatus missing.*Ask separately/);
  ok(!JSON.stringify(monthly).includes("--init"));

  // Inspect both the agent's fields and the instructions a person sees. Never run them.
  const latency = {
    mayRunInRequest: false, existingQueueMeetsDeadline: false, mayRunInBrowser: false,
    calculation: "standalone_typescript", jobSize: "small", data: "non_sensitive",
  };
  const build = { ...latency, sharedPrivateDisk: true, exampleFor: "fastify_approved" };
  const { structuredContent: local, content: buildText } = await callResult(chooser.name, build);
  equal(local.path, "local_worker");
  equal(local.fastifyReport.check, "node approved.mjs check");
  equal(local.fastifyReport.save, "node approved.mjs save");
  equal(local.fastifyReport.run, "node first-job/worker.mjs work-checked build-1 < sizes.json");
  match(buildText[0].text, /node approved\.mjs check[\s\S]*node approved\.mjs save/);
  equal((await call(chooser.name, { ...build, sharedPrivateDisk: false })).fastifyReport, undefined);

  const bills = { ...latency, sharedPrivateDisk: false, calculation: "other", exampleFor: "postgres_bills" };
  const { structuredContent: sql, content: billsText } = await callResult(chooser.name, bills);
  equal(sql.path, "database_queue");
  equal(sql.example.confirm, "node installed.mjs confirm");
  equal(sql.example.run, "node installed.mjs work");
  match(billsText[0].text, /node installed\.mjs confirm[\s\S]*saved-bills-8430bb14[\s\S]*node installed\.mjs start/);
  equal((await call(chooser.name, { ...bills, data: "sensitive" })).example, undefined);

  const worker = action => `node ../my-report/first-job/worker.mjs ${action} < ../my-report/sample.json`;
  for (const sharedPrivateDisk of [true, false]) {
    const facts = { ...latency, sharedPrivateDisk };
    const input = { ...facts, exampleFor: "sveltekit_latency" };
    const { structuredContent: choice, content } = await callResult(chooser.name, input);
    const { svelteReport: report, nextCheck, reason, guide } = choice;
    equal(choice.path, sharedPrivateDisk ? "local_worker" : "compare_hosted");
    ok(!("example" in choice || "nextReport" in choice));
    deepEqual(Object.keys(report), sharedPrivateDisk
      ? ["existingJob", "confirm", "before", "guide", "save", "run", "check", "expected"]
      : ["existingJob", "originalCheck", "before", "guide", "run", "expected"]);
    match(nextCheck, /check the original request first and stop/i);
    match(report.existingJob, sharedPrivateDisk ? /do not save again/i : /do not submit again/i);
    match(report.before, /ask permission/i);
    if (sharedPrivateDisk) {
      equal(report.confirm, worker("confirm latency-1"));
      equal(report.run, worker("work-checked latency-1 --timeout-ms 60000"));
    } else {
      match(report.originalCheck, /original user.*read-only/i);
      equal(report.run, "node --no-global-search-paths examples/sveltekit-hosted-report/rehearse.mjs");
    }
    const text = [reason, nextCheck, guide, "", ...Object.values(report)].join("\n");
    deepEqual(content, [{ type: "text", text }]);
    doesNotMatch(text.slice(0, text.indexOf(report.before)), /\b(?:npm|npx)\s|--init|Save request|work-checked|rehearse\.mjs/i);

    // A previous selection must not leak into a plain or ineligible decision.
    for (const args of [facts, { ...input, data: "sensitive" }, { ...input, existingQueueMeetsDeadline: true }]) {
      const reply = await callResult(chooser.name, args);
      deepEqual(Object.keys(reply.structuredContent).sort(), ["guide", "nextCheck", "path", "reason"]);
      doesNotMatch(JSON.stringify(reply.content), /latency-1|sveltekit-hosted-report|\/my-report|--init/);
    }
  }

  // Inspect the ZIP handoff without downloading anything or running the returned commands.
  const forecast = { ...latency, sharedPrivateDisk: false };
  const plain = await call(chooser.name, forecast);
  equal(plain.path, "compare_hosted");
  match(plain.reason, /owner, request ID and input in durable storage.*scratch space can disappear/);
  match(plain.nextCheck, /^If a save is uncertain.*do not resubmit.*original store and stop.*separate approval/);
  equal(plain.example, undefined);
  const lambda = { ...forecast, exampleFor: "lambda_forecast" };
  const { structuredContent, content } = await callResult(chooser.name, lambda);
  const { example, ...decision } = structuredContent;
  deepEqual(decision, plain);
  deepEqual(Object.keys(example), ["existingJob", "before", "review", "setup", "test", "expected", "limits"]);
  match(example.existingJob, /GET \/reports\/\{id\}.*Never POST again/);
  match(example.before, /ask permission/i);
  ok(example.review.includes("https://github.com/primitivesystemsdev/examples/releases/download/lambda-forecast-f91d82dc/lambda-forecast.zip"));
  ok(example.review.includes("ee94d211a4cff3eb3eceb2d15636f1b58abf35789eff95734920e4994bc3c314"));
  equal(example.setup, "npm ci --ignore-scripts --no-audit --no-fund --no-workspaces");
  equal(example.test, "node --test --test-concurrency=1 examples/lambda-forecast/*.test.mjs");
  match(example.expected, /379 stockouts.*409 unknown/);
  match(example.limits, /deploy nothing/i);
  equal(content[0].text, [example.existingJob, "", plain.reason, plain.nextCheck, plain.guide, "", ...Object.values(example).slice(1)].join("\n"));
  const queue = { ...forecast, existingQueueMeetsDeadline: true };
  const existing = await callResult(chooser.name, queue);
  equal(existing.structuredContent.path, "existing_queue");
  equal(existing.structuredContent.example, undefined);
  deepEqual(await callResult(chooser.name, { ...queue, exampleFor: "lambda_forecast" }), existing);

  const trial = await callResult(chooser.name, { ...forecast, exampleFor: "typescript_function" });
  const steps = trial.structuredContent.example;
  equal(trial.structuredContent.path, "compare_hosted");
  match(steps.existingJob, /only a read-only check/);
  ok(trial.content[0].text.startsWith(steps.existingJob));
  const trialCli = "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.82.1";
  equal(steps.checkInput, trialCli + " --check-stage-input < sample.json");
  equal(steps.checkFunction, trialCli + " --try-function './src/report.mts#buildReport' < sample.json");
  match(steps.before, /development machine.*--run-trusted.*package directory must be writable/);
  match(steps.review, /separate explicit approval/);
  equal(steps.run, trialCli + " --try-function './src/report.mts#buildReport' --run-trusted --timeout-ms 120000 < sample.json");
  const localFacts = { ...forecast, sharedPrivateDisk: true };
  const localTrial = await callResult(chooser.name, { ...localFacts, exampleFor: "typescript_function" });
  equal(localTrial.structuredContent.path, "local_worker");
  const { nextCheck: localCheck, example: localSteps } = localTrial.structuredContent;
  match(localCheck, /^If a save is uncertain, make only a read-only check of the original request and stop\..*stop before running any code.*private directory.*separate permission/);
  // Local checks accept any valid local JSON and add recovery for a saved job. Every other step matches hosted.
  ok(localSteps.existingJob.startsWith(steps.existingJob));
  match(localSteps.existingJob.slice(steps.existingJob.length), /original worker README's confirm step.*same disk.*original ID and exact input bytes.*Stop on conflict even at exit 0/);
  match(localSteps.inputResult, /exit 0 and ok true.*local input limit.*cannot verify privacy, your function or hosted eligibility.*Stop on any error/);
  deepEqual(localSteps, {
    ...steps, existingJob: localSteps.existingJob, inputResult: localSteps.inputResult,
    checkInput: trialCli + " --check-input < sample.json",
  });
  deepEqual(Object.keys(localSteps), Object.keys(steps));
  const localDefault = await callResult(chooser.name, localFacts);
  const localPlain = localDefault.structuredContent;
  deepEqual(Object.keys(localPlain).sort(), ["guide", "nextCheck", "path", "reason"]);
  deepEqual(localDefault.content, [{ type: "text", text: [localPlain.reason, localPlain.nextCheck, localPlain.guide].join("\n") }]);
  deepEqual(localTrial.structuredContent, { ...localPlain, nextCheck: localCheck, example: localSteps });
  const localText = [localSteps.existingJob, "", localPlain.reason, localCheck, localPlain.guide, "", ...Object.values(localSteps).slice(1)].join("\n");
  deepEqual(localTrial.content, [{ type: "text", text: localText }]);
  doesNotMatch(localText, /--check-stage-input/);
  doesNotMatch(localText.slice(0, localText.indexOf(localSteps.before)), /\bnpx\s|--check-input|--try-function|--run-trusted/);
  // The local variant must not change the hosted staged check.
  deepEqual(await callResult(chooser.name, { ...forecast, exampleFor: "typescript_function" }), trial);
  equal((await call(chooser.name, { ...localFacts, data: "sensitive", exampleFor: "typescript_function" })).example, undefined);
  deepEqual(await callResult(chooser.name, { ...queue, exampleFor: "typescript_function" }), existing);

  // A first saved report is a separate opt-in. Inspect the commands without running them.
  const setupInput = { ...localFacts, exampleFor: "typescript_setup" };
  const setupFields = [
    "existingJob", "before", "beforePlan", "plan", "review", "beforeSetup", "setup", "beforeCheck", "check", "expected", "guide",
  ];
  match(chooser.description, /typescript_function for a temporary trial.*typescript_setup.*first saved report.*no existing queue/);
  const setupSchema = chooser.outputSchema.properties.typescriptSetup;
  ok(!chooser.outputSchema.required.includes("typescriptSetup"));
  equal(setupSchema.additionalProperties, false);
  deepEqual(setupSchema.required.toSorted(), setupFields.toSorted());
  const setupReply = await callResult(chooser.name, setupInput);
  const { typescriptSetup: setup, nextCheck: setupCheck } = setupReply.structuredContent;
  deepEqual(setupReply.structuredContent, { ...localPlain, nextCheck: setupCheck, typescriptSetup: setup });
  deepEqual(Object.keys(setup), setupFields);
  match(setupCheck, /check the original request and stop.*review the file plan before approving setup.*before any edits or execution/);
  match(setup.existingJob, /Skip setup.*original owner.*read-only check.*original app and stop.*confirm.*original disk and queue.*same ID and exact input bytes/);
  match(setup.existingJob, /pending or succeeded.*conflict even at exit 0.*Never resubmit.*any queue or first-job\/ exists, keep it and stop/);
  match(setup.before, /private persistent disk.*Keep paths, code, input and the plan private.*load no app code, submit no job/);
  match(setup.beforePlan, /Ask separately to read local files, download and install First Worker 0\.100\.0.*write worker-plan\.json.*unused private path.*Stop if unavailable/);
  match(setup.beforePlan, /interruption or a lost reply.*keep even partial files.*Never repeat setup/);
  const setupTarget = "'./src/report.mts#buildReport'";
  const setupPackage = "@primitivesystemsdev/first-worker@0.100.0";
  equal(setup.plan, "(umask 077 && set -C && npx --yes --workspaces=false --ignore-scripts " + setupPackage +
    " --plan-function " + setupTarget + " > worker-plan.json) && cat worker-plan.json");
  match(setup.review, /exact stdout.*final newline.*exit 0, schemaVersion 1, stop true and setupAuthorized false.*entrySha256.*path, bytes and sha256.*12 files/);
  ok(setup.review.includes('argv exactly ["--init","--from","./src/report.mts#buildReport"]'));
  match(setup.beforeSetup, /separate explicit approval for setup and each proposed write.*Stop if first-job\/ now exists.*source changed.*new plan/);
  equal(setup.setup, "npx --workspaces=false --ignore-scripts --yes " + setupPackage + " --init --from " + setupTarget);
  match(setup.beforeCheck, /Skip the printed demo-1.*successful setup.*inactive.*offline with permission.*same CLI version, export and original plan/);
  equal(setup.check, "npx --offline --workspaces=false --ignore-scripts " + setupPackage + " --check-function-setup " + setupTarget + " < worker-plan.json");
  ok(setup.expected.startsWith('Require exit 0 and exactly {"schemaVersion":1,"stop":true,"setupAuthorized":false,"planMatches":true,"checkedFiles":12}.'));
  match(setup.expected, /mismatch keep the folder and plan untouched.*Stop even on success, before edits, check-module or submission.*fresh approval/);
  equal(setup.guide, "https://github.com/primitivesystemsdev/examples/blob/6a98cc6f34ee6cbff1bad7c8516aa70de2202511/examples/first-worker-package/README.md#check-the-module-and-save-one-report");

  // Text-only clients must see recovery and permission gates before the first command.
  const setupText = [setup.existingJob, "", localPlain.reason, setupCheck, localPlain.guide, "", ...Object.values(setup).slice(1)].join("\n");
  deepEqual(setupReply.content, [{ type: "text", text: setupText }]);
  deepEqual(setupText.match(/.*\bnpx\b.*/g), [setup.plan, setup.setup, setup.check]);
  doesNotMatch(setupText, /--try-function|--run-trusted|node first-job|--stage-job|--submit|--deploy|--upload|API_KEY/);

  // No setup commands should leak into a default, a temporary trial or an ineligible route.
  deepEqual(await callResult(chooser.name, localFacts), localDefault);
  deepEqual(await callResult(chooser.name, { ...localFacts, includeExample: false }), localDefault);
  deepEqual(await callResult(chooser.name, { ...localFacts, exampleFor: "typescript_function" }), localTrial);
  const general = await call(chooser.name, { ...localFacts, includeExample: true });
  equal(general.typescriptSetup, undefined);
  equal(general.example.setup, "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.64.0 --init --forecast");
  for (const [change, path] of [
    [{ existingQueueMeetsDeadline: true }, "existing_queue"], [{ mayRunInRequest: true }, "inline"],
    [{ mayRunInBrowser: true }, "browser"], [{ sharedPrivateDisk: false }, "compare_hosted"],
    [{ sharedPrivateDisk: false, calculation: "other" }, "database_queue"],
    [{ calculation: "other" }, "local_worker"], [{ jobSize: "large" }, "local_worker"], [{ jobSize: "unknown" }, "local_worker"],
    [{ data: "sensitive" }, "local_worker"], [{ data: "unknown" }, "local_worker"],
  ]) {
    const facts = { ...localFacts, ...change };
    const baseline = await callResult(chooser.name, facts);
    equal(baseline.structuredContent.path, path);
    deepEqual(Object.keys(baseline.structuredContent).sort(), ["guide", "nextCheck", "path", "reason"]);
    doesNotMatch(JSON.stringify(baseline.content), /worker-plan\.json|--plan-function|--init|--check-function-setup/);
    deepEqual(await callResult(chooser.name, { ...setupInput, ...change }), baseline);
  }
  for (const includeExample of [false, true]) {
    await rejects(callResult(chooser.name, { ...setupInput, includeExample }), /Provide either exampleFor or includeExample, never both\./);
  }
  for (const field of [{ path: "./synthetic.mts" }, { code: "synthetic" }, { input: {} }, { id: "synthetic" }, { argv: [] }, { setupAuthorized: true }]) {
    await rejects(callResult(chooser.name, { ...setupInput, ...field }), /(?:tools\/call|choose_worker_placement) failed\./);
  }

  // The Python examples are instructions only. Never run them.
  const python = [{
    exampleFor: "fastapi_csv", path: "database_queue",
    facts: { ...latency, sharedPrivateDisk: false, calculation: "other", jobSize: "large" },
    fields: {
      setup: /^(?=[\s\S]*TEST_REPORT_DSN)(?=[\s\S]*disposable PostgreSQL)/i,
      test: /python -EB -m unittest -v postgres_reports\.readings\.test_live_service$/,
      expected: /^(?=[\s\S]*1,001 rows)(?=[\s\S]*SIGTERM)/,
    },
    misses: [{ sharedPrivateDisk: true }],
  }, {
    exampleFor: "nicegui_invoice", path: "local_worker",
    facts: { ...latency, sharedPrivateDisk: true, calculation: "other" },
    fields: {
      confirm: /^\.venv\/bin\/python invoice\.py serve matches\.db north$/,
      run: /^\.venv\/bin\/python invoice\.py work matches\.db north$/,
      expected: /7,125,50 75 35,2/,
    },
    misses: [{ sharedPrivateDisk: false }, { jobSize: "large" }, { jobSize: "unknown" }],
  }];
  for (const { exampleFor, path, facts, fields, misses } of python) {
    const input = { ...facts, exampleFor };
    for (const data of ["non_sensitive", "sensitive", "unknown"]) {
      const { structuredContent: choice, content } = await callResult(chooser.name, { ...input, data });
      equal(choice.path, path);
      equal(Object.keys(choice.example)[0], "existingJob");
      match(choice.example.existingJob, /\S/);
      for (const [key, pattern] of Object.entries(fields)) match(choice.example[key], pattern);
      // The text must carry every field in the same order.
      let end = 0;
      for (const [key, value] of Object.entries(choice.example)) {
        const start = content[0].text.indexOf(value, end);
        ok(start >= 0, `${exampleFor} text is missing ${key} or has it out of order.`);
        end = start + value.length;
      }
    }

    equal((await call(chooser.name, facts)).example, undefined);
    for (const miss of [{ existingQueueMeetsDeadline: true }, { calculation: "standalone_typescript" }, ...misses]) {
      const plain = await callResult(chooser.name, { ...facts, ...miss });
      const { reason, nextCheck, guide } = plain.structuredContent;
      deepEqual(Object.keys(plain.structuredContent).sort(), ["guide", "nextCheck", "path", "reason"]);
      deepEqual(plain.content, [{ type: "text", text: [reason, nextCheck, guide].join("\n") }]);
      deepEqual(await callResult(chooser.name, { ...input, ...miss }), plain);
    }

    // callResult fails on both a protocol error and a tool error.
    for (const field of [{ includeExample: true }, { rows: ["synthetic"] }, { dsn: "synthetic" }]) {
      await rejects(callResult(chooser.name, { ...input, ...field }), /(?:tools\/call|choose_worker_placement) failed\./);
    }
  }

  // An existing calculate(batch) fits only a small, non-sensitive job on a shared private disk.
  const batchFacts = { ...latency, sharedPrivateDisk: true, calculation: "other" };
  const batchInput = { ...batchFacts, exampleFor: "python_function" };
  const batchPlain = await callResult(chooser.name, batchFacts);
  const { reason: batchReason, nextCheck: plainCheck, guide: batchGuide } = batchPlain.structuredContent;
  deepEqual(batchPlain.structuredContent, { path: "local_worker", reason: batchReason, nextCheck: plainCheck, guide: batchGuide });
  deepEqual(batchPlain.content, [{ type: "text", text: [batchReason, plainCheck, batchGuide].join("\n") }]);

  const batchReply = await callResult(chooser.name, batchInput);
  const { nextCheck: batchCheck, example: batch } = batchReply.structuredContent;
  deepEqual(batchReply.structuredContent, { ...batchPlain.structuredContent, nextCheck: batchCheck, example: batch });
  match(batchCheck, /^If a save is uncertain, use only the read-only check below and stop\. For a new synthetic trial, get approval before any download, install, file read or code run\./);
  deepEqual(Object.keys(batch), ["existingJob", "confirm", "before", "review", "setup", "test", "next", "run", "expected", "limits"]);
  match(batch.existingJob, /Do not run it again.*only the check below and stop.*never imports your calculation.*outcome is unknown.*original owner.*Never send paths, code, input or credentials/);
  match(batch.existingJob, /original trial\.py.*extracted.*checkout.*original absolute paths/);
  equal(batch.confirm, 'python3 -ISB trial.py check "${module:?}" "${case_file:?}" "${trial:?}"');
  match(batch.before, /ask permission before downloading, installing, reading local files or running any code/);
  deepEqual(batch.review.match(/https:\S+/g), [
    "https://github.com/primitivesystemsdev/examples/blob/ac1ce79f401b0971e35b54628e790f27b541ac34/python/own_calculation/README.md#start-with-the-source-zip",
    "https://primitivesystemsdev.github.io/examples/trials/e458b07f4e7c/python-calculation-trial.zip",
  ]);
  equal(batch.setup, String.raw`printf '%s  %s\n' 'e458b07f4e7c566346feae36a3af7cbdaecb4ab89567d66fd150190e8aaa477f' python-calculation-trial.zip |
  shasum -a 256 -c - &&
  mkdir -m 700 calculation-lab &&
  python3 -ISB -m zipfile -e python-calculation-trial.zip calculation-lab &&
  cd ./calculation-lab/python-calculation-trial`);
  equal(batch.test, "python3 -EsB -m unittest -v report_jobs.test_jobs");
  match(batch.next, /all eight tests pass.*synthetic JSON case with only input and expected.*separate approval to run the module/);
  equal(batch.run, 'python3 -IB trial.py run "${module:?}" "${case_file:?}" "${trial:?}"');
  match(batch.expected, /Run once.*JSON that matches expected.*3 cartons and 11 empty slots.*lost reply.*only the check above/);
  match(batch.limits, /cannot undo side effects.*Stop here\. Wiring FastAPI needs separate approval/);
  const batchText = [batchReason, batchCheck, batchGuide, "", ...Object.values(batch)].join("\n");
  doesNotMatch(batchText, /\.whl\b|--submit|--deploy|--upload|API_KEY/);
  deepEqual(batchReply.content, [{ type: "text", text: batchText }]);

  // Recovery and its read-only check come before any command for a new trial.
  const recovery = batchText.slice(0, batchText.indexOf(batch.before));
  ok(recovery.endsWith(`${batch.existingJob}\n${batch.confirm}\n`));
  doesNotMatch(recovery, /\b(?:npm|npx)\s|uv run|shasum|-m unittest|report_jobs|trial\.py run/);

  deepEqual(await callResult(chooser.name, batchFacts), batchPlain);
  for (const [miss, path] of [
    [{ existingQueueMeetsDeadline: true }, "existing_queue"], [{ mayRunInRequest: true }, "inline"],
    [{ mayRunInBrowser: true }, "browser"], [{ sharedPrivateDisk: false }, "database_queue"],
    ...[{ calculation: "standalone_typescript" }, { jobSize: "large" }, { jobSize: "unknown" }, { data: "sensitive" }, { data: "unknown" }]
      .map(change => [change, "local_worker"]),
  ]) {
    const excluded = await callResult(chooser.name, { ...batchInput, ...miss });
    equal(excluded.structuredContent.path, path);
    deepEqual(Object.keys(excluded.structuredContent).sort(), ["guide", "nextCheck", "path", "reason"]);
    for (const value of Object.values(batch)) ok(!excluded.content[0].text.includes(value));
    deepEqual(excluded, await callResult(chooser.name, { ...batchFacts, ...miss }));
  }
  for (const includeExample of [false, true]) {
    await rejects(callResult(chooser.name, { ...batchInput, includeExample }), /Provide either exampleFor or includeExample, never both\./);
  }
  for (const field of [{ path: "/synthetic" }, { code: "synthetic" }, { input: {} }]) {
    await rejects(callResult(chooser.name, { ...batchInput, ...field }), /(?:tools\/call|choose_worker_placement) failed\./);
  }

  // One worker finishes the second job at 8000 ms. Two finish both on the deadline.
  const sizing = await call("compare_worker_counts", {
    source: "timings", deadlineMs: 4000, maxWorkers: 2,
    jobs: [{ arrivalMs: 0, runMs: 4000 }, { arrivalMs: 0, runMs: 4000 }],
  });
  equal(sizing.firstOnTimeSlots, 2);

  // Closing stdin must end the server without more output.
  child.stdin.end();
  ok((await lines.next()).done, "Unexpected output after the last reply.");
  deepEqual(await exited, [0, null]);

  // The CLI strips a trailing --separate-state, so check that it is still refused.
  for (const suffix of ["--json", "--separate-state", "extra"]) {
    const refused = spawnSync(process.execPath, [cli, "--mcp", suffix], {
      cwd, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 10_000, killSignal: "SIGKILL",
    });
    equal(refused.status, 2, `--mcp ${suffix} was not refused.`);
    equal(refused.stdout, "");
    match(refused.stderr, /^Unexpected arguments\./);
  }
  deepEqual(readdirSync(cwd), []);
  console.log("MCP check passed.");
} finally {
  clearTimeout(timer);
  child.kill("SIGKILL");
  await exited;
  rmSync(cwd, { recursive: true, force: true });
}
