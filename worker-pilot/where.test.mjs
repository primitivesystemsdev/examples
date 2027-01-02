import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { PassThrough, Readable } from "node:stream";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { inspect } from "node:util";

import { lambdaForecast, pythonFunction } from "../examples/worker-planner/placement-example.mjs";
import { choose, placementInputSchema } from "../examples/worker-planner/placement.mjs";
import { runPlacement } from "./where.mjs";

const MAX_BYTES = 4 * 1024;
const FACTS = {
  existingQueueMeetsDeadline: false,
  mayRunInRequest: false,
  mayRunInBrowser: false,
  sharedPrivateDisk: true,
  calculation: "standalone_typescript",
  jobSize: "small",
  data: "non_sensitive",
};
const JSON_FACTS = JSON.stringify(FACTS);

const USAGE = "Pipe one JSON object with no other options, or use --schema, --demo, --demo query, --demo forecast, --demo csv, --demo lambda or --demo python.";
const READ = "Could not read JSON bytes from stdin. Check the source and try again.";
const TOO_LARGE = "Input exceeds 4 KiB. Provide only the placement facts.";
const SYNTAX = "Use one JSON value without a byte order mark or trailing commas.";
const DUPLICATE = "Give each field a unique name in this object.";
const INVALID_FACTS = /^Invalid input\. Provide exactly these fields: /;

const pipe = (...chunks) => Readable.from(chunks.map((chunk) => Buffer.from(chunk)));
const untouchable = new Proxy({}, {
  get() {
    throw new Error("stdin was accessed");
  },
});

async function refuses(input, message, args = []) {
  await assert.rejects(runPlacement(args, input), (error) => {
    if (typeof message === "string") assert.equal(error.message, message);
    else assert.match(error.message, message);
    assert.equal(Object.hasOwn(error, "cause"), false);
    assert.doesNotMatch(inspect(error), /private-value/);
    return true;
  });
}

test("schema is fresh and never opens stdin", async (t) => {
  t.mock.getter(process, "stdin", () => { throw new Error("stdin was accessed"); });
  const expected = structuredClone(placementInputSchema());
  const schema = await runPlacement(["--schema"]);
  assert.deepEqual(schema, expected);
  schema.required.pop();
  schema.examples[0].data = "private-value";
  assert.deepEqual(await runPlacement(["--schema"], untouchable), expected);
});

const cli = fileURLToPath(new URL("../examples/first-worker.mjs", import.meta.url));

test("the CLI ignores stdin for --where --schema and accepts each example as facts", () => {
  const run = (args, input) => spawnSync(process.execPath, [cli, ...args], {
    encoding: "utf8", input, timeout: 30_000,
  });
  const bytes = Buffer.concat([Buffer.from([0xff]), Buffer.from("private-value")]);
  const schema = run(["--where", "--schema"], bytes);
  assert.equal(schema.status, 0);
  assert.equal(schema.stderr, "");
  assert.equal(schema.stdout, JSON.stringify(placementInputSchema()) + "\n");

  const { examples } = JSON.parse(schema.stdout);
  assert.equal(examples.length, 2);
  const paths = examples.map((facts) => {
    const reply = run(["--where"], Buffer.from(JSON.stringify(facts)));
    assert.equal(reply.status, 0);
    assert.equal(reply.stderr, "");
    const decision = JSON.parse(reply.stdout);
    assert.deepEqual(decision, choose(facts));
    return decision.path;
  });
  assert.deepEqual(paths, ["existing_queue", "compare_hosted"]);

  for (const args of [
    ["--schema"], ["--schema", "--where"], ["--where", "--schema", "--schema"],
    ["--where", "--schema", "--json"], ["--size", "1000", "2", "--schema"],
    ["--where", "--schema", "--demo"], ["--where", "--demo", "--schema"],
    ["--where", "--schema", "--separate-state"], ["--where", "--schema", "private-value"],
  ]) {
    const bad = run(args, bytes);
    assert.equal(bad.status, 2);
    assert.equal(bad.stdout, "");
    assert.equal(bad.stderr, "Use --where --schema with no other options.\n");
  }
});

