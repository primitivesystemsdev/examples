import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { link, mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import plugin from "./index.js";
import { checkJobInput, parseJobInput } from "primitive-background-job-examples/check-job-input";
import packaged from "primitive-background-job-examples/server";
import manifest from "primitive-background-job-examples/package.json" with { type: "json" };
import worker from "../../examples/first-worker-package/manifest.json" with { type: "json" };
import { choose } from "../../examples/worker-planner/placement.mjs";
import { fastapiCsv, lambdaForecast, localTypescriptFunction, niceguiInvoice, pythonFunction, typescriptFunction, typescriptSetup } from "../../examples/worker-planner/placement-example.mjs";

test("the Git package exposes the same tool and includes its shared checker", () => {
  assert.equal(packaged, plugin);
  assert.deepEqual(manifest.files, [
    "opencode/job-input/index.js",
    "examples/check-job-input.mjs",
    "examples/check-job-input.d.mts",
    "examples/first-worker.mjs",
    "examples/try-function.mjs",
    "examples/function-worker.mjs",
    "examples/own-function/serve.mjs",
    "examples/function-client.mjs",
    "examples/function-client.d.mts",
    "examples/function-save-text.mjs",
    "examples/function-route.mjs.template",
    "examples/function-route.d.mts",
    "examples/first-job.md",
    "examples/invoice-job/route.mjs",
    "examples/invoice-job/route.d.mts",
    "examples/invoice-job/route.test.mjs.template",
    "examples/invoice-job/route.md",
    "examples/invoice-openapi/openapi.json",
    "examples/hosted-export.mjs",
    "examples/sample-totals.mjs",
    "worker-pilot/where.mjs",
    "examples/worker-planner/placement.mjs",
    "examples/worker-planner/placement-example.mjs",
    "worker-pilot/size.mjs",
    "worker-pilot/log-trace.mjs",
    "worker-pilot/replay.mjs",
    "worker-pilot/scenarios.mjs",
    "examples/bring-a-job/stage.mjs",
    "examples/bring-a-job/sample.mjs",
    "examples/bring-a-job/replay.mjs",
    "examples/bring-a-job/check-entry.mjs",
    "examples/bring-a-job/check-preview.mjs",
    "examples/bring-a-job/check-answer.mjs",
    "examples/bring-a-job/terminal.mjs",
    "examples/bring-a-job/hosted.mjs",
    "examples/bring-a-job/forecast.ts",
    "examples/bring-a-job/forecast-http.mjs.template",
    "examples/bring-a-job/forecast-sample.json",
    "examples/worker-crash.mjs",
    "examples/first-export/worker.mjs",
    "examples/first-export/worker.test.mjs",
    "examples/first-export/save-csv.mjs",
    "examples/first-export/README.md",
    "examples/first-export/check-csv.mjs",
    "examples/first-export/verify-job.mjs",
    "examples/first-export/check-result.mjs",
    "examples/first-export/check-result-sdk.mjs",
    "examples/first-export/jobs/csv-export.ts",
    "examples/first-export/jobs/csv-export.json",
    "examples/next-postgres/client.ts",
    "examples/next-postgres/plan-route.mjs",
    "examples/next-postgres/route.ts",
    "examples/next-postgres/NovemberReport.tsx",
    "examples/tanstack-postgres/reports.$.ts",
    "examples/postgres-report/README.md",
    "examples/postgres-report/compose/bills.mts",
    "examples/postgres-report/demo.mjs",
    "examples/postgres-report/install.mjs",
    "examples/postgres-report/pool.mjs",
    "examples/postgres-report/read.mjs",
    "examples/postgres-report/report.mjs",
    "examples/postgres-service/SERVICE.md",
    "examples/postgres-service/service.mjs",
    "examples/postgres-worker/README.md",
    "examples/postgres-worker/demo-orders.sql",
    "examples/postgres-worker/demo.mjs",
    "examples/postgres-worker/input.d.mts",
    "examples/postgres-worker/input.mjs",
    "examples/postgres-worker/queue.d.mts",
    "examples/postgres-worker/queue.mjs",
    "examples/postgres-worker/report.mts",
    "examples/postgres-worker/route.d.mts",
    "examples/postgres-worker/route.md",
    "examples/postgres-worker/route.mjs",
    "examples/postgres-worker/route.test.mjs",
    "examples/postgres-worker/schema.sql",
  ]);
});

test("the Git and npm packages ship the same worker runtime and OpenCode plugin", () => {
  assert.equal(manifest.bin["primitive-first-worker"], worker.bin["primitive-first-worker"]);
  assert.equal(worker.exports["./server"], manifest.exports["./server"]);
  assert.equal(worker.peerDependencies["@opencode/plugin"], manifest.peerDependencies["@opencode/plugin"]);
  assert.equal(worker.peerDependenciesMeta["@opencode/plugin"].optional, true);
  assert.ok(worker.keywords.includes("opencode-plugin"));
  // Only the Git package includes the type declaration for the input checker.
  const runtime = manifest.files.filter(file => file !== "examples/check-job-input.d.mts");
  // Only npm ships the full First Worker guide, changelog, released planner and integrations.
  const npmOnly = [
    "CHANGELOG.md",
    "GUIDE.md",
    "examples/pi-first-export/index.js",
    "examples/worker-planner/dist/server.mjs",
    "examples/worker-planner/dist/comparison.html",
    "examples/worker-planner/dist/THIRD-PARTY-NOTICES.txt",
    "examples/worker-planner/dist/LICENSE",
    "skills/primitive-local-forecast/SKILL.md",
    "skills/primitive-compare-forecast/SKILL.md",
    "skills/primitive-tanstack-postgres/SKILL.md",
    "skills/primitive-postgres-report/SKILL.md",
    "skills/primitive-nextjs-postgres/SKILL.md",
    "skills/primitive-period-report/SKILL.md",
    "skills/primitive-period-report/orders.mts",
    "skills/primitive-period-report/november.json",
    "examples/first-worker-package/fastify/index.mjs",
    "examples/first-worker-package/fastify/index.d.mts",
    "examples/first-worker-package/nuxt/index.mjs",
    "examples/first-worker-package/nuxt/server.js",
    "examples/first-worker-package/nuxt/server.d.ts",
    "examples/own-function/sv/index.mjs",
    "examples/own-function/sv/files/+page.svelte",
    "examples/own-function/sv/files/+page.server.js",
    "examples/own-function/sv/files/invoice.server.js",
    "examples/own-function/sv/my-report/+page.svelte",
    "examples/own-function/sv/my-report/+page.server.js",
    "examples/own-function/sv/csv-import/+page.svelte",
    "examples/own-function/sv/csv-import/+page.server.js",
  ];
  assert.deepEqual(worker.files.toSorted(), [...runtime, ...npmOnly].toSorted());
});

test("the installed server can use the checked value without reopening the sample", () => {
  const bytes = Buffer.from('{"orderId":"9007199254740993"}');
  const input = parseJobInput(bytes);
  assert.deepEqual(checkJobInput(bytes), {
    ok: true, fileBytes: 30, serializedBytes: 30, remainingBytes: 262114,
  });
  bytes.fill(0);
  assert.deepEqual(input, { orderId: "9007199254740993" });
  for (const source of ['{"private":9007199254740993}', '{"private":1,"private":2}', '{"private":}']) {
    const raw = Buffer.from(source);
    const summary = checkJobInput(raw);
    assert.throws(() => parseJobInput(raw), (error) => {
      assert.deepEqual(error.cause, summary.error);
      assert.doesNotMatch(error.message + JSON.stringify(error.cause), /private|9007199254740993/);
      return true;
    });
  }
});

const sample = "primitive-input.example.json";

async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), "input-check-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const file = join(directory, sample);
  const permissions = [];
  let tool, chooser, guide;
  const ctx = {
    location: { directory },
    session: { get: async () => ({ location: { directory } }) },
    permission: { assert: async (request) => permissions.push(request) },
    tool: {
      async transform(register) {
        register({ add: (definition) => {
          if (definition.name === "primitive_choose_worker") chooser = definition;
          else if (definition.name === "primitive_trial_guide") guide = definition;
          else tool = definition;
        } });
        return { dispose: async () => { tool = chooser = guide = undefined; } };
      },
    },
  };
  const dispose = await plugin.setup(ctx);
  assert.equal(tool.name, "primitive_check_job_input");
  assert.deepEqual(tool.input, { type: "object", properties: {}, additionalProperties: false });
  assert.equal(permissions.length, 0);
  t.after(async () => {
    await dispose();
    assert.equal(tool, undefined);
  });
  const call = {
    sessionID: "session", agent: "build", messageID: "message", id: "call",
    signal: new AbortController().signal,
  };
  const run = async (args = {}) => (await tool.execute(args, call)).content;
  return { file, ctx, permissions, run, call, chooser, guide };
}

