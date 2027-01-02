// Trusted checkout only. Node 24.24.0, npm 11.21.3 and macOS or Linux tar.
// node verify.mjs [--tarball /path/to/download.tgz] [--sha256 <reviewed digest>]
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import {
  mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { parseArgs } from "node:util";
import pkg from "./manifest.json" with { type: "json" };

const { values } = parseArgs({ options: { tarball: { type: "string" }, sha256: { type: "string" } } });
const root = new URL("../../", import.meta.url);
const cli = "examples/first-worker.mjs";
const starter = [
  "README.md", "worker.mjs", "worker.test.mjs", "check-csv.mjs", "save-csv.mjs", "verify-job.mjs", "check-result.mjs",
  "check-result-sdk.mjs", "jobs/csv-export.ts", "jobs/csv-export.json",
];
const route = ["route.mjs", "route.d.mts", "route.test.mjs.template", "route.md"];
const invoiceContract = "examples/invoice-openapi/openapi.json";
const bring = ["forecast.ts", "forecast-http.mjs.template", "forecast-sample.json", "sample.mjs", "stage.mjs", "replay.mjs", "check-entry.mjs", "check-preview.mjs",
  "check-answer.mjs", "terminal.mjs", "hosted.mjs"];
// Match SERVER and PACKAGE in examples/postgres-worker/bundle.py.
const postgres = [
  "README.md", "demo-orders.sql", "demo.mjs", "input.d.mts", "input.mjs", "queue.d.mts", "queue.mjs",
  "report.mts", "route.d.mts", "route.md", "route.mjs", "route.test.mjs", "schema.sql",
];
const service = ["service.mjs", "SERVICE.md"];
const appReport = ["README.md", "compose/bills.mts", "demo.mjs", "install.mjs", "pool.mjs", "read.mjs", "report.mjs"];
const queryGuide = "skills/primitive-postgres-report/SKILL.md";
const postgresPackage = {
  name: "primitive-postgres-worker",
  private: true,
  engines: { node: ">=24.24.0 <25 || >=26.15.1 <27" },
  dependencies: { pg: "8.23.1" },
};
const guide = "skills/primitive-local-forecast/SKILL.md";
const comparisonGuide = "skills/primitive-compare-forecast/SKILL.md";
const postgresGuide = "skills/primitive-tanstack-postgres/SKILL.md";
const nextGuide = "skills/primitive-nextjs-postgres/SKILL.md";
const period = "skills/primitive-period-report";
const periodFiles = new Map([
  [`${period}/SKILL.md`, new URL("./period-skill.md", import.meta.url)],
  [`${period}/orders.mts`, new URL("../bring-a-job/orders.mts", import.meta.url)],
  [`${period}/november.json`, new URL("../bring-a-job/november.json", import.meta.url)],
]);
const tanstackRoute = "examples/tanstack-postgres/reports.$.ts";
const nextjs = ["route.ts", "client.ts", "NovemberReport.tsx"];
const nextSource = name => "examples/next-postgres/" + name;
const plugin = "opencode/job-input/index.js";
const piExtension = "examples/pi-first-export/index.js";
const fastify = "examples/first-worker-package/fastify/index";
const files = [
  plugin, piExtension,
  fastify + ".mjs", fastify + ".d.mts",
  ...["index.mjs", "server.js", "server.d.ts"].map(name => "examples/first-worker-package/nuxt/" + name),
  cli, "examples/try-function.mjs", "examples/function-worker.mjs", "examples/own-function/serve.mjs", "examples/first-job.md",
  "examples/function-client.mjs", "examples/function-client.d.mts", "examples/function-save-text.mjs",
  "examples/function-route.mjs.template", "examples/function-route.d.mts",
  "examples/check-job-input.mjs", "examples/worker-crash.mjs", "examples/hosted-export.mjs",
  "examples/sample-totals.mjs",
  "worker-pilot/where.mjs", "examples/worker-planner/placement.mjs",
  "examples/worker-planner/placement-example.mjs",
  ...["server.mjs", "comparison.html", "THIRD-PARTY-NOTICES.txt", "LICENSE"]
    .map(name => "examples/worker-planner/dist/" + name),
  "worker-pilot/size.mjs", "worker-pilot/replay.mjs", "worker-pilot/log-trace.mjs", "worker-pilot/scenarios.mjs",
  ...["index.mjs", "files/+page.svelte", "files/+page.server.js", "files/invoice.server.js",
    "my-report/+page.svelte", "my-report/+page.server.js",
    "csv-import/+page.svelte", "csv-import/+page.server.js"]
    .map(name => "examples/own-function/sv/" + name),
  ...starter.map(name => "examples/first-export/" + name),
  ...route.map(name => "examples/invoice-job/" + name),
  invoiceContract,
  ...bring.map(name => "examples/bring-a-job/" + name),
  ...postgres.map(name => "examples/postgres-worker/" + name),
  ...service.map(name => "examples/postgres-service/" + name),
  ...appReport.map(name => "examples/postgres-report/" + name),
  tanstackRoute, ...nextjs.map(nextSource), nextSource("plan-route.mjs"),
];
assert.equal(process.version, "v24.24.0");
assert.equal(pkg.name, "@primitivesystemsdev/first-worker");
assert.equal(pkg.mcpName, "io.github.primitivesystemsdev/worker-planner");
assert.equal(pkg.license, "MIT");
assert.notEqual(pkg.private, true);
assert.equal(pkg.engines.node, ">=24.24.0 <25 || >=26.15.1 <27");
assert.equal(pkg.publishConfig.access, "public");
assert.deepEqual(pkg.bin, { "primitive-first-worker": cli });
assert.deepEqual(pkg.files.toSorted(), [...files, guide, comparisonGuide, postgresGuide, queryGuide, nextGuide, ...periodFiles.keys(), "CHANGELOG.md", "GUIDE.md"].toSorted());
assert(pkg.keywords.includes("nextjs"));
assert(pkg.keywords.includes("sv-add"));
assert(pkg.keywords.includes("opencode-plugin"));
assert(pkg.keywords.includes("pi-package"));
assert(pkg.keywords.includes("pi-extension"));
assert(pkg.keywords.includes("pi-skill"));
// An explicit Pi manifest replaces conventional discovery. Keep the six guides visible.
// This pins the video URL offline. Check the live file before release.
assert.deepEqual(pkg.pi, {
  extensions: ["./" + piExtension], skills: ["./skills"],
  video: "https://primitivesystemsdev.github.io/examples/skills/pi-first-worker-0851.mp4",
});
assert.equal(JSON.parse(readFileSync(new URL("./nuxt/package.json", import.meta.url))).name, pkg.name);
assert.deepEqual(pkg.exports, {
  "./fastify": { types: "./" + fastify + ".d.mts", default: "./" + fastify + ".mjs" },
  "./nuxt": "./examples/first-worker-package/nuxt/index.mjs", "./sv": "./examples/own-function/sv/index.mjs",
  "./server": "./" + plugin, "./*": "./*",
});
assert.deepEqual(pkg.peerDependencies, { sv: "^1.12.1", "@opencode/plugin": "^2.6.7" });
assert.deepEqual(pkg.peerDependenciesMeta, { sv: { optional: true }, "@opencode/plugin": { optional: true } });
for (const key of ["scripts", "dependencies", "devDependencies", "optionalDependencies"]) {
  assert(!(key in pkg), "Unexpected " + key);
}

const dir = mkdtempSync(join(tmpdir(), "verify-first-worker-"));
try {
  const env = {
    PATH: process.env.PATH, HOME: dir, TMPDIR: dir, LC_ALL: "C",
    npm_config_offline: "true", npm_config_ignore_scripts: "true", npm_config_update_notifier: "false",
    npm_config_userconfig: join(dir, "user.npmrc"), npm_config_globalconfig: join(dir, "global.npmrc"),
  };
  const run = (cmd, ...args) => execFileSync(cmd, args, { cwd: dir, env, timeout: 90000 });
  writeFileSync(join(dir, "package.json"), JSON.stringify({
    name: "local-smoke", private: true,
    scripts: { "export:next": "cd ./first-export && node worker.mjs work-next" },
  }));
  assert.equal(run("npm", "--version").toString().trim(), "11.21.3");
  const archive = join(dir, `primitivesystemsdev-first-worker-${pkg.version}.tgz`);
  run(process.execPath, join(import.meta.dirname, "pack.mjs"));
  const bytes = readFileSync(archive);
  const digest = hash("sha256", bytes);
  if (values.sha256 !== undefined) assert.equal(digest, values.sha256);
  if (values.tarball !== undefined) {
    assert(bytes.equals(readFileSync(values.tarball)), "Tarball differs from the local build");
  }
  // The first field and final path are common to BSD and GNU tar for these filenames.
  const entries = run("tar", "-tvzf", archive).toString().trimEnd().split("\n");
  const expected = new Map([
    ["package.json", new URL("./manifest.json", import.meta.url)],
    ["README.md", new URL("./npm.md", import.meta.url)],
    ["GUIDE.md", new URL("./README.md", import.meta.url)],
    ["CHANGELOG.md", new URL("./CHANGELOG.md", import.meta.url)],
    ["LICENSE", new URL("LICENSE", root)],
    [guide, new URL("./forecast-skill.md", import.meta.url)],
    [comparisonGuide, new URL("./compare-forecast-skill.md", import.meta.url)],
    [postgresGuide, new URL("./postgres-skill.md", import.meta.url)],
    [queryGuide, new URL("./query-skill.md", import.meta.url)],
    [nextGuide, new URL("./next-skill.md", import.meta.url)],
    ...periodFiles,
    ...files.map(name => [name, new URL(name, root)]),
  ]);
  for (const line of entries) {
    const path = line.split(/\s+/).at(-1);
    const name = path.slice("package/".length);
    assert(path.startsWith("package/") && expected.has(name), "Unexpected entry " + path);
    assert.equal(line.slice(0, 10), name === cli ? "-rwxr-xr-x" : "-rw-r--r--", name);
    assert(run("tar", "-xOzf", archive, path).equals(readFileSync(expected.get(name))), name);
    expected.delete(name);
  }
  assert.deepEqual([...expected.keys()], [], "Missing archive files");

  run("npm", "install", "--offline", "--ignore-scripts", "--no-audit", "--no-fund", "--no-save", archive);
  const installedRoot = join(dir, "node_modules", pkg.name);
  // npm truncated the previous registry README at 65,536 characters.
  const quickstart = readFileSync(join(installedRoot, "README.md"), "utf8");
  assert(quickstart.length < 65_536, "Keep the long walkthroughs in GUIDE.md");
  assert(quickstart.includes("GUIDE.md"));
  assert(quickstart.includes(`npx --workspaces=false --ignore-scripts ${pkg.name}@${pkg.version} --local-sample`));
  assert(readFileSync(join(installedRoot, "CHANGELOG.md"), "utf8").includes(`\n## [${pkg.version}]\n`),
    "Missing changelog heading for " + pkg.version);
  run(process.execPath, join(import.meta.dirname, "mcp.check.mjs"), join(installedRoot, cli));
  // Every non-MCP command below must work without loading the server.
  writeFileSync(join(installedRoot, "examples/worker-planner/dist/server.mjs"), "process.exit(98);\n");
  // Optional integrations do not install their frameworks.
  run(process.execPath, "--input-type=module", "-e", `
    import assert from "node:assert/strict";
    import firstWorker from "@primitivesystemsdev/first-worker/fastify";
    import addon from "@primitivesystemsdev/first-worker/sv";
    import { existsSync } from "node:fs";
    assert(!existsSync("node_modules/fastify"));
    assert.equal(typeof firstWorker, "function");
    assert.equal(import.meta.resolve("@primitivesystemsdev/first-worker/fastify"),
      import.meta.resolve("@primitivesystemsdev/first-worker/${fastify}.mjs"));
    assert(!existsSync("node_modules/nuxt"));
    assert.equal(addon.id, "first-worker");
    assert(!existsSync("node_modules/sv"));
    for (const path of ["examples/first-worker.mjs", "worker-pilot/replay.mjs", "package.json"]) {
      assert(existsSync(new URL(import.meta.resolve("@primitivesystemsdev/first-worker/" + path))));
    }
  `);
  // Resolve the types condition without loading declarations or installing a compiler.
  run(process.execPath, "--conditions=types", "--input-type=module", "-e", `
    import assert from "node:assert/strict";
    import { existsSync } from "node:fs";
    const types = import.meta.resolve("@primitivesystemsdev/first-worker/fastify");
    assert.equal(types, import.meta.resolve("@primitivesystemsdev/first-worker/${fastify}.d.mts"));
    assert(existsSync(new URL(types)));
  `);
  // Model Pi's project-local package layout. Run only the installed extension and CLI.
  {
    const cwd = join(dir, "pi project");
    const managed = join(cwd, ".pi", "npm", "node_modules", pkg.name);
    mkdirSync(join(managed, ".."), { recursive: true });
    const blocks = [...readFileSync(join(installedRoot, guide), "utf8").matchAll(/```sh\n([\s\S]*?)\n```/g)]
      .map(match => match[1]);
    const [setup, save, read, finish] = blocks;
    assert.match(setup, /^worker_install=app &&/);
    const piSetup = setup.replace("worker_install=app", "worker_install=pi");
    const step = script => execFileSync("sh", ["-c", script], { cwd, env, encoding: "utf8", timeout: 30000 }).trim();
    renameSync(installedRoot, managed);
    try {
      const readme = readFileSync(join(managed, "GUIDE.md"), "utf8");
      assert(readme.includes(`pi install --local npm:${pkg.name}@${pkg.version}`));
      const { pathToFileURL } = await import("node:url");
      const { default: register } = await import(pathToFileURL(join(managed, pkg.pi.extensions[0])));
      const commands = new Map();
      register({ registerCommand: (name, { handler }) => commands.set(name, handler) });
      assert.deepEqual([...commands.keys()].sort(), ["check-first-job", "first-export", "first-job"]);
      const notices = [];
      const ctx = { cwd, hasUI: true, mode: "tui", isProjectTrusted: () => true, ui: {
        input: async () => "./report.mts#total", confirm: async () => true,
        notify: (message, level) => notices.push({ message, level }),
      } };
      await commands.get("first-export")("", ctx);
      assert.equal(notices.at(-1).level, "info");
      assert.match(notices.at(-1).message, /100000 rows.*Retry returned the same SHA-256/);
      assert.match(notices.at(-1).message, /check-csv\.mjs' november 2026-11$/);
      writeFileSync(join(cwd, "report.mts"), 'throw Error("must not import"); export const total = () => 19;');
      writeFileSync(join(cwd, "sample.json"), '{"orders":[7,12]}');
      await commands.get("first-job")("", ctx);
      assert.equal(notices.at(-1).level, "info");
      assert.match(notices.at(-1).message, /1 pending and 0 completed/);
      const queue = join(cwd, "first-job", "requests.sqlite");
      const before = readFileSync(queue);
      await commands.get("check-first-job")("", ctx);
      assert.equal(notices.length, 3);
      assert.equal(notices.at(-1).level, "info");
      assert.match(notices.at(-1).message, /work-checked report-1/);
      assert.deepEqual(readFileSync(queue), before);
      // Ordinary CLI commands must not load Pi.
      writeFileSync(join(managed, piExtension), "process.exit(96);\n");
      // Pi exposes the skill, but its package is outside the app's resolution path.
      step(piSetup);
      step(save); // Simulate losing the reply. Read before pickup in a fresh shell.
      assert.equal(step(read), '202 {"status":"pending"}');
      assert.match(step(finish), /200 .*"status":"succeeded".*"stockouts":623/);
      assert.deepEqual(readFileSync(queue), before);
    } finally {
      renameSync(managed, installedRoot);
    }
    // With only a hoisted app dependency, Pi mode must stop instead of falling back.
    const app = join(dir, "forecast app");
    mkdirSync(app, { mode: 0o700 });
    const options = { cwd: app, env, encoding: "utf8", timeout: 10000 };
    assert.equal(spawnSync("sh", ["-c", piSetup], options).status, 1);
    assert.deepEqual(readdirSync(app), []);
    execFileSync("sh", ["-c", setup], options);
    assert.deepEqual(readdirSync(app), ["forecast-worker"]);
  }
  // Register the installed OpenCode plugin with a host that offers only tool registration.
  run(process.execPath, "--input-type=module", "-e", `
    import assert from "node:assert/strict";
    import { existsSync } from "node:fs";
    import { resolve } from "node:path";
    import { pathToFileURL } from "node:url";
    import plugin from "@primitivesystemsdev/first-worker/server";
    import { lambdaForecast, localTypescriptFunction, pythonFunction, typescriptFunction, typescriptSetup } from "@primitivesystemsdev/first-worker/examples/worker-planner/placement-example.mjs";
    assert(!existsSync("node_modules/@opencode"));
    assert.equal(import.meta.resolve("@primitivesystemsdev/first-worker/server"),
      pathToFileURL(resolve("node_modules/@primitivesystemsdev/first-worker/opencode/job-input/index.js")).href);
    const tools = new Map();
    const dispose = await plugin.setup({ tool: { async transform(register) {
      register({ add: tool => tools.set(tool.name, tool) });
      return { dispose: async () => tools.clear() };
    } } });
    assert.deepEqual([...tools.keys()].sort(), [
      "primitive_check_job_input", "primitive_choose_worker", "primitive_trial_guide",
    ]);
    const trialGuide = tools.get("primitive_trial_guide");
    const inspect = async step => JSON.parse((await trialGuide.execute({ step }, {
      signal: new AbortController().signal,
    })).content);
    assert.match((await inspect("unsure")).stop, /Do not submit/);
    assert.doesNotMatch(JSON.stringify(await inspect("check_csv")), /--run-free-sample/);
    assert.match((await inspect("fresh_csv")).local, /--json$/);
    assert.match((await inspect("inspect_terminal")).local, /--inspect-trial/);
    const facts = {
      mayRunInRequest: false, existingQueueMeetsDeadline: false, mayRunInBrowser: false,
      sharedPrivateDisk: false, calculation: "standalone_typescript", jobSize: "small", data: "unknown",
    };
    const call = {
      sessionID: "session", agent: "build", messageID: "message", id: "call",
      signal: new AbortController().signal,
    };
    for (const [changes, path] of [
      [{ sharedPrivateDisk: true }, "local_worker"],
      [{ existingQueueMeetsDeadline: true }, "existing_queue"],
      [{}, "database_queue"],
    ]) {
      const { content } = await tools.get("primitive_choose_worker").execute({ ...facts, ...changes }, call);
      const decision = JSON.parse(content);
      assert.equal(decision.path, path);
      assert.equal("example" in decision, false);
    }
    const preview = await tools.get("primitive_choose_worker").execute({ ...facts, includeExample: true }, call);
    const { path, example } = JSON.parse(preview.content);
    assert.equal(path, "database_queue");
    assert.equal(example.setup, "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.61.5 --init --postgres");
    assert.equal(example.test, "node --test postgres-worker/server/route.test.mjs");
    assert.equal("customQuery" in example, false);
    const query = await tools.get("primitive_choose_worker").execute({
      ...facts, calculation: "other", jobSize: "unknown", includeExample: true,
    }, call);
    const { customQuery, ...monthly } = JSON.parse(query.content).example;
    assert.deepEqual(monthly, example);
    assert.equal(customQuery.setup, example.setup + " --report './bills.mts#buildReport'");
    assert.equal(customQuery.check, "node postgres-worker/server/report.mjs");
    const next = await tools.get("primitive_choose_worker").execute({
      ...facts, calculation: "other", jobSize: "unknown", exampleFor: "nextjs_monthly",
    }, call);
    const { example: report } = JSON.parse(next.content);
    const prefix = "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1";
    assert.equal(report.plan, prefix + " --plan-next-report");
    assert.equal(report.planJson.run, report.plan + " --json");
    assert.equal(report.missing.setup, prefix + " --init --postgres --nextjs --fit-app");
    assert.equal(report.missing.test, example.test);
    assert.deepEqual(next.content.match(/--init/g), ["--init"]);
    const pythonPlan = async input => JSON.parse((await tools.get("primitive_choose_worker").execute({
      ...facts, calculation: "other", ...input,
    }, call)).content);
    const csv = await pythonPlan({ jobSize: "large", data: "sensitive", exampleFor: "fastapi_csv" });
    assert.equal(csv.path, "database_queue");
    assert.match(csv.example.test, /postgres_reports[.]readings[.]test_live_service$/);
    const invoice = await pythonPlan({ sharedPrivateDisk: true, exampleFor: "nicegui_invoice" });
    assert.equal(invoice.path, "local_worker");
    assert.equal(invoice.example.run, ".venv/bin/python invoice.py work matches.db north");
    for (const exampleFor of ["fastapi_csv", "nicegui_invoice"]) {
      const input = { sharedPrivateDisk: exampleFor === "nicegui_invoice", existingQueueMeetsDeadline: true };
      assert.deepEqual(await pythonPlan({ ...input, exampleFor }), await pythonPlan(input));
    }
    const chooser = tools.get("primitive_choose_worker");
    assert(chooser.input.properties.exampleFor.enum.includes("python_function"));
    const batch = { sharedPrivateDisk: true, data: "non_sensitive", jobSize: "small" };
    const calculation = await pythonPlan({ ...batch, exampleFor: "python_function" });
    assert.equal(calculation.path, "local_worker");
    assert.deepEqual(calculation.example, pythonFunction);
    assert.match(calculation.nextCheck, /read-only check.*stop.*get approval/);
    assert.equal((await pythonPlan(batch)).example, undefined);
    for (const change of [{ data: "unknown" }, { jobSize: "large" },
      { sharedPrivateDisk: false }, { existingQueueMeetsDeadline: true }]) {
      const input = { ...batch, ...change };
      assert.deepEqual(await pythonPlan({ ...input, exampleFor: "python_function" }), await pythonPlan(input));
    }
    assert(chooser.input.properties.exampleFor.enum.includes("lambda_forecast"));
    const plan = async input => JSON.parse((await chooser.execute(input, call)).content);
    const forecast = { ...facts, data: "non_sensitive" };
    const plain = await plan(forecast);
    assert.equal(plain.path, "compare_hosted");
    assert.equal(plain.example, undefined);
    assert.deepEqual(await plan({ ...forecast, exampleFor: "lambda_forecast" }), { ...plain, example: lambdaForecast });
    const queue = { ...forecast, existingQueueMeetsDeadline: true };
    const existing = await plan(queue);
    assert.equal(existing.path, "existing_queue");
    assert.equal(existing.example, undefined);
    assert.deepEqual(await plan({ ...queue, exampleFor: "lambda_forecast" }), existing);
    assert(chooser.input.properties.exampleFor.enum.includes("typescript_function"));
    const trial = await plan({ ...forecast, exampleFor: "typescript_function" });
    assert.equal(trial.path, "compare_hosted");
    assert.match(trial.nextCheck, /^If a submission is uncertain/);
    assert.deepEqual(trial.example, typescriptFunction);
    const localFacts = { ...forecast, sharedPrivateDisk: true };
    assert(chooser.input.properties.exampleFor.enum.includes("typescript_setup"));
    const setupReply = await plan({ ...localFacts, exampleFor: "typescript_setup" });
    assert.equal(setupReply.path, "local_worker");
    assert.match(setupReply.nextCheck, /uncertain.*original request.*review the file plan.*before any edits/);
    assert.deepEqual(setupReply.typescriptSetup, typescriptSetup);
    assert.equal(setupReply.example, undefined);
    assert.equal((await plan(localFacts)).typescriptSetup, undefined);
    assert.deepEqual(await plan({ ...queue, exampleFor: "typescript_setup" }), existing);
    assert.deepEqual(await plan({ ...forecast, exampleFor: "typescript_setup" }), plain);
    const localTrial = await plan({ ...localFacts, exampleFor: "typescript_function" });
    assert.equal(localTrial.path, "local_worker");
    assert.match(localTrial.nextCheck, /read-only check.*private directory.*separate permission/);
    const { existingJob, checkInput, inputResult } = localTrial.example;
    assert.match(existingJob, /confirm.*original ID and exact input bytes.*conflict even at exit 0/);
    assert.match(checkInput, / --check-input < sample[.]json$/);
    assert.match(inputResult, /ok true.*local input limit/);
    assert.match(trial.example.checkInput, / --check-stage-input < sample[.]json$/);
    assert.deepEqual(localTrial.example, localTypescriptFunction);
    assert.equal((await plan(localFacts)).example, undefined);
    assert.equal((await plan({ ...localFacts, data: "sensitive", exampleFor: "typescript_function" })).example, undefined);
    assert.deepEqual(await plan({ ...queue, exampleFor: "typescript_function" }), existing);
    await dispose();
    assert.equal(tools.size, 0);
  `);
  // From here on, any command that loads the optional plugin exits 97 and fails its check.
  writeFileSync(join(dir, "node_modules", pkg.name, plugin), "process.exit(97);\n");
  const bin = join(dir, "node_modules/.bin/primitive-first-worker");
  assert.equal(realpathSync(bin), realpathSync(join(installedRoot, cli)));
  const result = JSON.parse(run(bin, "--json"));
  assert.equal(result.csvsEqual, true);
  assert.deepEqual(result.cases.map(c => [c.requestId, c.records, c.rows]), [
    ["same", 1, 100000], ["changed", 2, 100000],
  ]);
  const input = execFileSync(bin, ["--check-input"], {
    cwd: dir, env, timeout: 10000, input: '{"orderId":"9007199254740993"}',
  });
  assert.equal(JSON.parse(input).ok, true);
  // Reopen just the saved CSV in a new process. Stdout must be ready to redirect to a job.
  {
    const cwd = join(dir, "saved sample");
    mkdirSync(cwd, { mode: 0o700 });
    const options = { cwd, env, encoding: "utf8", timeout: 30000, stdio: "pipe" };
    const sample = (...args) => spawnSync(bin, args, options);
    const saved = sample("--local-sample", "--save-csv", "report.csv");
    assert.equal(saved.status, 0, saved.stderr);
    assert.equal(JSON.parse(saved.stdout).hosted, false);
    const expected = JSON.stringify(Array.from({ length: 200 }, (_, i) => (i + 1) * 10)) + "\n";
    const recovered = sample("--sample-totals", "report.csv");
    assert.equal(recovered.status, 0, recovered.stderr);
    assert.equal(recovered.stdout, expected);
    assert.match(recovered.stderr, /no receipt checked/);
    assert.deepEqual(JSON.parse(execFileSync(bin, ["--check-stage-input"], { ...options, input: recovered.stdout })),
      { mode: "input-only", ok: true, inputEnvelope: "items" });

    // The local summary isn't a hosted receipt. Build a fixture without making a request.
    writeFileSync(join(cwd, "local.json"), saved.stdout);
    const csv = readFileSync(join(cwd, "report.csv"), "utf8");
    writeFileSync(join(cwd, "fixture.json"), JSON.stringify({
      backend: "fixture", rows: 200, attempts: [42, 0], replayMatched: true, writes: 1,
      bytes: Buffer.byteLength(csv), sha256: hash("sha256", csv), anonymousStatus: 403,
      costMicroUsd: 0, elapsedMs: 12, deletionRequested: true, tokenRevoked: true,
    }));
    const paired = sample("--sample-totals", "report.csv", "fixture.json");
    assert.equal(paired.status, 0, paired.stderr);
    assert.equal(paired.stdout, expected);
    assert.match(paired.stderr, /fixture receipt matches/);
    writeFileSync(join(cwd, "report.csv"), csv.replace("200,2000\n", "200,2001\n"));
    const synthetic = sample("--sample-from-receipt", "fixture.json");
    assert.equal(synthetic.status, 0, synthetic.stderr);
    assert.equal(synthetic.stdout, expected);
    assert.match(synthetic.stderr, /Synthetic totals only.*No CSV checked/);
    for (const args of [
      ["--sample-totals", "report.csv"],
      ["--sample-from-receipt", "local.json"],
      ["--sample-totals", "--sample-from-receipt", "fixture.json"],
    ]) {
      const failed = sample(...args);
      assert([1, 2].includes(failed.status), args.join(" "));
      assert.equal(failed.stdout, "", args.join(" "));
    }
  }
  // Use the installed binary in an app that already has a reports page.
  {
    const app = join(dir, "first report");
    const page = join(app, "src/app/reports");
    mkdirSync(page, { recursive: true });
    writeFileSync(join(app, "package.json"), '{"private":true}');
    writeFileSync(join(page, "page.tsx"), "throw new Error('page loaded');");
    const options = { cwd: app, env, encoding: "utf8", timeout: 10000, stdio: "pipe" };
    const snapshot = () => readdirSync(app, { recursive: true, withFileTypes: true }).map(entry => {
      const path = join(entry.parentPath, entry.name);
      assert(entry.isDirectory() || entry.isFile(), path);
      return [path, entry.isFile() ? readFileSync(path) : null];
    }).sort(([a], [b]) => a.localeCompare(b));
    const original = snapshot();
    const output = execFileSync(bin, ["--plan-next-report"], options);
    assert.ok(output.startsWith("PLAN_API_REPORTS\n"));
    assert.ok(output.includes("src/app/api/reports/[[...path]]/route.ts"));
    assert.ok(output.includes("../../../../../postgres-worker/server/route.mjs"));
    assert.deepEqual(snapshot(), original);
    // Match the listed fields exactly, allow others and require an unchanged app.
    const planJson = (status, expected) => {
      const before = snapshot();
      const planned = spawnSync(bin, ["--plan-next-report", "--json"], options);
      assert.equal(planned.status, status, planned.stderr);
      assert.equal(planned.stderr, "");
      assert.match(planned.stdout, /^\{.*\}\n$/);
      const record = JSON.parse(planned.stdout);
      assert.deepEqual(record, {
        ...record, ok: status === 0, schemaVersion: 1, stop: true, setupAuthorized: false, ...expected,
      });
      assert.deepEqual(snapshot(), before);
      return { record, stdout: planned.stdout };
    };
    const names = {
      code: "PLAN_API_REPORTS", layout: "src/app",
      route: "src/app/api/reports/[[...path]]/route.ts", panel: "src/app/NovemberReport.tsx",
      client: "src/lib/order-report.ts", access: "src/lib/report-access.ts",
      reportPath: "/api/reports", passReportPath: true,
      routeImports: [
        'import { authorizedReportOwner, pool, reportOrigin } from "../../../../lib/report-access";',
        'import { handleReportRequest } from "../../../../../postgres-worker/server/route.mjs";',
        'import { reportPath } from "../../../../lib/order-report";',
      ],
    };
    const planMissing = () => planJson(0, { ...names, workerStatus: "missing", nextStep: "REVIEW_BEFORE_SETUP" });
    const firstPlan = planMissing();
    assert(Array.isArray(firstPlan.record.review));
    assert.equal(planMissing().stdout, firstPlan.stdout);

    const fit = ["--init", "--postgres", "--nextjs", "--fit-app"];
    const readme = readFileSync(join(installedRoot, "GUIDE.md"), "utf8");
    const command = `npx --workspaces=false --ignore-scripts --yes ${pkg.name}@${pkg.version}`;
    assert(readme.includes(`\n${command} ${fit.join(" ")}\n`), "Missing fitted setup in the installed guide");
    assert(readme.includes(`\n${command} --plan-next-report --json\n`), "Missing JSON route plan in the installed guide");
    const init = () => execFileSync(bin, fit, options);
    const worker = join(app, "postgres-worker");
    assert(init().includes("route.ts.template -> src/app/api/reports/[[...path]]/route.ts"));
    assert.deepEqual(snapshot().filter(([path]) => path !== worker && !path.startsWith(worker + "/")), original);
    planJson(0, { ...names, workerStatus: "existing", nextStep: "REVIEW_EXISTING_WORKER" });
    const template = name => join(worker, "nextjs", name + ".template");
    const route = readFileSync(template("route.ts"), "utf8");
    assert(route.includes('from "../../../../lib/report-access"'));
    assert(route.includes('from "../../../../../postgres-worker/server/route.mjs"'));
    assert(route.includes('import { reportPath } from "../../../../lib/order-report"'));
    assert(route.includes("return handleReportRequest(request, owner, pool, reportPath);"));
    assert.match(readFileSync(template("client.ts"), "utf8"), /^export const reportPath[^=]*= "\/api\/reports";$/m);
    assert(readFileSync(template("NovemberReport.tsx"), "utf8").includes('from "../lib/order-report"'));

    writeFileSync(template("route.ts"), "// Local edit\n");
    const edited = snapshot();
    assert.throws(init, error => error.status === 2 && error.stderr.toString().startsWith("REFUSED_WORKER_EXISTS\n"));
    assert.deepEqual(snapshot(), edited);

    // An empty folder at the planned route is enough to refuse. Keep this last.
    mkdirSync(join(app, "src/app/api/reports"), { recursive: true });
    planJson(2, {
      code: "REFUSED_OCCUPIED", layout: null, workerStatus: "unknown", nextStep: "REVIEW_BY_HAND",
    });
  }
  const placementDemo = JSON.parse(run(bin, "--where", "--demo"));
  assert.equal(placementDemo.path, "local_worker");
  assert.deepEqual(Object.keys(placementDemo).sort(), ["guide", "nextCheck", "path", "reason"]);
  const csvDemo = JSON.parse(run(bin, "--where", "--demo", "csv"));
  assert.equal(csvDemo.path, "local_worker");
  assert.deepEqual(Object.keys(csvDemo).sort(), Object.keys(placementDemo).sort());
  assert.match(csvDemo.nextCheck, /check-csv\.mjs november 2026-11.*status november.*work-checked november 2026-11.*--check november 2026-11 november\.csv/);
  assert(!readdirSync(dir).includes("first-export"), "The CSV preview created a worker");
  const forecastDemo = JSON.parse(run(bin, "--where", "--demo", "forecast"));
  assert.equal(forecastDemo.path, "compare_hosted");
  assert.deepEqual(Object.keys(forecastDemo).sort(), Object.keys(placementDemo).sort());
  assert.equal(forecastDemo.guide, "https://github.com/primitivesystemsdev/examples/blob/65ad843e3a363a602cd9cf9d3a0475c681d9f293/examples/first-worker-package/README.md#forecast-stock-for-a-serverless-app");
  assert.match(forecastDemo.nextCheck, /--init --forecast.*623 stockouts/);
  const queryDemo = JSON.parse(run(bin, "--where", "--demo", "query"));
  assert.equal(queryDemo.path, "database_queue");
  assert.deepEqual(Object.keys(queryDemo).sort(), Object.keys(placementDemo).sort());
  assert.equal(queryDemo.guide, "https://github.com/primitivesystemsdev/examples/blob/56ffaeda9bc0e33572aca7dd6cb044dc7f556d0d/examples/postgres-report/README.md");
  const querySetup = "--init --postgres --bills";
  assert(queryDemo.nextCheck.includes(querySetup));
  const querySkill = readFileSync(join(dir, "node_modules", pkg.name, queryGuide), "utf8");
  assert(querySkill.includes(`node "$cli" ${querySetup}`), "Intent should set up the same sample as --demo query");
  assert(querySkill.includes(`node "$cli" --init --postgres --report './src/bills.mts#buildReport'`));
  const pythonDemo = JSON.parse(run(bin, "--where", "--demo", "python"));
  assert.equal(pythonDemo.path, "local_worker");
  assert.deepEqual(Object.keys(pythonDemo).sort(), Object.keys(placementDemo).sort());
  const { pathToFileURL } = await import("node:url");
  const { pythonFunction, pythonGuide } = await import(pathToFileURL(join(installedRoot, "examples/worker-planner/placement-example.mjs")));
  assert.equal(pythonDemo.guide, pythonGuide);
  assert.equal(pythonDemo.nextCheck, Object.values(pythonFunction).join("\n"));

  const placementFacts = facts => JSON.parse(execFileSync(bin, ["--where"], {
    cwd: dir, env, timeout: 10000, input: JSON.stringify(facts),
  }));
  const schema = JSON.parse(run(bin, "--where", "--schema"));
  const facts = {
    existingQueueMeetsDeadline: false, mayRunInRequest: false, mayRunInBrowser: false,
    sharedPrivateDisk: false, calculation: "standalone_typescript", jobSize: "small", data: "non_sensitive",
  };
  assert.equal(schema.additionalProperties, false);
  assert.deepEqual([...schema.required].sort(), Object.keys(facts).sort());
  assert.deepEqual(Object.keys(schema.properties).sort(), Object.keys(facts).sort());
  assert.deepEqual(schema.examples, [{ ...facts, existingQueueMeetsDeadline: true }, facts]);
  const [existing, hosted] = schema.examples.map(placementFacts);
  assert.equal(existing.path, "existing_queue");
  assert.equal(hosted.path, "compare_hosted");
  assert.match(hosted.nextCheck, /^If a save is uncertain.*do not resubmit.*original store and stop.*separate approval/);
  assert.equal(placementFacts({ ...facts, data: "unknown" }).path, "database_queue");
  const unmeasured = placementFacts({ ...facts, jobSize: "unknown" });
  assert.equal(unmeasured.path, "database_queue");
  assert.match(unmeasured.nextCheck, /--timing/);
  const sizing = JSON.parse(run(bin, "--size", "60000", "4", "--demo"));
  assert.equal(sizing.firstOnTimeSlots, 3);
  assert.deepEqual(sizing.comparisons.map(c => c.late), [5, 1, 0, 0]);
  const measured = execFileSync(bin, ["--size", "3000", "2"], {
    cwd: dir, env, timeout: 10000, input: "0,2000\n500,2000\n",
  });
  assert.equal(JSON.parse(measured).firstOnTimeSlots, 2);
  {
    // Synthetic offsets are arrival, start and finish. The earliest arrival is last in the log.
    const jobs = [[100, 2300, 5300], [200, 2600, 4100], [0, 50, 2050]].map(offsets => {
      const [arrivedAtMs, startedAtMs, finishedAtMs] = offsets.map(ms => 1_800_000_000_000 + ms);
      return { arrivedAtMs, startedAtMs, finishedAtMs };
    });
    const sizeLog = log => spawnSync(bin, ["--size", "3000", "3", "--timing-log"], {
      cwd: dir, env, timeout: 10000, encoding: "utf8", input: log.map(job => JSON.stringify(job) + "\n").join(""),
    });
    const sized = sizeLog(jobs);
    assert.equal(sized.status, 0, "Timing log sizing failed");
    // This prefix matches every epoch time in the log and any simulated one.
    assert(!(sized.stdout + sized.stderr).includes("180000000"), "Timing log output has an absolute time");
    const { observed, firstOnTimeSlots, comparisons } = JSON.parse(sized.stdout);
    assert.deepEqual(observed, { maxWaitMs: 2400, maxTotalMs: 5200, lastFinishMs: 5300 });
    assert.equal(firstOnTimeSlots, 3);
    assert.deepEqual(comparisons.map(c => c.late), [2, 1, 0]);
    const secret = "private-log-marker";
    const rejected = sizeLog([{ ...jobs[0], note: secret }, ...jobs.slice(1)]);
    assert(!(rejected.stdout + rejected.stderr).includes(secret), "Timing log error leaked a private value");
    assert.equal(rejected.status, 2);
    assert.match(rejected.stderr, /^row 1: expected only arrivedAtMs/);
    assert(rejected.stdout === "", "Rejected timing log wrote to stdout");
  }
  run(bin, "--init");
  for (const name of starter) {
    assert(readFileSync(join(dir, "first-export", name)).equals(
      readFileSync(new URL("examples/first-export/" + name, root))
    ), name);
  }
  run(process.execPath, "--test", "--test-concurrency=1", "first-export/worker.test.mjs");
  // The CSV worker looks for its queue in the caller's directory.
  const runIn = (cwd, ...args) => execFileSync(process.execPath, args, {
    cwd, env, timeout: 30000, stdio: "pipe",
  });
  const noCounts = (error) => error.status === 1 && error.stdout.length === 0;
  const summary = (cwd, worker) => JSON.parse(runIn(cwd, worker, "summary"));
  const csv = join(dir, "first-export");
  // Run the generated checker with the installed package hidden. Exit 97 on a TCP connection attempt.
  const noConnect = "data:text/javascript," + encodeURIComponent(
    'import net from "node:net"; net.Socket.prototype.connect = () => process.exit(97);');
  const checkStandalone = (month) => {
    const hidden = installedRoot + ".hidden";
    renameSync(installedRoot, hidden);
    try {
      return JSON.parse(runIn(csv, "--import", noConnect, "check-csv.mjs", "november", month));
    } finally {
      renameSync(hidden, installedRoot);
    }
  };
  assert.throws(() => summary(csv, "worker.mjs"), noCounts);
  assert.throws(() => checkStandalone("2026-11"), noCounts);
  assert(!readdirSync(csv).some(name => name.startsWith("first-export.sqlite")), "A read-only command created a CSV queue");
  // Simulate Nitro registration. Import from the installed archive in a fresh
  // Node process on each request, sharing just the generated worker's disk.
  const nuxtReceipt = expression => JSON.parse(run(process.execPath, "--input-type=module", "-e", `
    import assert from "node:assert/strict";
    import { pathToFileURL } from "node:url";
    import firstWorker from "@primitivesystemsdev/first-worker/nuxt";
    const config = {};
    firstWorker({}, { hook(name, fn) {
      assert.equal(name, "nitro:config");
      const disabled = { imports: false };
      fn(disabled);
      assert.equal(disabled.imports, false);
      fn(config);
    } });
    const entries = config.imports.imports;
    assert.deepEqual(entries.map(i => i.name), ["requestFirstExport", "readFirstExport"]);
    assert.equal(entries[0].from, entries[1].from);
    const { requestFirstExport, readFirstExport } = await import(pathToFileURL(entries[0].from));
    console.log(JSON.stringify(await ${expression}));
  `));
  const read = 'readFirstExport("november", "2026-11")';
  const requestExport = 'requestFirstExport("november", "2026-11")';
  // The installed command could still create a queue in an incomplete restore.
  const pickup = join(csv, "worker.mjs");
  const backup = pickup + ".backup";
  renameSync(pickup, backup);
  assert.deepEqual(nuxtReceipt(requestExport), { status: "unknown" });
  writeFileSync(pickup, "");
  assert.deepEqual(nuxtReceipt(requestExport), { status: "unknown" });
  rmSync(pickup);
  symlinkSync(backup, pickup);
  assert.deepEqual(nuxtReceipt(requestExport), { status: "unknown" });
  rmSync(pickup);
  assert(!readdirSync(csv).some(name => name.startsWith("first-export.sqlite")), "Nuxt created an unusable queue");
  renameSync(backup, pickup);
  assert.deepEqual(nuxtReceipt(read), { status: "unknown" });
  assert.deepEqual(nuxtReceipt('requestFirstExport("../bad", "2026-11")'), { status: "invalid" });
  assert.throws(() => summary(csv, "worker.mjs"), noCounts);
  assert.deepEqual(nuxtReceipt(requestExport), { status: "pending" });
  assert.deepEqual(nuxtReceipt(requestExport), { status: "pending" });
  assert.deepEqual(nuxtReceipt('readFirstExport("november", "2026-12")'), { status: "unknown" });
  assert.deepEqual(nuxtReceipt('requestFirstExport("november", "2026-12")'), { status: "unknown" });
  // Read the original receipt during repair, but refuse a second job.
  renameSync(pickup, backup);
  assert.deepEqual(nuxtReceipt(read), { status: "pending" });
  assert.deepEqual(nuxtReceipt('requestFirstExport("other", "2026-11")'), { status: "unknown" });
  renameSync(backup, pickup);
  runIn(csv, "worker.mjs", "request", "november", "2026-11");
  assert.deepEqual(summary(csv, "worker.mjs"), { pending: 1, completed: 0 });
  const save = () => runIn(csv, "save-csv.mjs", "november", "2026-11", "november.csv");
  const checkCsv = (month) => JSON.parse(runIn(csv, bin, "--check-csv", "november", month));
  assert.deepEqual(checkCsv("2026-11"), { status: "pending" });
  assert.throws(() => checkCsv("2026-12"), noCounts);
  const delivered = join(csv, "november.csv");
  // Assert on booleans and status only, so a failure never prints the CSV.
  const stream = (month) => spawnSync(process.execPath, ["save-csv.mjs", "--stdout", "november", month], {
    cwd: csv, env, timeout: 30000, maxBuffer: 4 * 1024 * 1024,
  });
  assert.throws(save, noCounts);
  assert(noCounts(stream("2026-11")), "--stdout did not refuse a pending export cleanly");
  assert(!readdirSync(csv).includes("november.csv"));
  assert.throws(() => runIn(csv, "worker.mjs", "work-checked", "november", "2026-12"), noCounts);
  assert.deepEqual(JSON.parse(runIn(csv, "worker.mjs", "status", "november")),
    { id: "november", month: "2026-11", status: "pending" });
  runIn(csv, "worker.mjs", "work-checked", "november", "2026-11");
  assert.deepEqual(checkCsv("2026-11"), { status: "succeeded" });
  assert.deepEqual(checkStandalone("2026-11"), { status: "succeeded" });
  assert.throws(() => checkStandalone("2026-12"), noCounts);
  assert.deepEqual(nuxtReceipt(read), { status: "succeeded", rows: 100000 });
  assert.deepEqual(nuxtReceipt(requestExport), { status: "succeeded", rows: 100000 });
  assert(noCounts(stream("2026-12")), "--stdout did not refuse the wrong month cleanly");
  const streamed = stream("2026-11");
  assert.equal(streamed.status, 0, "--stdout failed for a finished export");
  const download = JSON.parse(save());
  const expectedCsv = "0521686ea4ff8ff6890666933705c377ba11b5cbc4a9bc39f91a015d6b43b10e";
  assert.deepEqual(download, {
    id: "november", month: "2026-11", status: "saved", rows: 100000,
    bytes: 2377880, sha256: expectedCsv, file: "november.csv",
  });
  assert.throws(save, noCounts);
  assert.equal(hash("sha256", readFileSync(delivered)), expectedCsv);
  assert(streamed.stdout.equals(readFileSync(delivered)), "--stdout differs from the saved CSV");
  // After a lost reply, check the saved file without changing it or the queue.
  const kept = [delivered, join(csv, "first-export.sqlite")];
  const keptBytes = kept.map(path => readFileSync(path));
  const checked = JSON.parse(runIn(csv, "save-csv.mjs", "--check", "november", "2026-11", "november.csv"));
  assert.deepEqual(checked, { ...download, status: "verified" });
  kept.forEach((path, i) => assert(readFileSync(path).equals(keptBytes[i]), "Check changed " + path));
  assert.deepEqual(summary(csv, "worker.mjs"), { pending: 0, completed: 1 });
  // Each simulated Nitro request exits before the scheduled pickup from the app root.
  // The first request is newer by month, but was saved first.
  {
    const next = () => JSON.parse(run(process.execPath, "--run", "export:next"));
    assert.deepEqual(nuxtReceipt('requestFirstExport("winter", "2026-12")'), { status: "pending" });
    assert.deepEqual(nuxtReceipt('requestFirstExport("autumn", "2026-10")'), { status: "pending" });
    assert.equal(next().id, "winter");
    assert.deepEqual(nuxtReceipt('readFirstExport("winter", "2026-12")'), { status: "succeeded", rows: 100000 });
    assert.deepEqual(nuxtReceipt('readFirstExport("autumn", "2026-10")'), { status: "pending" });
    assert.equal(next().id, "autumn");
    assert.deepEqual(nuxtReceipt('readFirstExport("autumn", "2026-10")'), { status: "succeeded", rows: 100000 });
    assert.deepEqual(next(), { status: "idle" });
  }
  writeFileSync(join(dir, "report.mjs"), "export function sum({ a, b }) { return a + b; }");
  const savedPlan = run(bin, "--plan-function", "./report.mjs#sum");
  const setupPlan = JSON.parse(savedPlan);
  assert.equal(setupPlan.schemaVersion, 1);
  assert.equal(setupPlan.stop, true);
  assert.equal(setupPlan.setupAuthorized, false);
  assert.deepEqual(setupPlan.argv, ["--init", "--from", "./report.mjs#sum"]);
  assert.equal(setupPlan.entrySha256, hash("sha256", readFileSync(join(dir, "report.mjs"))));
  assert(!readdirSync(dir).includes("first-job"));
  run(bin, ...setupPlan.argv);
  const setupCheck = execFileSync(bin, ["--check-function-setup", "./report.mjs#sum"], {
    cwd: dir, env, input: savedPlan, timeout: 10000,
  });
  assert.deepEqual(JSON.parse(setupCheck), {
    schemaVersion: 1, stop: true, setupAuthorized: false, planMatches: true, checkedFiles: 12,
  });
  const addedBySetup = readdirSync(join(dir, "first-job")).map(name => "first-job/" + name);
  assert.deepEqual(setupPlan.files.map(file => file.path).sort(), addedBySetup.sort());
  for (const file of setupPlan.files) {
    const bytes = readFileSync(join(dir, file.path));
    assert.equal(file.bytes, bytes.length);
    assert.equal(file.sha256, hash("sha256", bytes));
  }
  const job = "first-job/worker.mjs";
  // Exercise the packaged period guide in its own directory, away from the app.
  {
    const installed = join(dir, "node_modules", pkg.name, period);
    const text = readFileSync(join(installed, "SKILL.md"), "utf8");
    assert.match(text, /^---\nname: primitive-period-report\n/);
    assert(Buffer.byteLength(text) <= 32768);
    const cwd = join(dir, "november-orders");
    mkdirSync(cwd, { mode: 0o700 });
    for (const file of ["orders.mts", "november.json"]) {
      writeFileSync(join(cwd, file), readFileSync(join(installed, file)));
    }
    const sample = readFileSync(join(cwd, "november.json"), "utf8");
    execFileSync(bin, ["--init", "--from", "./orders.mts#compareOrders"], { cwd, env, timeout: 10000 });
    const check = (action, input = sample) => JSON.parse(execFileSync(process.execPath, [job, action, "november"],
      { cwd, env, input, timeout: 10000 }));
    assert.equal(check("request").status, "pending");
    assert.equal(check("confirm", sample.replace("2026-12-01", "2026-12-02")).status, "conflict");
    assert.equal(check("confirm").status, "pending");
    assert.equal(check("work-checked").status, "succeeded");
    assert.equal(check("confirm").status, "succeeded");
    assert.deepEqual(check("result-checked"), { cents: 1250, previousCents: 1000, changeCents: 250 });
  }
  assert.deepEqual(JSON.parse(run(process.execPath, job, "check-module")), { status: "loaded" });
  assert(!readdirSync(join(dir, "first-job")).some(name => name.startsWith("requests.sqlite")),
    "Module check created a queue");
  const request = () => JSON.parse(execFileSync(process.execPath, [job, "request", "sum-1"], {
    cwd: dir, env, timeout: 10000, input: '{"a":2,"b":3}',
  }));
  assert.deepEqual(request(), { id: "sum-1", status: "pending" });
  assert.deepEqual(JSON.parse(run(process.execPath, job, "pending")), { ids: ["sum-1"], more: false });
  const done = { id: "sum-1", status: "succeeded", bytes: 1, sha256: hash("sha256", "5") };
  assert.deepEqual(JSON.parse(run(process.execPath, job, "work-next")), done);
  assert.deepEqual(JSON.parse(run(process.execPath, job, "status", "sum-1")), done);
  assert.equal(run(process.execPath, job, "result", "sum-1").toString(), "5\n");
  assert.deepEqual(request(), done);
  assert.deepEqual(JSON.parse(run(process.execPath, job, "work-next", "--id", "sum-1")), done);
  assert.deepEqual(JSON.parse(run(process.execPath, job, "pending")), { ids: [], more: false });
  assert.deepEqual(JSON.parse(run(process.execPath, job, "work-next")), { status: "idle" });
  assert(readFileSync(join(dir, "first-job/save-text.mjs")).equals(
    readFileSync(new URL("examples/function-save-text.mjs", root))
  ));
  for (const ext of ["mjs", "d.mts"]) {
    assert(readFileSync(join(dir, "first-job/client." + ext)).equals(
      readFileSync(new URL("examples/function-client." + ext, root))
    ));
  }
  for (const [name, source] of [["route.mjs", "function-route.mjs.template"], ["route.d.mts", "function-route.d.mts"]]) {
    assert(readFileSync(join(dir, "first-job", name)).equals(readFileSync(new URL("examples/" + source, root))));
  }
  const invoke = (expression) => JSON.parse(run(process.execPath, "--input-type=module", "-e",
    `import { requestJob, readJobStatus, readJobStatusChecked, readJobChecked, readJobResult } from "./first-job/client.mjs";
     console.log(JSON.stringify(await ${expression}));`));
  const prior = { ok: true, receipt: done };
  assert.deepEqual(invoke('readJobStatus("sum-1")'), prior);
  const confirm = (id, json) => invoke(
    `readJobStatusChecked(${JSON.stringify(id)}, Buffer.from(${JSON.stringify(json)}))`,
  );
  assert.deepEqual(confirm("sum-1", '{"a":2,"b":3}'), prior);
  assert.deepEqual(confirm("sum-1", '{"a":2, "b":3}'), { ok: false, outcome: "conflict" });
  assert.deepEqual(confirm("absent", '{"a":2,"b":3}'), { ok: false, outcome: "unknown" });
  assert.deepEqual(summary(dir, job), { pending: 0, completed: 1 });
  assert.deepEqual(invoke('readJobResult((await readJobStatus("sum-1")).receipt)'), { ok: true, value: 5 });
  assert(readFileSync(join(dir, "first-job/_serve.mjs")).equals(
    readFileSync(new URL("examples/own-function/serve.mjs", root))
  ));
  assert.deepEqual(invoke(`requestJob("sum-1", Buffer.from('{"a":2,"b":3}'))`), prior);
  const readCheckedSum = id => invoke(`readJobChecked(${JSON.stringify(id)}, Buffer.from('{"a":2,"b":3}'))`);
  assert.deepEqual(readCheckedSum("sum-1"), { ...prior, value: 5 });
  const pending = { id: "sum-2", status: "pending" };
  assert.deepEqual(invoke(`requestJob("sum-2", Buffer.from('{"a":1,"b":4}'))`), { ok: true, receipt: pending });
  assert.deepEqual(readCheckedSum("sum-2"), { ok: false, outcome: "conflict" });
  assert.deepEqual(invoke(`readJobChecked("sum-2", Buffer.from('{"a":1,"b":4}'))`), { ok: true, receipt: pending });
  assert.deepEqual(JSON.parse(run(process.execPath, job, "pending", "--after", "sum-1")), { ids: ["sum-2"], more: false });
  assert.deepEqual(summary(dir, job), { pending: 1, completed: 1 });
  const selected = [job, "work-next", "--id", "sum-2", "--timeout-ms", "5000"];
  assert.deepEqual(JSON.parse(run(process.execPath, ...selected)), { ...done, id: "sum-2" });
  assert.deepEqual(JSON.parse(run(process.execPath, ...selected)), { ...done, id: "sum-2" });
  // A source edit must leave old receipts readable without accepting new work.
  writeFileSync(join(dir, "report.mjs"), "export function sum({ a, b }) { return a + b + 1; }");
  assert.deepEqual(request(), done);
  const queue = (worker) => execFileSync(process.execPath, [worker, "request", "sum-3"], {
    cwd: dir, env, timeout: 10000, input: '{"a":2,"b":3}', stdio: "pipe",
  });
  assert.throws(() => queue(job), (error) =>
    error.status === 1 && error.stderr.toString().includes("No new request saved"));
  assert.deepEqual(JSON.parse(run(process.execPath, job, "pending")), { ids: [], more: false });
  run(bin, "--init", "--from", "./report.mjs#sum", "--name", "v2");
  const revised = "first-job-v2/worker.mjs";
  assert.deepEqual(JSON.parse(queue(revised)), { id: "sum-3", status: "pending" });
  assert.deepEqual(summary(dir, revised), { pending: 1, completed: 0 });
  assert.deepEqual(JSON.parse(run(process.execPath, revised, "work-next")), {
    ...done, id: "sum-3", sha256: hash("sha256", "6"),
  });
  assert.equal(run(process.execPath, revised, "result", "sum-3").toString(), "6\n");
  assert.equal(run(process.execPath, job, "result", "sum-1").toString(), "5\n");
  assert.deepEqual(summary(dir, revised), { pending: 0, completed: 1 });
  assert.deepEqual(summary(dir, job), { pending: 0, completed: 2 });
  run(bin, "--init", "--example");
  const app = join(dir, "invoice-worker");
  const assertNoQueue = (message) => assert(
    !readdirSync(app, { recursive: true }).some(name => name.includes("requests.sqlite")), message);
  for (const name of route) {
    const installed = name.replace(/\.template$/, "");
    assert(readFileSync(join(app, installed)).equals(
      readFileSync(new URL("examples/invoice-job/" + name, root))
    ), name);
  }
  assert.deepEqual(readFileSync(join(app, "openapi.json")), readFileSync(new URL(invoiceContract, root)));
  // A CommonJS server must be able to load the same route as an ESM server.
  execFileSync(process.execPath, ["--input-type=commonjs", "-e", `
    const assert = require("node:assert/strict");
    assert.equal(typeof require("./route.mjs").handleInvoiceRequest, "function");
    assert.equal(typeof require("./first-job/client.mjs").requestJobChecked, "function");
  `], { cwd: app, env, timeout: 10000 });
  assertNoQueue("Loading the handler saved a request");
  // Run the installed route test once. It must leave the generated queue alone.
  execFileSync(process.execPath, ["--test", "route.test.mjs"], { cwd: app, env, timeout: 90000 });
  assertNoQueue("The route test saved to the real queue");
  // Preview the packaged example without saving a request or advancing a pending one.
  const sample = readFileSync(join(app, "sample.json"));
  const example = (args, input) => execFileSync(process.execPath, args, {
    cwd: app, env, timeout: 10000, input, stdio: "pipe",
  });
  const report = '{"count":3,"total":250}';
  const preview = () => assert.equal(example([job, "preview"], sample).toString(), report + "\n");
  preview();
  const fromFile = (...args) => example([job, ...args, "--input-file", "sample.json"]);
  assert.equal(fromFile("preview").toString(), report + "\n");
  assertNoQueue("Preview saved a queue");
  assert.throws(() => summary(app, job), noCounts);
  assertNoQueue("Summary created a queue");
  assert.deepEqual(JSON.parse(example([job, "pending"])), { ids: [], more: false });
  assert.equal(example(["--input-type=module", "-e", `import { buildReport } from "./report.mts";
    import sample from "./sample.json" with { type: "json" };
    console.log(JSON.stringify(await buildReport(sample)));`]).toString(), report + "\n");
  assert.deepEqual(JSON.parse(fromFile("request", "demo-1")), { id: "demo-1", status: "pending" });
  // After a lost reply, check the original bytes. Checking should leave one pending job.
  const confirmed = (id, input) => JSON.parse(example([job, "confirm", id], input));
  const checkedResult = (id, input) => example([job, "result-checked", id], input);
  const checkedWork = input => JSON.parse(example([job, "work-checked", "demo-1"], input));
  const changed = Buffer.concat([sample, Buffer.from("\n")]);
  assert.deepEqual(confirmed("demo-1", sample), { id: "demo-1", status: "pending" });
  assert.throws(() => checkedResult("demo-1", sample), noCounts);
  assert.throws(() => checkedWork(changed), noCounts);
  assert.deepEqual(confirmed("demo-1", changed), { id: "demo-1", status: "conflict" });
  assert.throws(() => confirmed("absent", sample),
    error => noCounts(error) && error.stderr.toString().includes("No saved request has this ID."));
  preview();
  assert.deepEqual(JSON.parse(example([job, "pending"])), { ids: ["demo-1"], more: false });
  assert.deepEqual(summary(app, job), { pending: 1, completed: 0 });
  const built = { id: "demo-1", status: "succeeded", bytes: 23, sha256: hash("sha256", report) };
  assert.deepEqual(JSON.parse(fromFile("confirm", "demo-1")), { id: "demo-1", status: "pending" });
  assert.deepEqual(JSON.parse(fromFile("work-checked", "demo-1")), built);
  assert.deepEqual(checkedWork(sample), built);
  assert.equal(fromFile("result-checked", "demo-1").toString(), report + "\n");
  assert.deepEqual(JSON.parse(example([job, "work-next"])), { status: "idle" });
  assert.deepEqual(confirmed("demo-1", sample), built);
  assert.equal(checkedResult("demo-1", sample).toString(), report + "\n");
  assert.throws(() => checkedResult("demo-1", changed), noCounts);
  assert.throws(() => checkedResult("absent", sample), noCounts);
  assert.deepEqual(summary(app, job), { pending: 0, completed: 1 });
  assert.equal(example([job, "result", "demo-1"]).toString(), report + "\n");
  assert.deepEqual(JSON.parse(example(["--input-type=module", "-e", `import { readJobStatus } from "./first-job/client.mjs";
    console.log(JSON.stringify(await readJobStatus("demo-1")));`])), { ok: true, receipt: built });
  // Same ID, revised sum (a + b + 1), independent volume. Pickup cannot create a queue.
  run(bin, "--init", "--from", "./report.mjs#sum", "--name", "volume", "--separate-state");
  const separate = "first-job-volume/worker.mjs";
  assert.throws(() => runIn(dir, separate, "work-next"), noCounts);
  assert.deepEqual(JSON.parse(runIn(dir, separate, "prepare-state")), { status: "prepared" });
  assert.throws(() => runIn(dir, separate, "prepare-state"), noCounts);
  const volume = (args, input) => JSON.parse(execFileSync(process.execPath, [separate, ...args], {
    cwd: dir, env, timeout: 10000, input, stdio: "pipe",
  }));
  const timed = input => volume(["work-checked", "sum-1", "--timeout-ms", "5000"], input);
  const volumeInput = '{"a":4,"b":5}';
  volume(["request", "earlier"], '{"a":1,"b":1}');
  volume(["request", "sum-1"], volumeInput);
  // The original worker's sum-1 bytes must not pick up this volume's sum-1.
  assert.throws(() => timed('{"a":2,"b":3}'), noCounts);
  assert.deepEqual(summary(dir, separate), { pending: 2, completed: 0 });
  const volumeReceipt = { ...done, bytes: 2, sha256: hash("sha256", "10") };
  assert.deepEqual(timed(volumeInput), volumeReceipt);
  assert.deepEqual(timed(volumeInput), volumeReceipt);
  assert.throws(() => timed('{"a":2,"b":3}'), noCounts);
  assert.deepEqual(volume(["pending"]), { ids: ["earlier"], more: false });
  runIn(dir, separate, "work-next");
  assert.equal(runIn(dir, separate, "result", "earlier").toString(), "3\n");
  assert.equal(runIn(dir, separate, "result", "sum-1").toString(), "10\n");
  assert.equal(runIn(dir, job, "result", "sum-1").toString(), "5\n");
  // Stage and compare a saved .ts job through the installed bin without touching its queue.
  const staging = join(dir, "staging");
  mkdirSync(staging, { mode: 0o700 });
  writeFileSync(join(staging, "total.ts"),
    "export function total({ a, b }: { a: number; b: number }): number { return a + b; }");
  const local = (cmd, args, input) => execFileSync(cmd, args, {
    cwd: staging, env, timeout: 30000, input, stdio: "pipe",
  });
  const refused = (args, input, message) => assert.throws(() => local(bin, args, input), (error) =>
    noCounts(error) && error.stderr.toString().includes(message));
  assert.match(local(bin, ["--check-entry", "./total.ts#total"]).toString(), /Static ESM link passed/);
  assert.deepEqual(readdirSync(staging), ["total.ts"]);
  local(bin, ["--init", "--from", "./total.ts#total"]);
  const workerGuide = readFileSync(join(staging, "first-job/README.md"), "utf8");
  for (const anchor of ["check-a-task-without-printing-the-report", "read-the-result-in-the-app"]) {
    assert(workerGuide.includes("(https://github.com/primitivesystemsdev/examples/blob/5271473f691507f1d05b9ce0a156b50e9afcb824/examples/own-function/CONTINUOUS.md#" + anchor + ")"));
  }
  assert.doesNotMatch(workerGuide, /\]\(own-function\//);
  assert.match(local(bin, ["--check-entry"]).toString(), /Static ESM link passed/);
  const original = '{"a":2,"b":3}';
  assert.deepEqual(JSON.parse(local(process.execPath, [job, "request", "total-1"], original)), {
    id: "total-1", status: "pending",
  });
  assert.deepEqual(JSON.parse(local(process.execPath, [job, "work-next", "--id", "total-1"])), {
    ...done, id: "total-1",
  });
  const saved = readdirSync(staging, { recursive: true }).filter(name => name.endsWith("requests.sqlite"));
  assert.equal(saved.length, 1);
  const queued = readFileSync(join(staging, saved[0]));
  const attempt = ["--try-function", "./total.ts#total"];
  assert.deepEqual(JSON.parse(local(bin, attempt, original)), {
    mode: "review", entrySha256: hash("sha256", readFileSync(join(staging, "total.ts"))),
    inputBytes: Buffer.byteLength(original), timeoutMs: 30000,
  });
  const expectedTrial = {
    mode: "temporary", id: "try-1", before: "pending", after: "succeeded", result: 5,
    queue: { pending: 0, completed: 1 },
  };
  assert.deepEqual(JSON.parse(local(bin, [...attempt, "--run-trusted", "--timeout-ms", "120000"], original)), expectedTrial);
  const timedTrialArgs = [...attempt, "--run-trusted", "--timing", "--timeout-ms", "120000"];
  const timedTrialOutput = local(bin, timedTrialArgs, original);
  const { calculationMs, ...observed } = JSON.parse(timedTrialOutput);
  assert(Number.isFinite(calculationMs) && calculationMs >= 0);
  assert.deepEqual(observed, expectedTrial);
  const expectedTrialFile = join(staging, "answer.json");
  writeFileSync(expectedTrialFile, "5", { flag: "wx" });
  const matchedTiming = local(bin, [...timedTrialArgs, "--expect-file", "answer.json"], original);
  rmSync(expectedTrialFile);
  const matchProof = JSON.parse(matchedTiming);
  assert.equal(matchProof.resultMatches, true);
  assert.equal(matchProof.resultBytes, 1);
  assert(!Object.hasOwn(matchProof, "result"));
  assert.equal(JSON.parse(local(bin, ["--size", "5000", "2", "--trial-arrivals", "0,0"],
    Buffer.concat([timedTrialOutput, matchedTiming]))).count, 2);
  const replay = JSON.parse(local(bin, [
    "--size", String(Math.max(1, Math.ceil(calculationMs))), "2", "--trial-arrivals", "0,0",
  ], Buffer.concat([timedTrialOutput, timedTrialOutput])));
  assert.equal(replay.firstOnTimeSlots, 2);
  assert.equal(replay.comparisons[0].late, 1);
  assert(!Object.hasOwn(replay, "result"));
  assert.deepEqual(readdirSync(staging).sort(), ["first-job", "total.ts"]);
  assert.deepEqual(readFileSync(join(staging, saved[0])), queued);
  const answer = local(process.execPath, [job, "result-checked", "total-1"], original);
  assert.deepEqual(JSON.parse(local(bin, ["--check-inline-answer"], answer)), { mode: "inline-only", inlineBytes: 1 });
  const proposed = JSON.parse(local(bin, ["--plan-stage", "total-1", "measure"], original));
  assert.deepEqual(readdirSync(staging).sort(), ["first-job", "total.ts"]);
  assert.deepEqual(readFileSync(join(staging, saved[0])), queued);
  const stage = ["--stage-job", "total-1", "measure", "review"];
  refused(stage, '{"a":2, "b":3}', "Conflict. Recover the original input bytes and job definition.");
  // Staging needs an unused path, so this also proves the refusal left nothing behind.
  assert.equal(local(bin, stage, original).toString(),
    "Staged jobs/measure.ts locally from first-job/. Inspect all three job files before running them.\n");
  assert.deepEqual(proposed, {
    schemaVersion: 1, stop: true, stagingAuthorized: false, submissionAuthorized: false,
    inlineBytes: 1, timeoutSeconds: 30,
    files: ["package.json", "jobs/calculation.ts", "jobs/measure.ts", "jobs/measure.json", "comparison.json"].map(path => {
      const bytes = readFileSync(join(staging, "review", path));
      return { path, bytes: bytes.length, sha256: hash("sha256", bytes) };
    }),
  });
  assert.deepEqual(JSON.parse(local(bin, ["--compare-job", "review"], original)), {
    mode: "local", matchesSavedResult: true, job: "measure",
  });
  writeFileSync(join(staging, "original.json"), original, { flag: "wx" });
  const check = ["--check-answer", "review", "original.json"];
  const checkedAnswer = JSON.parse(local(bin, check, answer));
  assert.equal(checkedAnswer.mode, "local");
  assert.equal(checkedAnswer.inlineBytes, 1);
  assert(!Object.hasOwn(checkedAnswer, "rehearsal"));
  const rehearsal = JSON.parse(local(bin, [...check, "--rehearse"], answer));
  assert.deepEqual(rehearsal.rehearsal, {
    simulationOnly: true,
    receiptSaved: { simulatedRuns: 1, reopened: "unverified" },
    replyLost: { simulatedRuns: 1, reopened: "unknown" },
  });
  assert(readFileSync(join(staging, saved[0])).equals(queued), "Checking the saved answer changed the queue");
  refused(["--compare-job", "missing/../review"], original, "Missing or ambiguous review directory");
  // Only dispatch is checked here. Real CLI previews need a separate build.
  refused(["--check-preview", "review", "validate.json", "preview.json"], undefined,
    "VALIDATE_JSON is missing or unreadable.");
  const help = local(bin, ["--help"]).toString();
  assert.match(local(bin, ["--help", "start"]).toString(), /--where --demo query/);
  assert.match(local(bin, ["--help", "recover"]).toString(), /confirm ID < sample\.json/);
  const appHelp = local(bin, ["--help", "app"]).toString();
  assert.match(appHelp, /--max-jobs 1 --idle-timeout-ms 60000/);
  assert.match(appHelp, /requestJobChecked\("app-2"/);
  assert.match(appHelp, /readJobChecked\("app-2"/);
  assert.match(local(bin, ["--help", "hosted"]).toString(), /--check-stage-input/);
  assert.match(help, /--check-function-setup /);
  assert.match(help, /--trial-settings SCRATCH RECORDS INPUT_FILE/);
  assert.match(help, /^ +--init --postgres --nextjs --fit-app$/m);
  refused(["--trial-settings", ".", "review", "sample.json", "--max-credit-micro-usd", "9000"], undefined,
    "VALIDATE_JSON must be a regular file");
  const longer = ["--timeout-seconds", "120"];
  local(bin, ["--stage-job", "total-1", "weekly-sales", "slow", ...longer], original);
  const previewGuide = readFileSync(join(installedRoot, "GUIDE.md"), "utf8");
  for (const flag of ["--schema", "--demo python"]) {
    assert(previewGuide.includes(`\nnpx --workspaces=false --ignore-scripts --yes ${pkg.name}@${pkg.version} --where ${flag}\n`));
  }
  for (const action of ["validate", "deploy --dry-run"]) {
    assert.equal(previewGuide.split(`"$cli" ${action} "$entry" --json`).length - 1, 2,
      "Both preview examples must use the staged entry");
  }
  const slowJob = JSON.parse(readFileSync(join(staging, "slow/comparison.json"), "utf8")).name;
  assert.equal(slowJob, "weekly-sales");
  assert(readFileSync(join(staging, "slow/jobs", slowJob + ".ts")).length > 0);
  refused(["--compare-job", "slow"], original, "same --timeout-seconds");
  assert.deepEqual(JSON.parse(local(bin, ["--compare-job", "slow", ...longer], original)), {
    mode: "local", matchesSavedResult: true, job: slowJob,
  });
  refused(["--check-preview", "slow", "validate.json", "preview.json", ...longer, "--max-credit-micro-usd", "18000"],
    undefined, "VALIDATE_JSON is missing or unreadable.");
  assert(readFileSync(join(staging, saved[0])).equals(queued), "Staging changed the queue");
  assert.deepEqual(summary(staging, job), { pending: 0, completed: 1 });
  // Pick up the same ID in a named queue without staging the earlier calculation.
  const otherCode = "export const multiply = ({ a, b }: {a: number, b: number}) => a * b;";
  writeFileSync(join(staging, "multiply.ts"), otherCode);
  local(bin, ["--init", "--from", "./multiply.ts#multiply", "--name", "v2"]);
  const otherWorker = "first-job-v2/worker.mjs";
  local(process.execPath, [otherWorker, "request", "total-1"], original);
  local(process.execPath, [otherWorker, "work-checked", "total-1"], original);
  const namedStage = ["--stage-job", "total-1", "measure", "v2-review", "--name"];
  refused([...namedStage, "missing"], original, "first-job-missing");
  assert.match(local(bin, [...namedStage, "v2"], original).toString(), /locally from first-job-v2\//);
  assert.equal(readFileSync(join(staging, "v2-review/jobs/calculation.ts"), "utf8"), otherCode);
  assert.equal(JSON.parse(local(bin, ["--compare-job", "v2-review"], original)).matchesSavedResult, true);
  assert(readFileSync(join(staging, saved[0])).equals(queued), "Named staging changed the original queue");
  // CommonJS apps can stage an ESM TypeScript file without renaming it or changing package type.
  const common = join(dir, "common");
  mkdirSync(common, { mode: 0o700 });
  const metadata = '{"private":true,"type":"commonjs"}';
  writeFileSync(join(common, "package.json"), metadata);
  const source = readFileSync(join(staging, "total.ts"));
  writeFileSync(join(common, "total.mts"), source);
  const inCommon = (args, input) => execFileSync(bin, args, {
    cwd: common, env, timeout: 30000, input, stdio: "pipe",
  });
  const grouped = "./app/(dashboard)/reports/[id]";
  mkdirSync(join(common, grouped), { recursive: true });
  writeFileSync(join(common, grouped, "total.mts"), source);
  assert.match(inCommon(["--check-entry", grouped + "/total.mts#total"]).toString(), /Static ESM link passed/);
  inCommon(["--init", "--from", "./total.mts#total"]);
  assert.match(inCommon(["--check-entry"]).toString(), /Static ESM link passed/);
  execFileSync(process.execPath, [job, "request", "total-1"], { cwd: common, env, input: original, timeout: 10000 });
  runIn(common, job, "work-next", "--id", "total-1");
  inCommon(stage, original);
  assert.deepEqual(readFileSync(join(common, "review/jobs/calculation.ts")), source);
  assert.equal(JSON.parse(inCommon(["--compare-job", "review"], original)).matchesSavedResult, true);
  assert.equal(readFileSync(join(common, "package.json"), "utf8"), metadata);
  assert.deepEqual(summary(common, job), { pending: 0, completed: 1 });
  // The completed invoice stages from its raw top-level array. Only the hosted input is wrapped.
  assert.deepEqual(JSON.parse(sample), [50, 75, 125]);
  const invoiceCode = readFileSync(join(app, "report.mts"));
  const invoiceQueuePath = join(app, "first-job", "requests.sqlite");
  const invoiceQueue = readFileSync(invoiceQueuePath);
  example([bin, "--stage-job", "demo-1", "measure", "review"], sample);
  const compareInvoice = input => example([bin, "--compare-job", "review"], input);
  assert.deepEqual(JSON.parse(compareInvoice(sample)), {
    mode: "local", matchesSavedResult: true, job: "measure",
  });
  // The same array with one extra newline is not the saved input.
  assert.throws(() => compareInvoice(changed), noCounts);
  const { inputEnvelope, inputSha256, sourceSha256, resultSha256 } =
    JSON.parse(readFileSync(join(app, "review/comparison.json")));
  assert.deepEqual({ inputEnvelope, inputSha256, sourceSha256, resultSha256 }, {
    inputEnvelope: "items", inputSha256: hash("sha256", sample),
    sourceSha256: hash("sha256", invoiceCode), resultSha256: built.sha256,
  });
  assert.deepEqual(JSON.parse(readFileSync(join(app, "review/jobs/measure.json"))), {
    name: "measure", timeoutSeconds: 30, maxAttempts: 1,
    inputSchema: {
      type: "object",
      properties: {
        items: {
          type: "array", items: { type: "number", minimum: -1_000_000_000, maximum: 1_000_000_000 },
          minItems: 1, maxItems: 1000,
        },
      },
      required: ["items"], additionalProperties: false,
    },
  });
  // The generated handler takes the wrapped input, refuses the raw array and returns the same report.
  assert.equal(example(["--input-type=module", "-e", `import assert from "node:assert/strict";
    import job from "./review/jobs/measure.ts";
    import items from "./sample.json" with { type: "json" };
    assert.throws(() => job.input.parse(items));
    console.log(JSON.stringify(await job.run(job.input.parse({ items }))));`]).toString(), report + "\n");
  assert(readFileSync(join(app, "review/jobs/calculation.ts")).equals(invoiceCode), "Staging changed the calculation");
  assert(readFileSync(join(app, "report.mts")).equals(invoiceCode), "Staging changed the original code");
  assert(readFileSync(join(app, "sample.json")).equals(sample), "Staging changed the sample");
  assert(readFileSync(invoiceQueuePath).equals(invoiceQueue), "Staging changed the invoice queue");
  assert.deepEqual(confirmed("demo-1", sample), built);
  assert.equal(checkedResult("demo-1", sample).toString(), report + "\n");
  assert.deepEqual(summary(app, job), { pending: 0, completed: 1 });
  // The standalone comparison guide uses the saved request after a missed reply.
  const comparison = readFileSync(join(dir, "node_modules", pkg.name, comparisonGuide), "utf8");
  assert.match(comparison, /^---\nname: primitive-compare-forecast\n/);
  assert(comparison.includes("First Worker " + pkg.version));
  assert(Buffer.byteLength(comparison) <= 32768);
  const initForecast = (name, ...flags) => {
    const parent = join(dir, name);
    mkdirSync(parent, { mode: 0o700 });
    const printed = runIn(parent, bin, "--init", "--forecast", ...flags).toString();
    const project = join(parent, "forecast-worker");
    return { parent, project, printed, generated: readFileSync(join(project, "first-job/README.md"), "utf8") };
  };
  const { parent: forecastParent, project, printed, generated } = initForecast("stock forecast");
  const forecastInput = readFileSync(join(project, "sample.json"));
  const forecastRun = (cmd, ...args) => execFileSync(cmd, args, {
    cwd: project, env, input: forecastInput, timeout: 30000, stdio: "pipe",
  });
  assert.deepEqual(JSON.parse(forecastRun(process.execPath, job, "request", "demo-1")), {
    id: "demo-1", status: "pending",
  });
  const savedForecast = action => JSON.parse(forecastRun(process.execPath, job, action, "demo-1"));
  assert.equal(savedForecast("confirm").status, "pending");
  forecastRun(process.execPath, job, "work-checked", "demo-1", "--timeout-ms", "60000");
  assert.equal(savedForecast("confirm").status, "succeeded");
  assert.deepEqual(savedForecast("result-checked"), {
    trials: 10000, stockouts: 623, totalShortfall: 9774,
  });
  // Run the printed blocks from the parent and the README blocks inside the project.
  const stagingBlocks = text => text.split("Stage the finished forecast\n")[1].split("\n## ")[0]
    .split("\n\n").filter(block => block.startsWith("    "));
  const stagingSteps = (text, cwd) => {
    const blocks = stagingBlocks(text);
    assert.deepEqual(blocks.map(block => block.match(/primitive-first-worker (--\S+)/)?.[1]),
      ["--stage-job", "--check-stage", "--compare-job"]);
    return blocks.map(block => () => spawnSync("sh", ["-c", block.replace("primitive-first-worker", '"$1"'), "forecast", bin],
      { cwd, env, timeout: 30000, encoding: "utf8" }));
  };
  const [stageCopy, ...fromParent] = stagingSteps(printed, forecastParent);
  const [stageAgain, ...inside] = stagingSteps(generated, project);
  const reviewFile = name => join(project, "review", name);
  const copied = () => ["package.json", "comparison.json", "jobs/calculation.ts", "jobs/measure.json", "jobs/measure.ts"]
    .map(name => readFileSync(reviewFile(name), "utf8"));
  const staged = stageCopy();
  assert.equal(staged.status, 0, staged.stderr);
  const original5 = copied();
  assert.equal(stageAgain().status, 1);
  for (const [checkCopy, compareCopy] of [fromParent, inside]) {
    const match = checkCopy();
    assert.equal(match.status, 0, match.stderr);
    assert.match(match.stdout, /^Match\. All 5 files/);
    assert(match.stdout.endsWith(original5.slice(2).join("")), "The check did not show the three job files");
    const comparison = compareCopy();
    assert.equal(comparison.status, 0, comparison.stderr);
    assert.deepEqual(JSON.parse(comparison.stdout), {
      mode: "local", matchesSavedResult: true, job: "measure",
    });
  }
  assert.deepEqual(copied(), original5);
  // Returning users skip setup. Separate state adds a mount note but uses the same commands.
  assert.match(printed, /staging may have started, skip to[\s\S]*worker\.mjs request demo-1/);
  assert.match(generated, /staging may have started, skip to[\s\S]*\n## Check the module/);
  const mounted = initForecast("mounted forecast", "--separate-state");
  for (const [text, ordinary, at] of [[mounted.printed, printed, "forecast-worker/"], [mounted.generated, generated, ""]]) {
    assert.deepEqual(stagingBlocks(text), stagingBlocks(ordinary));
    assert.match(text, /staging may have started, skip to[\s\S]*prepare-state/);
    assert(text.includes(`Keep the original \`${at}first-job/state/\` mounted.`));
  }
  assert.deepEqual(summary(project, job), { pending: 0, completed: 1 });
  const demo = mode => forecastRun(process.execPath, "route-demo.mjs", mode).toString().trim();
  assert.equal(demo("save"), '202 {"status":"pending"}');
  // A terminal comparison can coexist with an unfinished HTTP request.
  assert.deepEqual(JSON.parse(forecastRun(bin, "--where", "--demo", "forecast")), forecastDemo);
  assert.equal(savedForecast("confirm").status, "succeeded");
  assert.match(forecastRun(bin, "--check-stage", "demo-1", "measure", "review").toString(), /^Match\. All 5 files/);
  assert.equal(demo("read"), '202 {"status":"pending"}');
  forecastRun(process.execPath, job, "work-checked", "route-demo-1");
  assert.equal(demo("read"),
    '200 {"status":"succeeded","result":{"trials":10000,"stockouts":623,"totalShortfall":9774}}');
  assert.deepEqual(summary(project, job), { pending: 0, completed: 2 });
  // A mismatch must stop before showing the files and leave the copy alone.
  writeFileSync(reviewFile("jobs/measure.ts"), original5[4] + "// edited\n");
  const editedCopy = copied();
  for (const [checkCopy] of [fromParent, inside]) {
    const { status, stdout } = checkCopy();
    assert.deepEqual({ status, stdout }, { status: 1, stdout: "" });
  }
  assert.deepEqual(copied(), editedCopy);
  // Inspect a missing trial, then a synthetic accepted one, without a key or any change to the records.
  const records = join(realpathSync(dir), "trial-records");
  mkdirSync(records, { mode: 0o700 });
  const inspectTrial = (...args) => spawnSync(bin, ["--inspect-trial", records, ...args], {
    cwd: dir, env, timeout: 10000, encoding: "utf8",
  });
  const missing = inspectTrial();
  assert.equal(missing.status, 1);
  assert.equal(missing.stdout, "");
  assert.deepEqual(readdirSync(records), [], "Inspection created a trial record");
  const ledger = join(records, "trial.sqlite");
  const runId = "run_" + "a".repeat(32);
  const marker = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const plan = {
    owner: "uid-" + process.getuid(), id: "demo-1",
    scope: {
      baseUrl: "https://primitivesystems.dev", environment: "development", backend: "aws",
      workspaceId: "ws_" + "b".repeat(32), projectId: "prj_" + "c".repeat(32),
      versionId: "ver_" + "d".repeat(32), digest: hash("sha256", "bundle"), name: "measure",
      timeoutSeconds: 30, maxAttempts: 1, reservedSeconds: 90, maxCreditMicroUsd: 9000,
    },
    key: marker, inputSha256, resultSha256, inputEnvelope,
  };
  const reviewSha256 = hash("sha256", JSON.stringify(plan));
  const createdAt = "2026-12-01T12:00:00Z";
  const binding = hash("sha256", JSON.stringify([reviewSha256, runId, createdAt]));
  writeFileSync(ledger, "", { flag: "wx", mode: 0o600 });
  const db = new DatabaseSync(ledger);
  try {
    db.exec("CREATE TABLE trial (slot INTEGER PRIMARY KEY CHECK(slot=1), body TEXT NOT NULL) STRICT");
    db.prepare("INSERT INTO trial VALUES (1, ?)").run(JSON.stringify({
      status: "accepted", plan, reviewSha256, runId, createdAt, binding,
    }));
  } finally {
    db.close();
  }
  const ledgerBytes = readFileSync(ledger);
  const inspected = inspectTrial();
  assert(!(inspected.stdout + inspected.stderr).includes(marker), "Inspection leaked a private value");
  assert.equal(inspected.status, 0, inspected.stderr);
  assert.deepEqual(JSON.parse(inspected.stdout), { mode: "local", recordedStatus: "accepted", runId, hostedResult: "unverified" });
  const approved = inspectTrial("--expect-review", reviewSha256);
  assert.equal(approved.status, 0, approved.stderr);
  assert.equal(approved.stdout, inspected.stdout);
  const mismatch = inspectTrial("--expect-review", hash("sha256", "other review"));
  assert.equal(mismatch.status, 1);
  assert.equal(mismatch.stdout, "");
  assert.match(mismatch.stderr, /saved review does not match/i);
  assert(!mismatch.stderr.includes(runId), "Mismatched review exposed a run ID");
  assert.deepEqual(readdirSync(records), ["trial.sqlite"]);
  assert(readFileSync(ledger).equals(ledgerBytes), "Inspection changed the trial");
  // Scaffold the Postgres worker without installing its driver or connecting to a database.
  const postgresFiles = new Map([
    ["package.json", Buffer.from(JSON.stringify(postgresPackage, null, 2) + "\n")],
    ["LICENSE", readFileSync(new URL("LICENSE", root))],
    ["check-job-input.mjs", readFileSync(new URL("examples/check-job-input.mjs", root))],
    ...postgres.map(name => ["server/" + name, readFileSync(new URL("examples/postgres-worker/" + name, root))]),
    ...service.map(name => ["server/" + name, readFileSync(new URL("examples/postgres-service/" + name, root))]),
  ]);
  assert.equal(postgresFiles.size, 18);
  for (const [framework, templates] of [
    ["", []],
    ["tanstack", [["route.ts", tanstackRoute], ["client.ts", nextSource("client.ts")]]],
    ["nextjs", nextjs.map(name => [name, nextSource(name)])],
  ]) {
    const project = join(dir, framework || "postgres-project");
    mkdirSync(project, { mode: 0o700 });
    const args = ["--init", "--postgres"];
    if (framework) args.push("--" + framework);
    const init = () => runIn(project, bin, ...args);
    const output = init().toString();
    assert.match(output, /route\.test\.mjs[\s\S]*dedicated pool[\s\S]*server\/SERVICE\.md[\s\S]*server\/service\.mjs --once/);
    const path = name => join(project, "postgres-worker", name);
    assert.deepEqual(JSON.parse(readFileSync(path("package.json"))), postgresPackage);
    const expected = new Map(postgresFiles);
    const folders = ["postgres-worker", "postgres-worker/server"];
    if (framework) folders.push("postgres-worker/" + framework);
    for (const [name, source] of templates) {
      const file = framework + "/" + name + ".template";
      expected.set(file, readFileSync(new URL(source, root)));
      assert(output.includes("postgres-worker/" + file), file);
    }
    const check = () => {
      // List the whole project so stray files and installed packages also fail.
      assert.deepEqual(readdirSync(project, { recursive: true }).sort(), [
        ...folders, ...[...expected.keys()].map(name => "postgres-worker/" + name),
      ].sort());
      for (const [name, data] of expected) assert(readFileSync(path(name)).equals(data), name);
    };
    check();
    // A second run must refuse and keep a local edit.
    const edited = framework ? framework + "/route.ts.template" : "server/report.mts";
    expected.set(edited, Buffer.from("// Local edit\n"));
    writeFileSync(path(edited), expected.get(edited));
    assert.throws(init, error => error.status === 1);
    check();
  }
  // Follow the query demo using only the installed package, before installing pg.
  {
    const project = join(dir, "sample bills");
    mkdirSync(project, { mode: 0o700 });
    const printed = runIn(project, bin, ...querySetup.split(" ")).toString();
    assert.match(printed, /Prepare a disposable database.*postgres-worker\/README[.]md/);
    assert.deepEqual(readdirSync(project), ["postgres-worker"]);
    const worker = join(project, "postgres-worker");
    const query = readFileSync(join(worker, "server/query.mts"));
    assert.deepEqual(query, readFileSync(join(installedRoot, "examples/postgres-report/compose/bills.mts")));
    assert(readFileSync(join(worker, "README.md"), "utf8").includes("\n```ts\n" + query + "```\n"));
    const job = JSON.parse(readFileSync(join(worker, "server/job.json")));
    assert.equal(job.exportName, "buildReport");
    assert.equal(job.sha256, hash("sha256", query));
    assert.deepEqual(JSON.parse(runIn(project, join(worker, "server/report.mjs"))), { status: "loaded", schema: job.schema });
  }
  // The copy is a new queue, independent of the built-in orders query.
  {
    const project = join(dir, "live query");
    mkdirSync(project, { mode: 0o700 });
    const source = "export async function due(_db: unknown) {return {count: 1}}\n";
    writeFileSync(join(project, "bills.mts"), source);
    runIn(project, bin, "--init", "--postgres", "--report", "./bills.mts#due");
    const file = name => join(project, "postgres-worker", "server", name);
    const saved = JSON.parse(readFileSync(file("job.json")));
    assert.equal(saved.exportName, "due");
    assert.equal(saved.sha256, hash("sha256", source));
    assert.match(saved.schema, /^primitive_app_[0-9a-f]{32}$/);
    assert(readFileSync(file("schema.sql"), "utf8").includes("CREATE SCHEMA " + saved.schema + ";"));
    assert(readFileSync(file("queue.mjs"), "utf8").includes(saved.schema + ".jobs"));
    assert.equal(readFileSync(file("query.mts"), "utf8"), source);
    assert.deepEqual(JSON.parse(runIn(project, file("report.mjs"))), { status: "loaded", schema: saved.schema });
    writeFileSync(file("query.mts"), source + "// edited\n");
    assert.throws(() => runIn(project, file("report.mjs")), error => error.status === 1);
  }
  console.log(pkg.name, pkg.version, digest, "offline checks passed");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