test("demo returns only the placement without touching stdin", async () => {
  const result = await runPlacement(["--demo"], untouchable);
  assert.equal(result.path, "local_worker");
  assert.deepEqual(result, choose(FACTS));
});

test("the query demo uses the live table facts and keeps the original receipt first", async () => {
  const result = await runPlacement(["--demo", "query"], untouchable);
  const facts = { ...FACTS, sharedPrivateDisk: false, calculation: "other", data: "sensitive" };
  const plain = await runPlacement([], pipe(JSON.stringify(facts)));
  assert.deepEqual(plain, choose(facts));
  assert.equal(result.path, "database_queue");
  assert(result.reason.includes("no queue or shared disk"));
  assert(result.reason.endsWith(plain.reason));
  assert.equal(result.guide, "https://github.com/primitivesystemsdev/examples/blob/56ffaeda9bc0e33572aca7dd6cb044dc7f556d0d/examples/postgres-report/README.md");
  assert.match(result.nextCheck, /confirm the original owner, ID and input.*Do not resubmit.*--init --postgres --bills\b/);
  assert.doesNotMatch(plain.nextCheck, /--bills/);
});

test("the forecast demo checks the original first and stops at a local match", async () => {
  const result = await runPlacement(["--demo", "forecast"], untouchable);
  const facts = { ...FACTS, sharedPrivateDisk: false };
  const plain = await runPlacement([], pipe(JSON.stringify(facts)));
  assert.deepEqual(plain, choose(facts));
  assert.deepEqual(Object.keys(result), ["path", "reason", "nextCheck", "guide"]);
  assert.equal(result.path, "compare_hosted");
  assert.match(result.reason, /90-second standalone TypeScript forecast.*no queue or shared disk/);
  assert(result.reason.endsWith(plain.reason));
  assert.match(result.nextCheck, /^If you saved this forecast before or lost a reply, skip setup\./);
  const [resume, fresh] = result.nextCheck.split("For a new trial");
  assert.match(resume, /Do not resubmit or restage.*forecast-worker\/.*route-demo-1.*node route-demo\.mjs read/);
  assert.match(resume, /node first-job\/worker\.mjs confirm demo-1 < sample\.json.*conflict or missing state/);
  assert.match(resume, /demo-1 succeeded.*--check-stage demo-1 measure review < sample\.json/);
  assert.doesNotMatch(resume, /--init|--stage-job|--compare-job|work-checked|route-demo\.mjs save/);
  assert.match(fresh, /empty private folder.*--init --forecast/);
  assert.match(result.nextCheck, /623 stockouts in 10,000 simulated months.*only on your machine/);
  assert.match(result.nextCheck, /Stop before deployment\. Uploading code or data needs separate approval\.$/);
});

test("the forecast demo links to the README section with the same answer", async () => {
  const { guide } = await runPlacement(["--demo", "forecast"], untouchable);
  assert.equal(guide, "https://github.com/primitivesystemsdev/examples/blob/65ad843e3a363a602cd9cf9d3a0475c681d9f293/examples/first-worker-package/README.md#forecast-stock-for-a-serverless-app");
  const readme = await readFile(new URL("../examples/first-worker-package/README.md", import.meta.url), "utf8");
  const section = readme.split("\n## Forecast stock for a serverless app\n")[1]?.split("\n## ")[0];
  assert(section);
  assert(section.includes("--init --forecast"));
  assert(section.includes("--check-stage demo-1 measure review < sample.json"));
  assert(section.includes('{"trials":10000,"stockouts":623,"totalShortfall":9774}'));
});