test("checks the original bytes and never echoes keys, values or paths", async (t) => {
  const { file, permissions, run } = await fixture(t);
  for (const [source, issue] of [
    ['{"private":9007199254740993}', "number"],
    ['{"private":1,"priva\\u0074e":2}', "duplicate"],
    ['{"private":"hidden",}', "syntax"],
    [Buffer.from([255]), "encoding"],
    [Buffer.alloc(262145), "file_size"],
    ["[" + "1e20,".repeat(12500) + "0]", "serialized_size"],
  ]) {
    await writeFile(file, source);
    const content = await run();
    assert.doesNotMatch(content, /private|hidden|9007199254740993|input-check-/);
    const { error } = JSON.parse(content);
    assert.equal(error.code, issue);
    assert.ok(error.message);
    if (issue === "number") assert.deepEqual([error.line, error.column], [1, 12]);
  }
  await writeFile(file, '{"private":"9007199254740993"}');
  assert.deepEqual(JSON.parse(await run()), {
    ok: true, fileBytes: 30, serializedBytes: 30, remainingBytes: 262114,
  });
  assert.equal(permissions.length, 7);
  assert.deepEqual(permissions[0], {
    action: "read", resources: [sample], sessionID: "session", agent: "build",
    source: { type: "tool", messageID: "message", id: "call" },
  });
});

test("rejects extra input, other locations and denied reads", async (t) => {
  const { ctx, run, permissions } = await fixture(t);
  assert.match(await run({ path: "../other" }), /no arguments/);
  const get = ctx.session.get;
  ctx.session.get = async () => ({ location: { directory: "/another" } });
  assert.match(await run(), /local project/);
  assert.equal(permissions.length, 0);
  ctx.session.get = get;
  ctx.permission.assert = async () => { throw new Error("denied"); };
  await assert.rejects(run(), /denied/);
});

test("a missing file, symlink and hard link all return the same safe message", async (t) => {
  const { file, run } = await fixture(t);
  const missing = await run();
  assert.match(missing, /regular/);
  assert.doesNotMatch(missing, /input-check-/);
  const other = file + ".other";
  await writeFile(other, "{}");
  await symlink(other, file);
  assert.equal(await run(), missing);
  await rm(file);
  await link(other, file);
  assert.equal(await run(), missing);
});

const facts = {
  mayRunInRequest: false,
  existingQueueMeetsDeadline: false,
  mayRunInBrowser: false,
  sharedPrivateDisk: false,
  calculation: "standalone_typescript",
  jobSize: "small",
  data: "non_sensitive",
};

test("the worker chooser requires seven facts and offers two mutually exclusive example choices", async (t) => {
  const { chooser } = await fixture(t);
  const { properties, ...shape } = chooser.input;
  assert.deepEqual(chooser.options, { codemode: false });
  assert.deepEqual(shape, {
    type: "object", required: Object.keys(facts), additionalProperties: false,
  });
  const rules = Object.entries(properties).map(([key, { description, ...rule }]) => {
    assert.ok(description);
    return [key, rule];
  });
  assert.deepEqual(Object.fromEntries(rules), {
    mayRunInRequest: { type: "boolean" },
    existingQueueMeetsDeadline: { type: "boolean" },
    mayRunInBrowser: { type: "boolean" },
    sharedPrivateDisk: { type: "boolean" },
    calculation: { type: "string", enum: ["standalone_typescript", "other"] },
    jobSize: { type: "string", enum: ["small", "large", "unknown"] },
    data: { type: "string", enum: ["non_sensitive", "sensitive", "unknown"] },
    includeExample: { type: "boolean" },
    exampleFor: { type: "string", enum: ["nextjs_monthly", "fastify_approved", "fastapi_csv", "nicegui_invoice", "mui_x_csv", "tanstack_table_csv", "lambda_forecast", "typescript_function", "python_function", "typescript_setup"] },
  });
});

test("chooses a path without host access, including for unknown facts", async (t) => {
  const { ctx, call, chooser } = await fixture(t);
  // Any use of these would now throw.
  delete ctx.location;
  delete ctx.session;
  delete ctx.permission;
  for (const [changes, path] of [
    [{ existingQueueMeetsDeadline: true, mayRunInRequest: true }, "existing_queue"],
    [{ mayRunInRequest: true }, "inline"],
    [{ mayRunInBrowser: true }, "browser"],
    [{ sharedPrivateDisk: true }, "local_worker"],
    [{}, "compare_hosted"],
    [{ calculation: "other" }, "database_queue"],
    [{ jobSize: "large" }, "database_queue"],
    [{ jobSize: "unknown" }, "database_queue"],
    [{ data: "sensitive" }, "database_queue"],
    [{ data: "unknown" }, "database_queue"],
  ]) {
    const input = { ...facts, ...changes };
    const result = JSON.parse((await chooser.execute(input, call)).content);
    assert.equal(result.path, path);
    assert.deepEqual(Object.keys(result), ["path", "reason", "nextCheck", "guide"]);
    assert.deepEqual(result, choose(input));
    for (const includeExample of [false, true]) {
      const reply = await chooser.execute({ ...input, includeExample }, call);
      const { example, ...decision } = JSON.parse(reply.content);
      assert.deepEqual(decision, result);
      if (!includeExample || !["local_worker", "compare_hosted", "database_queue"].includes(path)) {
        assert.equal(example, undefined);
        continue;
      }
      if (path === "database_queue") {
        assert.deepEqual(Object.keys(example), [
          "before", "recovery", "setup", "review", "test", "checks", "limits", "next",
          ...(input.calculation === "other" && input.jobSize !== "large" ? ["customQuery"] : []),
        ]);
        assert.equal(example.setup, "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.61.5 --init --postgres");
        assert.equal(example.test, "node --test postgres-worker/server/route.test.mjs");
        assert.match(example.before, /do not need PostgreSQL yet.*Ask before.*downloading.*new, empty, private folder/);
        assert.match(example.recovery, /Skip setup.*original ID and input.*original database.*original owner/);
        assert.match(example.review, /before running.*no database, service or pg package/);
        assert.equal(example.checks.length, 2);
        assert.match(example.checks[0], /without an owner.*before its body is read.*methods.*paths/);
        assert.match(example.checks[1], /save and confirm.*non-JSON.*ambiguous.*oversized/);
        assert.match(example.limits, /does not save a job, run a worker or test a database/);
        assert.match(example.next, /separate approval.*disposable local.*README\.md and SERVICE\.md/);
        assert.doesNotMatch(JSON.stringify(example), /postgres(ql)?:\/\/|DATABASE_URL|password|CREATE TABLE|INSERT INTO|--deploy|--submit/i);
        continue;
      }
      assert.match(example.setup, /--init --forecast$/);
      assert.match(example.save, / request demo-1 /);
      const forecast = "node forecast-worker/first-job/worker.mjs";
      assert.equal(example.confirm, `${forecast} confirm demo-1 < forecast-worker/sample.json`);
      assert.equal(example.pending.run, `${forecast} work-checked demo-1 --timeout-ms 60000 < forecast-worker/sample.json`);
      assert.match(example.pending.before, /macOS or Linux.*example\.confirm/);
      assert.match(example.recovery, /demo-1.*example\.confirm.*route-demo-1.*cd \.\/forecast-worker && node route-demo\.mjs read/);
      assert.match(example.succeeded, / result-checked demo-1 /);
      assert.deepEqual(example.expected, { trials: 10000, stockouts: 623, totalShortfall: 9774 });
      assert.doesNotMatch(JSON.stringify(example), /--run-free-sample|--deploy|--submit|work-next/);
      if (path === "local_worker") assert.equal(example.compare, undefined);
      else {
        assert.match(example.compare.stage, /--stage-job demo-1 measure review /);
        assert.match(example.compare.check, /--compare-job forecast-worker\/review /);
        assert.deepEqual(example.compare.expected, { mode: "local", matchesSavedResult: true, job: "measure" });
      }
    }
  }
});