test("the CSV demo checks the original request before offering a new trial", async () => {
  const result = await runPlacement(["--demo", "csv"], untouchable);
  const facts = { ...FACTS, jobSize: "large" };
  const plain = await runPlacement([], pipe(JSON.stringify(facts)));
  assert.deepEqual(plain, choose(facts));
  assert.deepEqual(Object.keys(result), ["path", "reason", "nextCheck", "guide"]);
  assert.equal(result.path, "local_worker");
  assert.match(result.reason, /one persistent private disk with no queue.*large synthetic CSV.*after the request ends.*no live database/);
  assert(result.reason.endsWith(plain.reason));
  assert.equal(result.guide, "https://github.com/primitivesystemsdev/examples/blob/2d901f87721efaf1c28bff29964a85e87a202a33/examples/first-worker-package/README.md#check-the-november-request");

  const [resume, fresh] = result.nextCheck.split("For a new approved trial");
  assert.match(resume, /^If a save is uncertain, skip setup and do not resubmit\./);
  assert.match(resume, /Stop the app and workers\. Keep first-export\.sqlite and its matching SQLite files together in the trusted original folder\..*Stop if the queue is restored or uncertain, or if -journal, -wal or -shm files remain\..*node check-csv\.mjs/);
  assert(resume.includes("If check-csv.mjs is missing, stop and follow https://github.com/primitivesystemsdev/examples/blob/5ca2f28a0d7e288153de7266b41136d20d22560d/docs/first-worker.md#save-a-csv-from-an-older-starter instead. "));
  assert.match(resume, /check-csv\.mjs november 2026-11 first in that original folder\. If it fails, stop\. Do not fall back to status\. Then run node worker\.mjs status november and require the same status, ID november and month 2026-11\. Stop on any error or mismatch\./);
  assert.match(resume, /If both report pending and no worker is active, run node worker\.mjs work-checked november 2026-11 once with permission\. After pickup or a lost reply, repeat both exact checks in order\./);
  assert.match(resume, /If both report succeeded and the file might already exist, use node save-csv\.mjs --check november 2026-11 november\.csv and stop\. Only if both report succeeded and no save was attempted, save to an unused filename/);
  assert.doesNotMatch(resume, /--init|worker\.mjs request|work-next/);
  assert.match(fresh, /--init and no other flags.*worker\.mjs request november 2026-11 from first-export\/ once and then make the same checks\.$/);
});

test("the CSV demo lists its exact commands in order with the new request last", async () => {
  const { nextCheck } = await runPlacement(["--demo", "csv"], untouchable);
  const commands = nextCheck.match(/node [a-z-]+\.mjs(?: (?:--check|status|work-checked|request|november\.csv|november|2026-11))+/g);
  assert.deepEqual(commands, [
    "node check-csv.mjs november 2026-11",
    "node worker.mjs status november",
    "node worker.mjs work-checked november 2026-11",
    "node save-csv.mjs --check november 2026-11 november.csv",
    "node save-csv.mjs november 2026-11 november.csv",
    "node worker.mjs request november 2026-11",
  ]);
});

test("the CSV demo returns the same output after a caller changes a result", async () => {
  const first = await runPlacement(["--demo", "csv"], untouchable);
  const saved = JSON.stringify(first);
  first.nextCheck = "changed";
  assert.equal(JSON.stringify(await runPlacement(["--demo", "csv"], untouchable)), saved);
});

test("the CSV demo uses commands from the first export README", async () => {
  const { nextCheck } = await runPlacement(["--demo", "csv"], untouchable);
  const readme = await readFile(new URL("../examples/first-export/README.md", import.meta.url), "utf8");
  for (const command of [
    "node check-csv.mjs november 2026-11",
    "node worker.mjs status november",
    "node worker.mjs work-checked november 2026-11",
    "node save-csv.mjs --check november 2026-11 november.csv",
    "node save-csv.mjs november 2026-11 november.csv",
    "node worker.mjs request november 2026-11",
  ]) {
    assert(nextCheck.includes(command), command);
    assert(readme.includes(command), command);
  }
});