test("offers a separate custom query only for a database worker that could use one", async (t) => {
  const { ctx, call, chooser } = await fixture(t);
  delete ctx.location;
  delete ctx.session;
  delete ctx.permission;
  const example = async (changes) => {
    const input = { ...facts, includeExample: true, ...changes };
    return JSON.parse((await chooser.execute(input, call)).content).example;
  };
  const monthly = await example({ jobSize: "unknown" });
  assert.equal("customQuery" in monthly, false);
  const { customQuery } = await example({ calculation: "other" });
  assert.equal(customQuery.guide, "https://github.com/primitivesystemsdev/examples/blob/fc77b7ddfd0a6b876c06a232c27e6e62e3fe76eb/examples/postgres-report/README.md#try-a-query");
  assert.equal(customQuery.setup, monthly.setup + " --report './bills.mts#buildReport'");
  assert.equal(customQuery.check, "node postgres-worker/server/report.mjs");
  assert.match(customQuery.recovery, /Skip setup.*confirm\(pool.*same primary.*owner, ID and input/);
  assert.match(customQuery.pick, /instead of the monthly route.*read-only.*PostgreSQL 17/);
  assert.match(customQuery.limits, /256 KiB.*120 seconds.*150 seconds.*64 KiB/);
  assert.match(customQuery.before, /Ask before.*new empty private folder.*bills\.mts.*synthetic/);
  assert.match(customQuery.review, /job\.json.*query\.mts.*schema\.sql.*top-level code.*owner/);
  assert.match(customQuery.expected, /loaded.*schema.*no database or driver.*saves no job/);
  assert.match(customQuery.next, /separate approval.*driver install.*server\/queue\.mjs/);

  for (const jobSize of ["small", "large", "unknown"]) {
    for (const data of ["non_sensitive", "sensitive", "unknown"]) {
      const result = await example({ calculation: "other", jobSize, data });
      assert.deepEqual(result, jobSize === "large" ? monthly : { ...monthly, customQuery });
      const standalone = await example({ jobSize, data });
      assert.equal("customQuery" in standalone, false);
    }
  }
});

test("only an explicit matching grid gets a local full-export check", async (t) => {
  const { ctx, call, chooser } = await fixture(t);
  delete ctx.location;
  delete ctx.session;
  delete ctx.permission;
  const local = { ...facts, sharedPrivateDisk: true, calculation: "other" };
  const pin = "a1517f7054950d61627ba17ff4ff5bd05ffc7de1";
  assert.match(pin, /^[a-f0-9]{40}$/);
  for (const [exampleFor, folder] of [["mui_x_csv", "mui"], ["tanstack_table_csv", "table"]]) {
    const select = async input => (await chooser.execute({ ...input, exampleFor }, call)).content;
    for (const data of ["non_sensitive", "sensitive", "unknown"]) {
      const input = { ...local, data };
      const { path, reason, guide, nextCheck, example } = JSON.parse(await select(input));
      assert.equal(path, "local_worker");
      assert.equal(reason, choose(input).reason);
      assert.equal(guide, `https://github.com/primitivesystemsdev/examples/blob/${pin}/examples/react-admin-export/${folder}/README.md`);
      assert.match(nextCheck, /recovery only/);
      assert.match(example.recovery, /Skip setup.*original account.*Check export.*GET only.*Never repeat the POST/);
      assert.match(example.recovery, folder === "table" ? /same browser/ : /Saved export ID/);
      assert.match(example.before, /Ask before.*synthetic data only/);
      assert.equal(example.preview, "https://primitivesystemsdev.github.io/examples/retry/#grid");
      assert.equal(example.adapter, folder === "table" ? "node --test examples/react-admin-export/table/export.test.mjs" : undefined);
      assert.equal(example.test, "node examples/react-admin-export/check.mjs");
      assert.match(example.expected, /1,001 rows.*one POST/);
      assert.match(example.review, /excluding pagination.*ownership/);
    }
    for (const change of [
      { existingQueueMeetsDeadline: true }, { mayRunInRequest: true }, { mayRunInBrowser: true },
      { sharedPrivateDisk: false }, { calculation: "standalone_typescript" }, { jobSize: "large" }, { jobSize: "unknown" },
    ]) {
      const input = { ...local, ...change };
      assert.equal(await select(input), JSON.stringify(choose(input)));
    }
  }
  assert.equal((await chooser.execute(local, call)).content, JSON.stringify(choose(local)));
});

test("Python plans preserve the placement and return only the requested matching example", async (t) => {
  const { ctx, call, chooser } = await fixture(t);
  assert.match(chooser.input.properties.exampleFor.description,
    /python_function needs local_worker, calculation other, small and non_sensitive/);
  delete ctx.location;
  delete ctx.session;
  delete ctx.permission;
  const select = async (input, exampleFor) =>
    (await chooser.execute({ ...input, exampleFor }, call)).content;
  for (const data of ["non_sensitive", "sensitive", "unknown"]) {
    for (const jobSize of ["small", "unknown", "large"]) {
      const database = { ...facts, calculation: "other", jobSize, data };
      const local = { ...database, sharedPrivateDisk: true };
      const csv = JSON.parse(await select(database, "fastapi_csv"));
      assert.match(csv.nextCheck, /original ID.*original owner and stop.*test_build_expire_and_stop.*without a skip/);
      assert.deepEqual(csv, { ...choose(database), nextCheck: csv.nextCheck, example: fastapiCsv });
      assert.equal(await select(local, "fastapi_csv"), JSON.stringify(choose(local)));
      assert.equal(await select(database, "nicegui_invoice"), JSON.stringify(choose(database)));

      const invoice = JSON.parse(await select(local, "nicegui_invoice"));
      if (jobSize === "small") {
        assert.match(invoice.nextCheck, /original account and database.*Check again and stop.*minimum of two invoices/);
        assert.deepEqual(invoice, { ...choose(local), nextCheck: invoice.nextCheck, example: niceguiInvoice });
      } else {
        assert.deepEqual(invoice, choose(local));
      }

      assert.equal(await select(database, "python_function"), JSON.stringify(choose(database)));
      const trial = JSON.parse(await select(local, "python_function"));
      if (jobSize === "small" && data === "non_sensitive") {
        assert.equal(trial.path, "local_worker");
        assert.deepEqual(trial, { ...choose(local), nextCheck: trial.nextCheck, example: pythonFunction });
        assert.match(trial.nextCheck, /read-only check.*stop.*get approval before any download, install, file read or code run/);
        assert.deepEqual(Object.keys(trial.example).slice(0, 2), ["existingJob", "confirm"]);
        assert.equal(trial.example.confirm, 'python3 -ISB trial.py check "${module:?}" "${case_file:?}" "${trial:?}"');
        assert(trial.example.review.includes("https://primitivesystemsdev.github.io/examples/trials/e458b07f4e7c/python-calculation-trial.zip"));
        assert.match(trial.example.setup, /shasum -a 256 -c - &&\s+mkdir -m 700 calculation-lab &&\s+python3 -ISB -m zipfile/);
        assert.equal(trial.example.run, 'python3 -IB trial.py run "${module:?}" "${case_file:?}" "${trial:?}"');
      } else {
        assert.deepEqual(trial, choose(local));
      }
    }
  }
});

test("Python selectors never override a working queue, inline, browser or TypeScript decision", async (t) => {
  const { call, chooser } = await fixture(t);
  for (const exampleFor of ["fastapi_csv", "nicegui_invoice", "python_function"]) {
    const input = { ...facts, calculation: "other", sharedPrivateDisk: exampleFor !== "fastapi_csv" };
    for (const other of [
      { ...input, existingQueueMeetsDeadline: true },
      { ...input, mayRunInRequest: true },
      { ...input, mayRunInBrowser: true },
      { ...input, calculation: "standalone_typescript" },
      { ...input, calculation: "standalone_typescript", data: "sensitive" },
    ]) {
      assert.equal((await chooser.execute({ ...other, exampleFor }, call)).content, JSON.stringify(choose(other)));
    }
    assert.equal((await chooser.execute(input, call)).content, JSON.stringify(choose(input)));
  }
});

test("review an existing TypeScript function without receiving code, paths or files", async (t) => {
  const { ctx, call, chooser } = await fixture(t);
  delete ctx.location;
  delete ctx.session;
  delete ctx.permission;
  const select = async input => (await chooser.execute({ ...input, exampleFor: "typescript_function" }, call)).content;
  const { example, nextCheck, ...decision } = JSON.parse(await select(facts));
  const { nextCheck: plainCheck, ...plain } = choose(facts);
  assert.deepEqual(decision, plain);
  assert.equal(decision.path, "compare_hosted");
  assert.match(nextCheck, /^If a submission is uncertain, check the original request and stop/);
  assert.deepEqual(example, typescriptFunction);
  assert.match(example.checkInput, /--check-stage-input < sample[.]json$/);
  assert.doesNotMatch(example.checkFunction, /--run-trusted/);
  assert.match(example.review, /separate explicit approval/);
  assert.match(example.run, /--run-trusted --timeout-ms 120000/);
  for (const change of [
    { existingQueueMeetsDeadline: true }, { mayRunInRequest: true }, { mayRunInBrowser: true },
    { calculation: "other" }, { jobSize: "large" },
    { jobSize: "unknown" }, { data: "sensitive" }, { data: "unknown" },
  ]) {
    const input = { ...facts, ...change };
    assert.equal(await select(input), JSON.stringify(choose(input)));
  }
  assert.deepEqual(JSON.parse((await chooser.execute(facts, call)).content), { ...plain, nextCheck: plainCheck });
});

test("the TypeScript function check is opt-in for a matching local or hosted worker", async (t) => {
  const { ctx, call, chooser } = await fixture(t);
  delete ctx.location;
  delete ctx.session;
  delete ctx.permission;
  assert.match(chooser.input.properties.exampleFor.description,
    /typescript_function returns a checklist for your own TypeScript report\. It needs local_worker or compare_hosted, standalone_typescript, small and non_sensitive/);
  const reply = async input => (await chooser.execute(input, call)).content;
  const select = input => reply(Object.freeze({ ...input, exampleFor: "typescript_function" }));
  const local = { ...facts, sharedPrivateDisk: true };
  const original = structuredClone(typescriptFunction);

  for (const [input, path, nextCheck] of [
    [local, "local_worker", "If a save is uncertain, make only a read-only check of the original request and stop. " +
      "For a fresh case, check the input and function path below, then stop before running any code. " +
      "The app and worker must share a private directory on persistent local disk. Get separate permission before any worker setup."],
    [facts, "compare_hosted", "If a submission is uncertain, check the original request and stop. " +
      "For a fresh case, check the input and function path below before running any code. Stop before choosing a host."],
  ]) {
    const decision = choose(input);
    assert.equal(decision.path, path);
    const plain = JSON.stringify(decision);
    assert.equal(await reply(input), plain);
    const general = await reply({ ...input, includeExample: true });

    const content = await select(input);
    const { example } = JSON.parse(content);
    const expectedExample = { ...original };
    if (path === "local_worker") {
      assert.deepEqual(example, localTypescriptFunction);
      assert.ok(example.existingJob.startsWith(original.existingJob));
      assert.match(example.existingJob, /confirm.*original ID and exact input bytes.*conflict even at exit 0/);
      assert.match(example.inputResult, /ok true.*local input limit.*Stop on any error/);
      expectedExample.existingJob = example.existingJob;
      expectedExample.inputResult = example.inputResult;
      expectedExample.checkInput = "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.82.1 --check-input < sample.json";
    }
    // Comparing strings also checks key order.
    const expected = JSON.stringify({ ...decision, nextCheck, example: expectedExample });
    assert.equal(content, expected);
    assert.equal(Object.keys(example)[0], "existingJob");
    assert.match(example.existingJob, /Stop and skip every step below.*read-only check.*Do not submit again/);
    const commands = Object.values(example).filter(value => value.startsWith("npx "));
    assert.deepEqual(commands, [expectedExample.checkInput, original.checkFunction, original.run]);
    assert.deepEqual(commands.map(command => command.includes("--run-trusted")), [false, false, true]);

    // A caller changing its reply must not affect later replies.
    example.existingJob = "changed";
    delete example.run;
    assert.equal(await select(input), expected);
    assert.equal(await reply(input), plain);
    assert.equal(await reply({ ...input, includeExample: false }), plain);
    assert.equal(await reply({ ...input, includeExample: true }), general);
    assert.doesNotMatch(general, /--try-function|--check-stage-input/);
  }

  for (const change of [
    { existingQueueMeetsDeadline: true }, { mayRunInRequest: true }, { mayRunInBrowser: true },
    { calculation: "other" }, { jobSize: "large" }, { jobSize: "unknown" },
    { data: "sensitive" }, { data: "unknown" },
  ]) {
    const input = { ...local, ...change };
    assert.equal(await select(input), JSON.stringify(choose(input)));
  }
  assert.deepEqual(typescriptFunction, original);
});

test("TypeScript setup has the exact contract and pinned commands", () => {
  assert.deepEqual(Object.keys(typescriptSetup), [
    "existingJob", "before", "beforePlan", "plan", "review", "beforeSetup",
    "setup", "beforeCheck", "check", "expected", "guide",
  ]);
  for (const [key, value] of Object.entries(typescriptSetup)) {
    assert.equal(typeof value, "string", key);
    assert.ok(value.trim(), key);
  }
  // Inspect the commands as text. Never run them.
  for (const [key, flag] of [
    ["plan", "--plan-function"], ["setup", "--init --from"], ["check", "--check-function-setup"],
  ]) {
    const command = typescriptSetup[key];
    const prefix = key === "plan" ? "(umask 077 && set -C && npx --yes " : "npx ";
    assert.ok(command.startsWith(prefix), key);
    if (key === "plan") assert.ok(command.endsWith(" > worker-plan.json) && cat worker-plan.json"));
    if (key === "check") assert.ok(command.endsWith(" < worker-plan.json"));
    assert.deepEqual(command.match(/@primitivesystemsdev\/first-worker@\S+/g),
      ["@primitivesystemsdev/first-worker@0.100.0"], key);
    assert.ok(command.includes(` ${flag} `), key);
    assert.ok(command.includes("./src/report.mts#buildReport"), key);
    assert.equal(command.includes("--init"), key === "setup", key);
  }
});

test("TypeScript setup is added only for an explicit request and one exact set of facts", async (t) => {
  const { ctx, call, chooser } = await fixture(t);
  delete ctx.location;
  delete ctx.session;
  delete ctx.permission;
  const { exampleFor } = chooser.input.properties;
  assert.equal(exampleFor.enum.at(-1), "typescript_setup");
  assert.ok(exampleFor.description.includes("typescript_setup"));
  assert.ok(chooser.description.includes("typescript_setup"));

  const reply = async input => (await chooser.execute(input, call)).content;
  const select = input => reply(Object.freeze({ ...input, exampleFor: "typescript_setup" }));
  const local = { ...facts, sharedPrivateDisk: true };
  const original = structuredClone(typescriptSetup);
  // Comparing strings also checks key order and rules out extra keys.
  const expected = JSON.stringify({
    ...choose(local),
    nextCheck: "If a save is uncertain, check the original request and stop. For a first worker, review the file plan before approving setup. " +
      "Verify the new files before any edits or execution.",
    typescriptSetup: original,
  });

  const content = await select(local);
  assert.equal(content, expected);
  const changed = JSON.parse(content);
  assert.deepEqual(Object.keys(changed), ["path", "reason", "nextCheck", "guide", "typescriptSetup"]);
  changed.typescriptSetup.existingJob = "changed";
  assert.equal(await select(local), expected);
  assert.deepEqual(typescriptSetup, original);

  // Cover every valid combination of facts, not only one change at a time.
  let inputs = [{}];
  for (const key of Object.keys(facts)) {
    const { type, enum: values } = chooser.input.properties[key];
    inputs = inputs.flatMap(input =>
      (type === "boolean" ? [true, false] : values).map(value => ({ ...input, [key]: value })));
  }
  assert.equal(inputs.length, 288);
  let eligible = 0;
  for (const input of inputs) {
    const plain = JSON.stringify(choose(input));
    const fits = Object.keys(local).every(key => input[key] === local[key]);
    if (fits) eligible++;
    assert.equal(await select(input), fits ? expected : plain);
    assert.equal(await reply(input), plain);
  }
  assert.equal(eligible, 1);

  // No other option returns the new key, even when the facts fit.
  for (const option of [
    { includeExample: false }, { includeExample: true },
    ...exampleFor.enum.slice(0, -1).map(name => ({ exampleFor: name })),
  ]) assert.equal("typescriptSetup" in JSON.parse(await reply({ ...local, ...option })), false);
});

test("TypeScript setup rejects malformed selectors even when the facts fit", async (t) => {
  const { call, chooser } = await fixture(t);
  const reply = async input => (await chooser.execute(input, call)).content;
  const invalid = await reply({});
  assert.match(invalid, /^Invalid input\./);
  const local = { ...facts, sharedPrivateDisk: true };
  const name = "typescript_setup";
  const selected = { ...local, exampleFor: name };
  const { data, ...missing } = selected;
  let reads = 0;

  for (const value of [
    undefined, null, true, 1, "", "typescriptSetup", "TYPESCRIPT_SETUP", " typescript_setup",
    "typescript_setup ", [name], { name }, new String(name),
  ]) assert.equal(await reply({ ...local, exampleFor: value }), invalid);

  for (const input of [
    missing,
    { ...selected, includeExample: false },
    { ...selected, includeExample: true },
    { ...selected, includeExample: undefined },
    { ...selected, path: "hidden" },
    { ...selected, typescriptSetup: true },
    { ...selected, [Symbol("hidden")]: true },
    { ...selected, jobSize: "hidden" },
    { ...selected, sharedPrivateDisk: "true" },
    { ...local, typescript_setup: true },
    Object.defineProperty({ ...local }, "exampleFor", { value: name }),
    Object.assign(Object.create({ exampleFor: name }), local),
    { ...local, get exampleFor() { reads++; return name; } },
    { ...missing, get data() { reads++; return data; } },
  ]) assert.equal(await reply(input), invalid);
  assert.equal(reads, 0);
});

test("a millisecond timestamp works locally even when the hosted input check rejects it", async (t) => {
  const { chooser, call } = await fixture(t);
  const cli = fileURLToPath(new URL("../../examples/first-worker.mjs", import.meta.url));
  for (const sharedPrivateDisk of [true, false]) {
    const { content } = await chooser.execute({ ...facts, sharedPrivateDisk, exampleFor: "typescript_function" }, call);
    const { checkInput } = JSON.parse(content).example;
    // Run only the selected check with the checkout CLI, without npx or a shell.
    const flag = sharedPrivateDisk ? "--check-input" : "--check-stage-input";
    assert.ok(checkInput.endsWith(" " + flag + " < sample.json"));
    const result = spawnSync(process.execPath, [cli, flag], {
      env: {}, encoding: "utf8", input: '{"fromMs":1800000000000}', timeout: 10000,
    });
    assert.ifError(result.error);
    assert.equal(result.status, sharedPrivateDisk ? 0 : 1, result.stderr);
    if (sharedPrivateDisk) assert.equal(JSON.parse(result.stdout).ok, true);
    else assert.match(result.stderr, /between -1000000000 and 1000000000/);
  }
});

test("the Lambda forecast is opt-in and only extends a matching hosted comparison", async (t) => {
  const { ctx, call, chooser } = await fixture(t);
  delete ctx.location;
  delete ctx.session;
  delete ctx.permission;
  assert.match(chooser.description, /Only on request.*lambda_forecast.*AWS Lambda/);
  assert.match(chooser.input.properties.exampleFor.description,
    /lambda_forecast needs compare_hosted, standalone_typescript, small and non_sensitive/);
  const select = async input => (await chooser.execute({ ...input, exampleFor: "lambda_forecast" }, call)).content;
  const decision = choose(facts);
  assert.equal(decision.path, "compare_hosted");
  const selected = JSON.parse(await select(facts));
  assert.deepEqual(selected, { ...decision, example: lambdaForecast });
  assert.match(selected.example.existingJob, /GET .*Never POST again/);
  for (const change of [
    { existingQueueMeetsDeadline: true }, { mayRunInRequest: true }, { mayRunInBrowser: true },
    { sharedPrivateDisk: true }, { calculation: "other" }, { jobSize: "large" },
    { jobSize: "unknown" }, { data: "sensitive" }, { data: "unknown" },
  ]) {
    const input = { ...facts, ...change };
    assert.equal(await select(input), JSON.stringify(choose(input)));
  }
  assert.equal((await chooser.execute(facts, call)).content, JSON.stringify(decision));
  const general = await chooser.execute({ ...facts, includeExample: true }, call);
  assert.doesNotMatch(general.content, /lambda-forecast|AWS Lambda/);
});

test("the approved Fastify trial requires an explicit local fit and never selects a monthly plan", async (t) => {
  const { ctx, call, chooser } = await fixture(t);
  delete ctx.location;
  delete ctx.session;
  delete ctx.permission;
  const local = { ...facts, sharedPrivateDisk: true };
  const select = async input => (await chooser.execute({ ...input, exampleFor: "fastify_approved" }, call)).content;
  const { path, nextCheck, guide, example } = JSON.parse(await select(local));
  assert.equal(path, "local_worker");
  assert.match(nextCheck, /recovery only/);
  assert.equal(guide, "https://github.com/primitivesystemsdev/examples/blob/main/examples/fastify-report/README.md#save-an-approved-build-report");
  assert.equal(Object.keys(example)[0], "recovery");
  assert.match(example.recovery, /Skip setup.*Do not save again.*original app.*node approved\.mjs check/);
  assert.match(example.before, /Ask before.*first-worker@0\.77\.0/);
  assert.match(example.save, /node approved\.mjs save once/);
  assert.match(example.pending, /permission and no active worker.*work-checked build-1 < sizes\.json/);
  assert.match(example.check, /deltaBytes 800/);
  for (const change of [
    { existingQueueMeetsDeadline: true }, { mayRunInRequest: true }, { mayRunInBrowser: true },
    { jobSize: "large" }, { jobSize: "unknown" }, { data: "unknown" }, { data: "sensitive" },
    { calculation: "other" }, { sharedPrivateDisk: false }, { sharedPrivateDisk: false, calculation: "other" },
  ]) {
    const other = { ...local, ...change };
    assert.equal(await select(other), JSON.stringify(choose(other)));
  }
  assert.equal((await chooser.execute(local, call)).content, JSON.stringify(choose(local)));
});

test("offers only a fitted Next.js plan for an eligible monthly report", async (t) => {
  const { ctx, call, chooser } = await fixture(t);
  delete ctx.location;
  delete ctx.session;
  delete ctx.permission;
  const monthly = { ...facts, calculation: "other", jobSize: "unknown", data: "sensitive" };
  const select = async (input) =>
    (await chooser.execute({ ...input, exampleFor: "nextjs_monthly" }, call)).content;
  const content = await select(monthly);
  const { path, nextCheck, example } = JSON.parse(content);
  assert.equal(path, "database_queue");
  assert.match(nextCheck, /recovery only.*stop before setup/);
  assert.match(example.recovery, /original route and database.*confirm\(\).*Check report.*Never resubmit/);
  const cli = "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1";
  assert.equal(example.plan, cli + " --plan-next-report");
  assert.deepEqual(example.routes, { PLAN_REPORTS: "/reports", PLAN_API_REPORTS: "/api/reports" });
  assert.match(example.before, /package serving the signed-in page.*Ask before running/);
  assert.match(example.refused, /REFUSED_.*exit 2.*stop.*Do not run setup/);
  assert.match(example.found, /keep the existing worker and skip setup/);
  assert.match(example.missing.before, /example\.plan exits 0.*Worker line says missing.*PLAN_API_REPORTS.*Ask separately/);
  assert.match(example.missing.review, /changed destinations.*reportPath.*Ask before running/);
  assert.match(example.missing.expected, /Stop for approval.*permission on every request/);
  assert.equal(example.missing.setup, cli + " --init --postgres --nextjs --fit-app");
  assert.equal(example.missing.test, "node --test postgres-worker/server/route.test.mjs");
  assert.deepEqual(content.match(/--init/g), ["--init"]);
  assert.doesNotMatch(content, /customQuery|--report |0\.61\.5|--submit|input-check-/);
  assert.equal(await select({ ...monthly, jobSize: "small" }), content);

  for (const other of [
    facts, { ...monthly, existingQueueMeetsDeadline: true }, { ...monthly, mayRunInRequest: true },
    { ...monthly, sharedPrivateDisk: true }, { ...monthly, mayRunInBrowser: true },
    { ...monthly, jobSize: "large" }, { ...monthly, calculation: "standalone_typescript" },
  ]) assert.equal(await select(other), JSON.stringify(choose(other)));
});

test("the optional JSON guidance matches every planner layout and never authorizes setup", async (t) => {
  const { call, chooser } = await fixture(t);
  const input = { ...facts, calculation: "other", exampleFor: "nextjs_monthly" };
  const { example } = JSON.parse((await chooser.execute(input, call)).content);
  const { planJson: guide } = example;
  assert.deepEqual(Object.keys(example), [
    "recovery", "before", "plan", "routes", "refused", "found", "missing", "planJson",
  ]);
  assert.equal(guide.run, "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --plan-next-report --json");
  assert.deepEqual(guide.always, { schemaVersion: 1, stop: true, setupAuthorized: false });
  assert.match(guide.before, /Optional.*example\.recovery.*signed-in page.*Ask before running.*downloading/);
  assert.match(guide.read, /exit code separately.*exactly one JSON object.*never as commands/);
  assert.match(guide.exit0.existing, /Keep the original worker.*Setup is ruled out/);
  assert.match(guide.exit0.missing, /then stop.*Do not continue to example\.missing/);
  assert.match(guide.stop, /any other exit code.*missing, extra, unfamiliar or contradictory.*never authorizes a change/);
  assert.doesNotMatch(JSON.stringify(guide), /--init|--fit-app/);

  const root = await mkdtemp(join(tmpdir(), "next-plan-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const cli = fileURLToPath(new URL("../../examples/first-worker.mjs", import.meta.url));
  const run = (cwd) => {
    const { status, stdout, stderr, error } = spawnSync(process.execPath, [cli, "--plan-next-report", "--json"], {
      cwd, env: {}, encoding: "utf8", timeout: 10000,
    });
    assert.ifError(error);
    assert.equal(stderr, "");
    return { status, plan: JSON.parse(stdout) };
  };
  const filled = (value) => typeof value === "string" && value.length > 0;

  // Compare whole records so a new, missing or renamed planner field fails here.
  const refused = run(root);
  assert.equal(refused.status, 2);
  const { code: refusal, message, recovery: refusedRecovery, ...stopped } = refused.plan;
  assert.match(refusal, /^REFUSED_/);
  assert.ok(filled(message) && filled(refusedRecovery));
  assert.deepEqual(stopped, { ...guide.always, ...guide.exit2.match });

  let count = 0;
  for (const [layout, files] of Object.entries(guide.exit0.layout)) {
    for (const [code, path] of Object.entries(guide.exit0.code)) {
      for (const [workerStatus, step] of Object.entries(guide.exit0.workerStatus)) {
        const cwd = join(root, String(count++));
        await mkdir(join(cwd, layout), { recursive: true });
        await writeFile(join(cwd, "package.json"), "{}");
        if (code === "PLAN_API_REPORTS") {
          await mkdir(join(cwd, layout, "reports"));
          await writeFile(join(cwd, layout, "reports/page.tsx"), "");
        }
        if (workerStatus === "existing") {
          await mkdir(join(cwd, "postgres-worker/server"), { recursive: true });
          await writeFile(join(cwd, "postgres-worker/server/route.mjs"), "");
          await writeFile(join(cwd, "postgres-worker/check-job-input.mjs"), "");
        }
        const { status, plan } = run(cwd);
        assert.equal(status, 0);
        const { recovery, routeImports, review, ...rest } = plan;
        assert.deepEqual(rest, {
          ...guide.always, ...guide.exit0.match, code, layout, workerStatus,
          ...files, ...path, ...step, route: path.route.replace("<layout>", layout),
        });
        assert.ok(filled(recovery));
        for (const list of [routeImports, review]) {
          assert.equal(list.length, code === "PLAN_API_REPORTS" ? 3 : 2);
          assert.ok(list.every(filled));
        }
      }
    }
  }
  assert.equal(count, 8);

  // A grouped reports page keeps its URL. The handler belongs outside the group.
  const grouped = join(root, "grouped");
  const reports = join(grouped, "app/(dashboard)/reports");
  const feed = join(grouped, "app/(marketing)/feed.xml");
  await mkdir(feed, { recursive: true });
  await writeFile(join(feed, "route.ts"), "");
  await mkdir(reports, { recursive: true });
  await writeFile(join(grouped, "package.json"), "{}");
  await writeFile(join(reports, "page.tsx"), "");
  const { status, plan } = run(grouped);
  assert.equal(status, 0);
  assert.equal(plan.code, "PLAN_API_REPORTS");
  assert.equal(plan.reportPath, example.routes.PLAN_API_REPORTS);
  assert.equal(plan.route, "app/api/reports/[[...path]]/route.ts");
  assert.equal(plan.passReportPath, true);
  assert.equal(plan.setupAuthorized, false);
  await writeFile(join(reports, "layout.tsx"), "");
  const unclear = run(grouped);
  assert.equal(unclear.status, 2);
  assert.equal(unclear.plan.code, "REFUSED_UNCERTAIN_ROUTE");
  assert.equal(unclear.plan.nextStep, "REVIEW_BY_HAND");
  assert.equal(unclear.plan.setupAuthorized, false);
});

test("the worker chooser hides invalid input and respects cancellation", async (t) => {
  const { call, chooser } = await fixture(t);
  const { content: invalid } = await chooser.execute({}, call);
  assert.match(invalid, /^Invalid input\./);
  assert.doesNotMatch(invalid, /private|hidden/);
  const { data, ...missing } = facts;
  let selectorReads = 0;
  for (const input of [
    undefined, null, [], "hidden", missing,
    { ...facts, private: "hidden" },
    { ...facts, data: "hidden" },
    { ...facts, mayRunInRequest: "true" },
    { ...missing, get data() { throw new Error("hidden"); } },
    { ...facts, includeExample: "true" },
    { ...facts, exampleFor: "hidden" },
    { ...facts, exampleFor: "lambda_forecast", includeExample: false },
    { ...facts, exampleFor: "lambda_forecast", includeExample: true },
    { ...facts, exampleFor: "lambda_forecast", id: "hidden" },
    { ...facts, exampleFor: "typescript_function", includeExample: false },
    { ...facts, exampleFor: "typescript_function", path: "hidden" },
    { ...facts, exampleFor: "typescript_function", sample: "hidden" },
    { ...facts, exampleFor: "mui_x_csv", includeExample: false },
    { ...facts, exampleFor: "tanstack_table_csv", id: "hidden" },
    { ...facts, exampleFor: "fastapi_csv", includeExample: false },
    { ...facts, exampleFor: "nicegui_invoice", includeExample: true },
    { ...facts, exampleFor: "python_function", includeExample: false },
    { ...facts, exampleFor: "python_function", path: "hidden" },
    { ...facts, exampleFor: "python_function", input: "hidden" },
    { ...facts, exampleFor: "fastapi_csv", key: "hidden" },
    { ...missing, exampleFor: "nicegui_invoice" },
    { ...facts, exampleFor: true },
    { ...facts, exampleFor: "fastify_approved", includeExample: false },
    { ...facts, exampleFor: "fastify_approved", includeExample: true },
    { ...facts, exampleFor: "fastify_approved", id: "hidden" },
    { ...facts, exampleFor: "nextjs_monthly", includeExample: false },
    { ...facts, exampleFor: "nextjs_monthly", includeExample: true },
    { ...facts, exampleFor: "nextjs_monthly", private: "hidden" },
    { ...missing, exampleFor: "nextjs_monthly" },
    Object.defineProperty({ ...facts }, "exampleFor", { value: "nextjs_monthly" }),
    { ...facts, get exampleFor() { selectorReads++; return "nextjs_monthly"; } },
    { ...facts, includeExample: true, private: "hidden" },
    { ...facts, get includeExample() { throw new Error("hidden"); } },
    { ...missing, includeExample: true, get data() { throw new Error("hidden"); } },
  ]) assert.equal((await chooser.execute(input, call)).content, invalid);
  assert.equal(selectorReads, 0);

  const signal = AbortSignal.abort(new Error("stopped"));
  await assert.rejects(chooser.execute(facts, { ...call, signal }), /stopped/);
});

test("the trial guide needs only a step and shows a launch only for explicit review", async () => {
  const tools = new Map();
  const dispose = await plugin.setup({
    tool: { async transform(register) {
      register({ add: tool => tools.set(tool.name, tool) });
      return { dispose: () => tools.clear() };
    } },
  });
  const guide = tools.get("primitive_trial_guide");
  const call = { signal: new AbortController().signal };
  const read = async step => JSON.parse((await guide.execute({ step }, call)).content);
  assert.deepEqual(guide.options, { codemode: false });
  assert.deepEqual(guide.input.required, ["step"]);
  assert.equal(guide.input.additionalProperties, false);
  assert.deepEqual(Object.keys(guide.input.properties), ["step"]);
  const steps = ["unsure", "fresh_csv", "review_csv_launch", "check_csv", "inspect_terminal"];
  assert.deepEqual(guide.input.properties.step.enum, steps);
  for (const step of steps) {
    const text = JSON.stringify(await read(step));
    assert.equal(text.includes("--run-free-sample"), step === "review_csv_launch");
    assert.equal(text.includes("--inspect-trial"), step === "inspect_terminal");
    assert.equal(text.includes("--expect-review"), step === "inspect_terminal");
    if (["unsure", "check_csv"].includes(step)) assert.doesNotMatch(text, /npx|--save-csv/);
  }
  const cli = "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.61.5";
  assert.equal((await read("fresh_csv")).local, cli + " --json");
  const review = await read("review_csv_launch");
  assert.equal(review.forReview, cli + " --run-free-sample");
  assert.match(review.approval, /explicit approval.*automatic retries/);
  assert.match(review.save, /separate write approval/);
  const recovery = await read("check_csv");
  assert.match(recovery.stop, /missing receipt.*unknown/);
  assert.deepEqual(recovery.expected, {
    rows: 200, attempts: [42, 0], replayMatched: true, writes: 1, bytes: 1593,
    costMicroUsd: 0, deletionRequested: true, tokenRevoked: true,
  });
  assert.equal(recovery.stderr, "Saved the verified CSV in the current directory.");
  const trial = await read("inspect_terminal");
  assert.equal(trial.local, 'npx --offline --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.0 --inspect-trial "${records:?}" --expect-review "${reviewSha256:?}"');
  assert.match(trial.review, /original approval notes.*Never copy.*If missing, stop/);
  assert.match(trial.expect, /accepted.*unverified.*Never submit/);
  await dispose();
  assert.equal(tools.size, 0);
});

test("the trial guide rejects extra data, accessors and unsupported steps without echoing input", async (t) => {
  const { guide, call } = await fixture(t);
  let accessed = false;
  const step = "review_csv_launch";
  for (const input of [
    undefined, null, [], {}, "private", { step: "private" }, { step: "constructor" },
    { step: "inspect_terminal", reviewSha256: "private" },
    { step, records: "private" }, { step, [Symbol()]: "private" }, Object.create({ step }),
    { get step() { accessed = true; return step; } },
  ]) {
    const { content } = await guide.execute(input, call);
    assert.equal(content, "Invalid input. Provide only a listed step. If unsure, stop and do not submit.");
  }
  assert.equal(accessed, false);
  const signal = AbortSignal.abort(new Error("stopped"));
  await assert.rejects(guide.execute({ step }, { signal }), /stopped/);
});