test("the lambda demo checks the original report before offering the offline rehearsal", async () => {
  const result = await runPlacement(["--demo", "lambda"], untouchable);
  const facts = { ...FACTS, sharedPrivateDisk: false };
  assert.deepEqual(Object.keys(result), ["path", "reason", "nextCheck", "guide"]);
  assert.equal(result.path, "compare_hosted");
  assert.match(result.reason, /90-second standalone TypeScript.*API Gateway HTTP API.*already be saved.*no queue or shared disk.*1,000-year example.*inline/);
  assert(result.reason.endsWith(choose(facts).reason));
  assert.equal(result.guide, "https://github.com/primitivesystemsdev/examples/blob/f91d82dc49c53a02f836486612ca219be9c599cc/examples/lambda-forecast/README.md");

  const fields = ["existingJob", "before", "review", "setup", "test", "expected", "limits"].map((key) => lambdaForecast[key]);
  assert(fields.every((text) => typeof text === "string" && text));
  const [recovery, ...rehearsal] = fields;
  for (const pattern of [/\bowner\b/, /GET \/reports\/\{id\}/, /\bPOST\b/, /\b409\b/, /\bunknown\b/]) {
    assert.match(recovery, pattern);
  }
  assert(result.nextCheck.startsWith(recovery + "\nFor a new trial, ask permission"));
  assert.match(result.nextCheck, /pinned source\. It needs no AWS, access keys, uploads or paid job\./);
  assert(result.nextCheck.endsWith("\n" + rehearsal.join("\n")));
});

test("piped facts never get the lambda demo output", async () => {
  const demo = await runPlacement(["--demo", "lambda"], untouchable);
  const facts = { ...FACTS, sharedPrivateDisk: false };
  for (const [change, path] of [[{}, "compare_hosted"], [{ mayRunInRequest: true }, "inline"]]) {
    const piped = { ...facts, ...change };
    const plain = await runPlacement([], pipe(JSON.stringify(piped)));
    assert.equal(plain.path, path);
    assert.deepEqual(plain, choose(piped));
    for (const key of ["reason", "nextCheck", "guide"]) assert.notEqual(plain[key], demo[key]);
  }
});

test("the Python demo previews the same local trial as the tools without reading stdin", async () => {
  const demo = await runPlacement(["--demo", "python"], untouchable);
  const facts = { ...FACTS, calculation: "other" };
  assert.equal(demo.path, "local_worker");
  assert(demo.reason.endsWith(choose(facts).reason));
  assert.equal(demo.guide, "https://github.com/primitivesystemsdev/examples/blob/ac1ce79f401b0971e35b54628e790f27b541ac34/python/own_calculation/README.md#start-with-the-source-zip");
  assert.equal(demo.nextCheck, Object.values(pythonFunction).join("\n"));
  assert(demo.nextCheck.startsWith(pythonFunction.existingJob + "\n" + pythonFunction.confirm + "\n"));
  assert.equal(pythonFunction.confirm, 'python3 -ISB trial.py check "${module:?}" "${case_file:?}" "${trial:?}"');
  assert(pythonFunction.review.includes("https://primitivesystemsdev.github.io/examples/trials/e458b07f4e7c/python-calculation-trial.zip"));
  assert(pythonFunction.setup.includes("e458b07f4e7c566346feae36a3af7cbdaecb4ab89567d66fd150190e8aaa477f"));
  assert.equal(pythonFunction.test, "python3 -EsB -m unittest -v report_jobs.test_jobs");
  assert.equal(pythonFunction.run, 'python3 -IB trial.py run "${module:?}" "${case_file:?}" "${trial:?}"');
  assert.deepEqual(await runPlacement([], pipe(JSON.stringify(facts))), choose(facts));
});

test("the CLI lists and runs the forecast, CSV, lambda and Python demos and rejects bad suffixes", async () => {
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], {
    encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 30_000,
  });
  const help = run("--help");
  assert.equal(help.status, 0);
  const synopsis = "  --where [--schema | --demo [query | forecast | csv | lambda | python]]";
  assert.deepEqual(help.stdout.split("\n").filter(line => line.startsWith("  --where [")), [synopsis]);
  assert.match(help.stdout, /--where --schema.*JSON Schema/);
  assert.match(help.stdout, /--demo csv.*first CSV export/);
  assert.match(help.stdout, /--demo lambda.*API Gateway/);
  assert.match(help.stdout, /--demo python.*calculate\(batch\)/);

  for (const name of ["forecast", "csv", "lambda", "python"]) {
    const demo = run("--where", "--demo", name);
    assert.equal(demo.status, 0, demo.stderr);
    assert.deepEqual(JSON.parse(demo.stdout), await runPlacement(["--demo", name], untouchable));

    const bad = run("--where", "--demo", `${name}s`);
    assert.equal(bad.status, 2);
    assert.equal(bad.stdout, "");
    assert.equal(bad.stderr, USAGE + "\n");
  }
});

test("reads process.stdin by default", async (t) => {
  t.mock.getter(process, "stdin", () => pipe(JSON_FACTS));
  assert.deepEqual(await runPlacement([]), choose(FACTS));
});

test("input split into single bytes matches the demo", async () => {
  const bytes = [...Buffer.from(JSON_FACTS)].map((byte) => [byte]);
  assert.deepEqual(await runPlacement([], pipe(...bytes)), await runPlacement(["--demo"], untouchable));
});

test("changing one fact changes the placement", async () => {
  const cases = [
    [{ existingQueueMeetsDeadline: true }, "existing_queue"],
    [{ mayRunInRequest: true }, "inline"],
    [{ mayRunInBrowser: true }, "browser"],
    [{ sharedPrivateDisk: false }, "compare_hosted"],
  ];
  for (const [change, path] of cases) {
    const facts = { ...FACTS, ...change };
    const result = await runPlacement([], pipe(JSON.stringify(facts)));
    assert.equal(result.path, path);
    assert.deepEqual(result, choose(facts));
  }
});

test("a stateless app can compare hosts only with a small, non-sensitive standalone job", async () => {
  const facts = { ...FACTS, sharedPrivateDisk: false };
  for (const constraint of [
    { data: "sensitive" }, { data: "unknown" }, { calculation: "other" },
    { jobSize: "unknown" }, { jobSize: "large" },
  ]) {
    const result = await runPlacement([], pipe(JSON.stringify({ ...facts, ...constraint })));
    assert.equal(result.path, "database_queue");
  }
});

test("an unmeasured standalone report gets a local timing check before queue setup", async () => {
  const input = { ...FACTS, sharedPrivateDisk: false, jobSize: "unknown" };
  const check = facts => runPlacement([], pipe(JSON.stringify(facts)));
  const decision = await check(input);
  assert.equal(decision.path, "database_queue");
  assert.match(decision.nextCheck, /^If a save is uncertain, skip setup and do not resubmit.*original store and stop/);
  assert.match(decision.nextCheck, /separate approval.*--timing.*synthetic input.*largest expected job.*256 KiB.*64 KiB.*under one hour/);
  assert.equal(decision.guide, "https://github.com/primitivesystemsdev/examples/blob/main/docs/first-worker.md#how-do-i-add-a-first-background-worker-to-a-web-app");
  for (const change of [{ existingQueueMeetsDeadline: true }, { sharedPrivateDisk: true }, { calculation: "other" },
    { data: "sensitive" }, { data: "unknown" }, { jobSize: "large" }, { jobSize: "small" }]) {
    const facts = { ...input, ...change };
    assert.deepEqual(await check(facts), choose(facts));
  }
});

test("the README's PostgreSQL facts lead to a database queue", async () => {
  const readme = await readFile(new URL("../examples/first-worker-package/README.md", import.meta.url), "utf8");
  const examples = [...readme.matchAll(/ --where <<'JSON'\n(.*?)\nJSON\n/gs)];
  assert.equal(examples.length, 1);
  const facts = JSON.parse(examples[0][1]);
  assert.deepEqual(facts, { ...FACTS, sharedPrivateDisk: false, calculation: "other", data: "sensitive" });

  const result = await runPlacement([], pipe(examples[0][1]));
  assert.equal(result.path, "database_queue");
  assert.deepEqual(result, choose(facts));
  assert.equal(choose({ ...facts, existingQueueMeetsDeadline: true }).path, "existing_queue");
});

test("rejects other arguments before touching stdin", async () => {
  const cases = [
    undefined, "--demo", [""], ["--DEMO"], ["--demo=true"], ["private-value"],
    ["--demo", "--demo"], ["--demo", "private-value"],
    ["--schema", "--schema"], ["--schema", "--demo"], ["--demo", "--schema"],
    ["--schema", "private-value"], ["--schema=private-value"],
    ["query"], ["--demo", "QUERY"], ["--demo", "query", "private-value"],
    ["forecast"], ["forecast", "--demo"], ["--demo=forecast"], ["--demo", "--forecast"],
    ["--demo", ""], ["--demo", "FORECAST"], ["--demo", "forecasts"], ["--demo", "forecast "],
    ["--demo", "forecast", "query"], ["--demo", "forecast", "private-value"],
    ["csv"], ["csv", "--demo"], ["--demo=csv"], ["--demo", "--csv"],
    ["--demo", "CSV"], ["--demo", "csvs"], ["--demo", "csv "],
    ["--demo", "csv", "forecast"], ["--demo", "csv", "private-value"],
    ["lambda"], ["--demo=lambda"], ["--demo", "LAMBDA"], ["--demo", "lambda "],
    ["--demo", "lambda", "private-value"],
    ["python"], ["--demo=python"], ["--demo", "PYTHON"], ["--demo", "python", "private-value"],
  ];
  // Pass null for undefined so the helper's default does not apply.
  for (const args of cases) await refuses(untouchable, USAGE, args ?? null);
});

test("refuses a terminal without reading it", async () => {
  let read = false;
  const terminal = {
    isTTY: true,
    [Symbol.asyncIterator]() {
      read = true;
      return pipe(JSON_FACTS)[Symbol.asyncIterator]();
    },
  };
  await refuses(terminal, "Pipe or redirect one JSON object to stdin, or use --schema or --demo.");
  assert.equal(read, false);
});

test("rejects empty input, bad JSON, a BOM and invalid UTF-8", async () => {
  await refuses(pipe(), SYNTAX);
  await refuses(pipe('{"data":"private-', 'value",}'), SYNTAX);
  await refuses(pipe(JSON_FACTS, JSON_FACTS), SYNTAX);
  await refuses(pipe(`\uFEFF${JSON_FACTS}`), SYNTAX);
  await refuses(pipe('{"data":"', [0xff], '"}'), "Save the original file as UTF-8.");
});

test("rejects duplicate names, including escaped and split ones", async () => {
  const rest = JSON_FACTS.slice(1);
  await refuses(pipe(`{"data":"private-value",${rest}`), DUPLICATE);
  await refuses(pipe('{"\\u00', `64ata":"private-value",${rest}`), DUPLICATE);
});

test("rejects anything but the exact facts", async () => {
  const { data, ...missing } = FACTS;
  const cases = [
    null,
    "private-value",
    [FACTS],
    {},
    missing,
    { ...FACTS, extra: "private-value" },
    { ...missing, "private-value": data },
    { ...FACTS, data: "private-value" },
    { ...FACTS, mayRunInRequest: "false" },
  ];
  for (const value of cases) await refuses(pipe(JSON.stringify(value)), INVALID_FACTS);
});

test("accepts exactly 4 KiB", async () => {
  assert.deepEqual(await runPlacement([], pipe(JSON_FACTS.padEnd(MAX_BYTES))), choose(FACTS));
});

test("aborts an open pipe one byte over the limit", { timeout: 5000 }, async () => {
  const input = new PassThrough();
  input.write(JSON_FACTS.padEnd(MAX_BYTES));
  input.write(" ");
  await refuses(input, TOO_LARGE);
  assert.equal(input.destroyed, true);
});

test("hides stream errors, even after valid input", async () => {
  const broken = Readable.from((async function* () {
    yield Buffer.from(JSON_FACTS);
    throw new Error("private-value", { cause: "private-value" });
  })());
  await refuses(broken, READ);
});

test("rejects a stream of decoded strings", async () => {
  await refuses(Readable.from([JSON_FACTS]), READ);
});
