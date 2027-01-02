// Build dist/server.mjs first, then run node --test server.test.mjs
import assert from "node:assert/strict";
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { Client, ProtocolErrorCode } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";

const name = "compare_worker_counts";
const placementName = "choose_worker_placement";
const uri = "ui://primitive-worker-planner/comparison.html";
const server = join(import.meta.dirname, "dist/server.mjs");
const uiSupport = { extensions: { "io.modelcontextprotocol/ui": { mimeTypes: [RESOURCE_MIME_TYPE] } } };

// Expected rows are [late, maxWaitMs, maxTotalMs, lastFinishMs] for 1, 2, ... workers, worked out by hand.
const sample = {
  input: { source: "example", deadlineMs: 60_000, maxWorkers: 4 },
  summary: { count: 6, lateEvenWithoutWaiting: 0, firstOnTimeSlots: 3 },
  rows: [[5, 105_000, 120_000, 130_000], [1, 47_000, 62_000, 72_000], [0, 20_000, 45_000, 45_000], [0, 8_000, 45_000, 45_000]],
};
const job = { arrivalMs: 0, runMs: 1_000 };
const burst = { // With 2 workers, the last jobs finish exactly on the deadline.
  input: { source: "timings", deadlineMs: 2_000, maxWorkers: 4, jobs: [job, job, job, job] },
  summary: { count: 4, lateEvenWithoutWaiting: 0, firstOnTimeSlots: 2 },
  rows: [[2, 3_000, 4_000, 4_000], [0, 1_000, 2_000, 2_000], [0, 1_000, 2_000, 2_000], [0, 0, 1_000, 1_000]],
};
const impossible = { // The first job alone exceeds the deadline.
  input: { source: "timings", deadlineMs: 4_000, maxWorkers: 2, jobs: [{ arrivalMs: 0, runMs: 5_000 }, { arrivalMs: 0, runMs: 1_237 }] },
  summary: { count: 2, lateEvenWithoutWaiting: 1, firstOnTimeSlots: null },
  rows: [[2, 5_000, 6_237, 6_237], [1, 0, 5_000, 5_000]],
};

async function session(capabilities, use, entry = server) {
  const client = new Client(
    { name: "worker-planner-test", version: "1.0.0" },
    { capabilities, versionNegotiation: { mode: { pin: "2026-07-28" } } },
  );
  try {
    await client.connect(new StdioClientTransport({ command: process.execPath, args: [entry], cwd: tmpdir() }));
    await use(client);
  } finally {
    await client.close();
  }
}

async function expectPlan(client, { input, summary, rows }) {
  const result = await client.callTool({ name, arguments: input });
  assert.ok(!result.isError);
  assert.deepEqual(result.content.map(item => item.type), ["text"]);
  const { text } = result.content[0];
  assert.ok(text.trim());
  assert.doesNotMatch(text, /arrivalMs|runMs/);

  // Exact keys, so raw jobs or a schedule cannot slip in.
  const { comparisons, ...rest } = result.structuredContent;
  const { source, deadlineMs, maxWorkers } = input;
  assert.deepEqual(rest, { source, deadlineMs, maxWorkers, ...summary });
  const exact = comparisons.map(({ p95WaitMs, p95TotalMs, ...row }) => {
    for (const [p95, max] of [[p95WaitMs, row.maxWaitMs], [p95TotalMs, row.maxTotalMs]]) {
      assert.ok(Number.isSafeInteger(p95) && p95 >= 0 && p95 <= max);
    }
    return row;
  });
  assert.deepEqual(exact, rows.map(([late, maxWaitMs, maxTotalMs, lastFinishMs], i) =>
    ({ slots: i + 1, late, maxWaitMs, maxTotalMs, lastFinishMs })));
  return text;
}

async function expectRefused(client, input, tool = name) {
  const result = await client.callTool({ name: tool, arguments: input });
  const label = JSON.stringify(input).slice(0, 120);
  assert.equal(result.isError, true, label);
  assert.equal(result.structuredContent, undefined, label);
}

test("a UI client gets both tools, one offline view and independent results", { timeout: 30_000 }, () =>
  session(uiSupport, async client => {
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map(tool => tool.name), [name, placementName]);
    const manifest = JSON.parse(readFileSync(join(import.meta.dirname, "dist/manifest.json"), "utf8"));
    assert.deepEqual(manifest, JSON.parse(readFileSync(join(import.meta.dirname, "manifest.json"), "utf8")));
    const info = client.getServerVersion();
    assert.equal(info?.name, manifest.name);
    assert.equal(info?.version, manifest.version);
    assert.deepEqual(manifest.tools.map(tool => tool.name), tools.map(tool => tool.name));
    const { annotations, outputSchema, _meta } = tools[0];
    assert.equal(_meta?.ui?.resourceUri, uri);
    assert.equal(outputSchema?.additionalProperties, false);
    const { readOnlyHint, idempotentHint, destructiveHint, openWorldHint } = annotations;
    assert.deepEqual([readOnlyHint, idempotentHint, destructiveHint, openWorldHint], [true, true, false, false]);

    const { contents } = await client.readResource({ uri });
    assert.equal(contents.length, 1);
    assert.equal(contents[0].uri, uri);
    assert.equal(contents[0].mimeType, RESOURCE_MIME_TYPE);
    assert.deepEqual(contents[0]._meta?.ui?.csp?.connectDomains, []);
    assert.deepEqual(contents[0]._meta?.ui?.csp?.resourceDomains, []);
    assert.match(contents[0].text, /<html/i);

    const first = await expectPlan(client, sample);
    const second = await expectPlan(client, burst);
    const third = await expectPlan(client, impossible);
    assert.equal(new Set([first, second, third]).size, 3);
    assert.doesNotMatch(third, /1[,.]?237/); // This run time is in no aggregate.

    const { input } = burst;
    for (const change of [
      { source: "example" }, { source: "file" }, { jobs: undefined }, { jobs: [] }, { jobs: Array(129).fill(job) },
      { jobs: [{ ...job, arrivalMs: 1 }, job] }, { jobs: [{ ...job, runMs: 0 }] }, { jobs: [{ ...job, id: "a" }] },
      { deadlineMs: 0 }, { deadlineMs: 1.5 }, { deadlineMs: "2000" }, { deadlineMs: 86_400_001 },
      { maxWorkers: 0 }, { maxWorkers: 65 }, { price: 1 },
    ]) await expectRefused(client, { ...input, ...change });

    // Neither other plans nor refused calls change a later answer.
    assert.equal(await expectPlan(client, sample), first);
  }));

test("a client without UI support gets the same plan as text and data", { timeout: 30_000 }, () =>
  session({}, async client => {
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map(tool => tool.name), [name, placementName]);
    await expectRefused(client, {});
    await expectPlan(client, impossible);
    await expectPlan(client, sample);
  }));

const facts = {
  mayRunInRequest: false, existingQueueMeetsDeadline: false, mayRunInBrowser: false, sharedPrivateDisk: false,
  calculation: "standalone_typescript", jobSize: "small", data: "non_sensitive",
};
const notHosted = { calculation: "other", jobSize: "unknown", data: "sensitive" };
const placements = [ // Changes to facts, then the expected path. Several true facts check the order.
  [{ existingQueueMeetsDeadline: true, mayRunInRequest: true, mayRunInBrowser: true, sharedPrivateDisk: true }, "existing_queue"],
  [{ mayRunInRequest: true, mayRunInBrowser: true, sharedPrivateDisk: true }, "inline"],
  [{ mayRunInBrowser: true, sharedPrivateDisk: true }, "browser"],
  [{ sharedPrivateDisk: true }, "local_worker"],
  [{}, "compare_hosted"],
  [notHosted, "database_queue"],
  [{ ...notHosted, existingQueueMeetsDeadline: true }, "existing_queue"],
  [{ ...notHosted, mayRunInRequest: true }, "inline"],
  [{ ...notHosted, mayRunInBrowser: true }, "browser"],
  [{ ...notHosted, sharedPrivateDisk: true }, "local_worker"],
  ...[{ calculation: "other" }, { jobSize: "large" }, { jobSize: "unknown" }, { data: "sensitive" }, { data: "unknown" }]
    .map(change => [change, "database_queue"]),
];

async function expectPlacement(client, input, path) {
  const { isError, content, structuredContent } = await client.callTool({ name: placementName, arguments: input });
  const label = JSON.stringify(input);
  assert.ok(!isError, label);
  assert.deepEqual(content.map(item => item.type), ["text"]);
  const { text } = content[0];
  const { reason, nextCheck, guide } = structuredContent;
  assert.deepEqual(structuredContent, { path, reason, nextCheck, guide }, label);
  for (const value of [reason, nextCheck, guide]) assert.ok(value.trim() && text.includes(value), label);
  assert.match(guide, /^https:\/\/github\.com\/primitivesystemsdev\/examples\/blob\/main\/docs\/first-worker\.md#[a-z0-9-]+$/);
  assert.match(text, /\n/);
  // "inline" and "browser" are also ordinary words, so check only the unmistakable path names.
  assert.doesNotMatch(text, /existing_queue|local_worker|database_queue|compare_hosted/);
  return { content, structuredContent };
}

test("text and UI clients can read five offline guides from the bundle", { timeout: 60_000 }, async t => {
  // Leave the source guides and node_modules behind, as in a standalone install.
  const folder = mkdtempSync(join(tmpdir(), "worker-planner-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  for (const file of ["server.mjs", "comparison.html"]) {
    copyFileSync(join(import.meta.dirname, "dist", file), join(folder, file));
  }
  const names = ["recover", "node", "python", "next", "hosted"];
  for (const capabilities of [{}, uiSupport]) {
    await session(capabilities, async client => {
      const { resources: [chart, ...guides] } = await client.listResources();
      assert.equal(chart.uri, uri);
      assert.deepEqual(guides.map(guide => guide.name), names);
      assert.deepEqual((await client.listResourceTemplates()).resourceTemplates, []);
      for (const [index, stem] of names.entries()) {
        const { title, description } = guides[index];
        assert.ok(title?.trim() && description?.trim(), stem);
        const guideUri = `primitive-worker://guides/${stem}.md`;
        const mimeType = "text/markdown";
        assert.deepEqual(guides[index], { name: stem, uri: guideUri, title, description, mimeType });
        const text = readFileSync(new URL(`../../worker-pilot/agent/${stem}.md`, import.meta.url), "utf8");
        const { contents } = await client.readResource({ uri: guideUri });
        assert.deepEqual(contents, [{ uri: guideUri, mimeType, text }]);
      }
      for (const missing of ["unknown.md", "recover.md?other=1", "../manifest.json"]) {
        await assert.rejects(client.readResource({ uri: `primitive-worker://guides/${missing}` }),
          { code: ProtocolErrorCode.InvalidParams });
      }

      const plan = await expectPlan(client, sample);
      const placement = await expectPlacement(client, facts, "compare_hosted");
      for (const text of [plan, placement.content[0].text]) {
        assert.doesNotMatch(text, /^# |primitive-worker:\/\/guides\//m);
      }
    }, join(folder, "server.mjs"));
  }
});

test("a seven-fact client sees recovery before the approved statement and live query choices", async () => {
  await session({}, async client => {
    const reply = await expectPlacement(client, { ...facts, ...notHosted }, "database_queue");
    assert.match(reply.structuredContent.nextCheck,
      /^If a save is uncertain, skip setup and do not resubmit.*original store and stop.*approved statement.*immutable.*unchanged.*Only if later edits.*live PostgreSQL/);
  });
});

test("placement uses only declared facts and is identical with and without UI support", { timeout: 60_000 }, async () => {
  const seen = [];
  for (const capabilities of [uiSupport, {}]) {
    await session(capabilities, async client => {
      const { tools } = await client.listTools();
      const tool = tools.find(tool => tool.name === placementName);
      assert.deepEqual(tool.annotations,
        { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false });
      assert.doesNotMatch(JSON.stringify(tool._meta ?? {}), /ui/); // No view is attached.
      assert.equal(tool.inputSchema.additionalProperties, false);
      assert.deepEqual(tool.inputSchema.required.toSorted(), Object.keys(facts).toSorted());
      assert.match(tool.description, /slow report or export.*request times out.*tab closes/);
      assert.match(tool.description, /save may have succeeded.*stop and check the original request.*Do not send IDs or payloads/);
      const disk = tool.inputSchema.properties.sharedPrivateDisk.description;
      assert.match(disk, /private directory/);
      assert.match(disk, /both write/);
      assert.match(disk, /persistent local disk/);
      assert.equal(tool.outputSchema?.additionalProperties, false);

      const answers = [];
      for (const [change, path] of placements) {
        answers.push(await expectPlacement(client, { ...facts, ...change }, path));
      }

      const changes = Object.entries(facts).flatMap(([key, value]) =>
        [undefined, null, typeof value === "boolean" ? String(value) : true].map(bad => ({ [key]: bad })));
      for (const change of [
        ...changes, { calculation: "unknown" }, { jobSize: "medium" }, { data: "public" }, { note: "text" },
      ]) await expectRefused(client, { ...facts, ...change }, placementName);

      // Refused calls do not change a later answer.
      assert.deepEqual(await expectPlacement(client, { ...facts, ...placements[0][0] }, placements[0][1]), answers[0]);
      seen.push({ tool, answers });
    });
  }
  assert.deepEqual(seen[0], seen[1]);
});

test("only an explicit request adds a local walkthrough in both response formats", { timeout: 60_000 }, async () => {
  for (const capabilities of [uiSupport, {}]) {
    await session(capabilities, async client => {
      const { tools } = await client.listTools();
      const { inputSchema, outputSchema } = tools.find(tool => tool.name === placementName);
      assert.equal(inputSchema.properties.includeExample.type, "boolean");
      assert.equal(outputSchema.properties.example.additionalProperties, false);
      assert.ok(!outputSchema.required.includes("example"));
      const cli = "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@";
      for (const [change, path] of placements) {
        const input = { ...facts, ...change };
        const plain = await expectPlacement(client, input, path);
        const skipped = await expectPlacement(client, { ...input, includeExample: false }, path);
        assert.deepEqual(skipped, plain);
        const args = { ...input, includeExample: true };
        if (!["local_worker", "compare_hosted", "database_queue"].includes(path)) {
          assert.deepEqual(await expectPlacement(client, args, path), plain);
          continue;
        }
        const reply = await client.callTool({ name: placementName, arguments: args });
        assert.ok(!reply.isError);
        const { example, ...decision } = reply.structuredContent;
        assert.deepEqual(decision, plain.structuredContent);
        assert.deepEqual(reply.content, [{
          type: "text", text: [plain.content[0].text, "", ...Object.values(example)].join("\n"),
        }]);
        assert.match(example.existingJob, /original ID/);
        assert.match(example.before, /permission.*empty private folder/);
        assert.doesNotMatch(reply.content[0].text, /--submit|--deploy|--upload|DATABASE_URL/);
        if (path === "database_queue") {
          assert.match(example.before, /sample orders.*Skip them for your own query/);
          if (input.calculation === "other" && input.jobSize !== "large") {
            assert.match(decision.nextCheck, /original owner, ID and input.*read-only TypeScript query.*newer rows.*64 KiB/);
          }
          assert.equal(example.setup, cli + "0.52.0 --init --postgres");
          assert.equal(example.test, "node --test postgres-worker/server/route.test.mjs");
          assert.match(example.limits, /does not save a job/);
          assert.ok(example.next.includes("postgres-worker/server/"));
          for (const key of ["save", "run", "stage", "compare"]) assert.ok(!(key in example));
          continue;
        }
        assert.equal(example.setup, cli + "0.64.0 --init --forecast");
        for (const [key, action] of Object.entries({
          save: "request", confirm: "confirm", run: "work-checked", result: "result-checked",
        })) {
          assert.equal(example[key], "node forecast-worker/first-job/worker.mjs " + action +
            " demo-1 < forecast-worker/sample.json");
        }
        assert.match(example.pending, /If succeeded, skip work-checked/);
        assert.match(example.reopen, /forecast-worker\/.*different queue/);
        assert.match(example.pending, /confirm again even if work-checked fails/);
        assert.match(example.expected, /623 stockouts/);
        if (path === "compare_hosted") {
          assert.equal(example.stage, "(cd ./forecast-worker && " + cli +
            "0.64.0 --stage-job demo-1 measure review < sample.json)");
          assert.equal(example.compare, cli +
            "0.64.0 --compare-job forecast-worker/review < forecast-worker/sample.json");
          assert.match(example.beforeStage, /already exists or if staging fails/);
          assert.match(example.match, /matchesSavedResult true/);
        } else {
          assert.ok(!("stage" in example || "compare" in example));
        }
      }
      for (const includeExample of [null, 1, "true", { setup: "other" }]) {
        await expectRefused(client, { ...facts, includeExample }, placementName);
      }
      await expectRefused(client, { ...facts, includeExample: true, example: {} }, placementName);
      await expectPlacement(client, facts, "compare_hosted");
    });
  }
});

test("a monthly Next.js opt-in offers only the planner, after recovery, on a fitting database path", { timeout: 60_000 }, async () => {
  const exampleFor = "nextjs_monthly";
  const plan = "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --plan-next-report --json";
  for (const capabilities of [uiSupport, {}]) {
    await session(capabilities, async client => {
      const { tools } = await client.listTools();
      const { inputSchema, outputSchema } = tools.find(tool => tool.name === placementName);
      const selector = inputSchema.properties.exampleFor;
      assert.deepEqual(selector.enum, [exampleFor, "sveltekit_latency", "fastify_approved", "postgres_bills", "fastapi_csv", "nicegui_invoice", "lambda_forecast", "typescript_function", "python_function", "typescript_setup"]);
      assert.equal(outputSchema.properties.nextReport.additionalProperties, false);
      assert.ok(!outputSchema.required.includes("nextReport"));

      const request = { ...facts, ...notHosted, exampleFor };
      for (const includeExample of [false, true]) {
        await expectRefused(client, { ...request, includeExample }, placementName);
      }
      for (const bad of ["other", true, null, { id: "demo" }]) {
        await expectRefused(client, { ...request, exampleFor: bad }, placementName);
      }
      await expectRefused(client, { ...request, id: "demo" }, placementName);

      for (const [change, path] of [...placements, [{ ...notHosted, jobSize: "large" }, "database_queue"]]) {
        const input = { ...facts, ...change };
        const plain = await expectPlacement(client, input, path);
        const args = { ...input, exampleFor };
        if (path !== "database_queue" || input.calculation !== "other" || input.jobSize === "large") {
          assert.deepEqual(await expectPlacement(client, args, path), plain);
          continue;
        }
        const reply = await client.callTool({ name: placementName, arguments: args });
        assert.ok(!reply.isError);
        const { nextReport, nextCheck, ...rest } = reply.structuredContent;
        assert.deepEqual({ ...rest, nextCheck: plain.structuredContent.nextCheck }, plain.structuredContent);
        assert.match(nextCheck, /recovery.*stop before setup/);
        assert.match(nextReport.recovery, /same account.*orderReport\(id, month\)\.confirm\(\).*unchecked/);
        assert.equal(nextReport.plan, plan);
        assert.match(nextReport.before, /existing postgres-worker.*skip setup.*signed-in page/);
        assert.match(nextReport.refused, /schemaVersion 1.*stop true.*setupAuthorized false/);
        assert.match(nextReport.refused, /exit 2.*ok false.*REFUSED_.*REVIEW_BY_HAND.*workerStatus unknown.*stop/);
        assert.match(nextReport.found, /Exit 0.*REVIEW_EXISTING_WORKER.*workerStatus existing.*Skip setup/);
        assert.match(nextReport.missing, /exit 0.*ok true.*REVIEW_BEFORE_SETUP.*workerStatus missing.*Ask separately/);
        assert.match(nextReport.missing, /PLAN_REPORTS uses \/reports.*PLAN_API_REPORTS.*\/api\/reports/);
        assert.ok(nextReport.missing.includes("app/(dashboard)/reports/page.tsx alongside app/(marketing)/feed.xml/route.ts, expect PLAN_API_REPORTS"));
        assert.ok(nextReport.missing.endsWith("/examples/first-worker-package/README.md#add-a-background-worker-to-nextjs"));
        const text = [rest.reason, nextCheck, rest.guide, "", ...Object.values(nextReport)].join("\n");
        assert.deepEqual(reply.content, [{ type: "text", text }]);
        assert.ok(text.indexOf(nextReport.recovery) < text.indexOf(plan));
        assert.equal(text.split("npx ").length, 2);
        assert.doesNotMatch(text, /--init|--submit|--deploy|--upload|DATABASE_URL|saveOnce/);
      }
    });
  }
});

test("only an explicit, fitting PostgreSQL bills request gets the saved trial", { timeout: 60_000 }, async () => {
  const exampleFor = "postgres_bills";
  const input = { ...facts, calculation: "other" };
  for (const capabilities of [uiSupport, {}]) {
    await session(capabilities, async client => {
      const args = { ...input, exampleFor };
      for (const extra of [{ includeExample: false }, { includeExample: true }, { owner: "alice" }]) {
        await expectRefused(client, { ...args, ...extra }, placementName);
      }
      const reply = await client.callTool({ name: placementName, arguments: args });
      assert.ok(!reply.isError);
      const { example, path, reason, nextCheck, guide } = reply.structuredContent;
      assert.equal(path, "database_queue");
      assert.match(nextCheck, /check the original request and stop/);
      assert.match(example.existingJob, /Skip setup.*node installed\.mjs confirm.*original saved-bills/);
      assert.match(example.before, /ask permission.*empty private folder/);
      assert.match(example.review, /saved-bills\.zip.*releases\/tag\/saved-bills-8430bb14 .*36649b7189defec49ca263d57c135687bb0d6d735d507f70f2ee0be7d8003d56/);
      assert.equal(example.setup, "npm ci --workspaces=false --ignore-scripts --no-audit --no-fund");
      assert.equal(example.save, "node installed.mjs start");
      assert.equal(example.confirm, "node installed.mjs confirm");
      assert.match(example.pending, /pending with now=2.*approval/);
      assert.equal(example.run, "node installed.mjs work");
      assert.match(example.limits, /single-user PGlite.*same PostgreSQL primary/);
      const text = [reason, nextCheck, guide, "", ...Object.values(example)].join("\n");
      assert.deepEqual(reply.content, [{ type: "text", text }]);
      assert.ok(text.indexOf(example.confirm) < text.indexOf(example.setup));
      assert.ok(text.indexOf(example.pending) < text.indexOf(example.run));

      for (const [change, other] of [
        [{ existingQueueMeetsDeadline: true }, "existing_queue"], [{ sharedPrivateDisk: true }, "local_worker"],
        [{ mayRunInRequest: true }, "inline"], [{ mayRunInBrowser: true }, "browser"],
        [{ calculation: "standalone_typescript" }, "compare_hosted"],
        ...[{ data: "sensitive" }, { data: "unknown" }, { jobSize: "unknown" }, { jobSize: "large" }]
          .map(change => [change, "database_queue"]),
      ]) {
        const outside = { ...input, ...change };
        assert.deepEqual(await expectPlacement(client, { ...outside, exampleFor }, other),
          await expectPlacement(client, outside, other));
      }
    });
  }
});

test("Python opt-ins add a recovery-first example only on their own path", { timeout: 60_000 }, async () => {
  const cases = [
    [{}, "database_queue"], [{ sharedPrivateDisk: true }, "local_worker"], [{ mayRunInBrowser: true }, "browser"],
    [{ mayRunInRequest: true }, "inline"], [{ existingQueueMeetsDeadline: true }, "existing_queue"],
  ].flatMap(([change, path]) => ["standalone_typescript", "other"].flatMap(calculation =>
    ["small", "large", "unknown"].flatMap(jobSize => ["non_sensitive", "sensitive", "unknown"].map(data => {
      const hosted = path === "database_queue" && calculation === "standalone_typescript" && jobSize === "small" && data === "non_sensitive";
      return [{ ...facts, ...change, calculation, jobSize, data }, hosted ? "compare_hosted" : path];
    }))));
  const selectors = {
    fastapi_csv: { matches: 9, fits: (input, path) => path === "database_queue" && input.calculation === "other" },
    nicegui_invoice: { matches: 3, fits: (input, path) => path === "local_worker" && input.calculation === "other" && input.jobSize === "small" },
    python_function: { matches: 1, fits: (input, path) => path === "local_worker" && input.calculation === "other" &&
      input.jobSize === "small" && input.data === "non_sensitive" },
  };
  for (const capabilities of [uiSupport, {}]) {
    await session(capabilities, async client => {
      const found = { fastapi_csv: [], nicegui_invoice: [], python_function: [] };
      for (const [input, path] of cases) {
        const plain = await expectPlacement(client, input, path);
        for (const [exampleFor, { fits }] of Object.entries(selectors)) {
          const args = { ...input, exampleFor };
          if (!fits(input, path)) {
            assert.deepEqual(await expectPlacement(client, args, path), plain);
            continue;
          }
          const reply = await client.callTool({ name: placementName, arguments: args });
          assert.ok(!reply.isError);
          const { example, nextCheck, ...decision } = reply.structuredContent;
          const { reason, guide } = plain.structuredContent;
          assert.deepEqual(decision, { path, reason, guide });
          assert.deepEqual(reply.content, [{
            type: "text", text: [reason, nextCheck, guide, "", ...Object.values(example)].join("\n"),
          }]);
          assert.equal(Object.keys(example)[0], "existingJob");
          assert.match(nextCheck, /^If a save is uncertain.*and stop\. For a new synthetic trial, get approval/);
          assert.match(example.before, /ask permission/);
          found[exampleFor].push({ example, nextCheck });
        }
      }
      for (const [exampleFor, { matches }] of Object.entries(selectors)) {
        assert.equal(found[exampleFor].length, matches);
        for (const reply of found[exampleFor]) assert.deepEqual(reply, found[exampleFor][0]);
        const args = { ...facts, calculation: "other", sharedPrivateDisk: exampleFor !== "fastapi_csv", exampleFor };
        for (const includeExample of [false, true]) {
          const refused = await client.callTool({ name: placementName, arguments: { ...args, includeExample } });
          assert.equal(refused.isError, true);
          assert.equal(refused.structuredContent, undefined);
          assert.equal(refused.content[0].text, "Provide either exampleFor or includeExample, never both.");
        }
        for (const extra of [
          { id: "daily-1" }, { owner: "north" }, { rows: [] }, { example: {} }, { exampleFor: `${exampleFor}_v2` },
          { file: "calculation.py" }, { path: "/tmp" }, { code: "pass" }, { input: {} }, { apiKey: "demo" },
        ]) {
          await expectRefused(client, { ...args, ...extra }, placementName);
        }
      }

      const { example: csv, nextCheck: csvCheck } = found.fastapi_csv[0];
      const csvText = Object.values(csv).join("\n");
      const pinned = /^https:\/\/github\.com\/primitivesystemsdev\/examples\/blob\/5271473f691507f1d05b9ce0a156b50e9afcb824\/python\/postgres_reports\/readings\//;
      assert.deepEqual(csvText.match(/https:\S+/g).map(link => link.replace(pinned, "")),
        ["RAILWAY.md#check-pickup-locally", "test_live_service.py", "RAILWAY.md#make-a-worker-directory"]);
      assert.match(csvCheck, /test_build_expire_and_stop passed without a skip/);
      assert.match(csv.existingJob, /never POST again.*original owner.*exact original ID.*Stop on an error, mismatch or 404/);
      assert.match(csv.setup, /TEST_REPORT_DSN.*disposable PostgreSQL.*With approval/);
      assert.equal(csv.test, "uv run --isolated --no-project --with fastapi==0.168.3 --with httpx==0.29.0 " +
        "--with 'psycopg[binary]==3.3.11' python -EB -m unittest -v postgres_reports.readings.test_live_service");
      assert.match(csv.expected, /skipped test verifies nothing.*1,001 rows/);
      assert.match(csv.limits, /synthetic data only.*200,000 rows.*24 hours/);
      assert.match(csv.next, /^Optional.*deploying the service needs separate approval/);
      assert.doesNotMatch(csvText, /readings\.service|railway up|ZIP|(?<!TEST_)REPORT_DSN/i);

      const { example: invoice, nextCheck: invoiceCheck } = found.nicegui_invoice[0];
      const invoiceText = Object.values(invoice).join("\n");
      assert.match(invoiceCheck, /Check again.*North's request once.*two invoices/);
      assert.match(invoice.existingJob, /do not save again.*original matches\.db.*match-125.*Stop on an error/);
      assert.equal(invoice.confirm, ".venv/bin/python invoice.py serve matches.db north");
      assert.match(invoice.review, /checksum from https:\/\/github\.com\/primitivesystemsdev\/examples\/releases\/tag\/nicegui-invoice-69663cf1 .*verify.*before extracting/);
      assert.equal(invoice.setup, "[ ! -e matches.db ] && uv sync --locked --no-build --python 3.14 && .venv/bin/python invoice.py init matches.db");
      assert.match(invoice.pending, /Skip the worker if the answer is saved.*Only if pending, with approval and no active worker/);
      assert.equal(invoice.run, ".venv/bin/python invoice.py work matches.db north");
      assert.match(invoice.expected, /two invoices.*7,125,50 75 35,2/);
      assert.match(invoice.next, /south.*No saved request.*three invoices.*North should still show two/);
      assert.match(invoice.limits, /synthetic data.*loopback.*run twice/);
      assert.doesNotMatch(invoiceText, /git clone|checkout|\/blob\//);
      const order = [invoice.confirm, invoice.setup, invoice.save, invoice.pending, invoice.run].map(step => invoiceText.indexOf(step));
      assert.deepEqual(order, order.toSorted((a, b) => a - b));

      const { example: python, nextCheck: pythonCheck } = found.python_function[0];
      const pythonText = Object.values(python).join("\n");
      assert.match(pythonCheck, /read-only check.*before any download, install, file read or code run.*before wiring FastAPI/);
      assert.deepEqual(Object.keys(python),
        ["existingJob", "confirm", "before", "review", "setup", "test", "next", "run", "expected", "limits"]);
      assert.match(python.existingJob, /Do not run it again.*only the check below and stop.*never imports.*outcome is unknown.*Never send paths, code, input or credentials/);
      assert.match(python.existingJob, /original trial\.py.*extracted.*checkout.*original absolute paths/);
      assert.equal(python.confirm, 'python3 -ISB trial.py check "${module:?}" "${case_file:?}" "${trial:?}"');
      assert.match(python.before, /ask permission before downloading, installing, reading local files or running any code/);
      assert.deepEqual(pythonText.match(/https:\S+/g), [
        "https://github.com/primitivesystemsdev/examples/blob/ac1ce79f401b0971e35b54628e790f27b541ac34/python/own_calculation/README.md#start-with-the-source-zip",
        "https://primitivesystemsdev.github.io/examples/trials/e458b07f4e7c/python-calculation-trial.zip",
      ]);
      assert.equal(python.setup, String.raw`printf '%s  %s\n' 'e458b07f4e7c566346feae36a3af7cbdaecb4ab89567d66fd150190e8aaa477f' python-calculation-trial.zip |
  shasum -a 256 -c - &&
  mkdir -m 700 calculation-lab &&
  python3 -ISB -m zipfile -e python-calculation-trial.zip calculation-lab &&
  cd ./calculation-lab/python-calculation-trial`);
      assert.equal(python.test, "python3 -EsB -m unittest -v report_jobs.test_jobs");
      assert.match(python.next, /all eight tests pass.*synthetic JSON case with only input and expected.*separate approval to run the module/);
      assert.equal(python.run, 'python3 -IB trial.py run "${module:?}" "${case_file:?}" "${trial:?}"');
      assert.match(python.expected, /Run once.*lost reply.*only the check above/);
      assert.match(python.limits, /local trial.*Wiring FastAPI needs separate approval/);
      assert.doesNotMatch(pythonText, /npx |--submit|--deploy|--upload|API_KEY|hosted/i);
    });
  }
});

test("Fastify approved reports require an explicit local fit and recover before saving", { timeout: 60_000 }, async () => {
  const exampleFor = "fastify_approved";
  const local = { ...facts, sharedPrivateDisk: true };
  for (const capabilities of [uiSupport, {}]) {
    await session(capabilities, async client => {
      const { tools } = await client.listTools();
      const tool = tools.find(tool => tool.name === placementName);
      assert.match(tool.description, /Fastify/);
      assert.equal(tool.outputSchema.properties.fastifyReport.additionalProperties, false);
      assert.ok(!tool.outputSchema.required.includes("fastifyReport"));
      const args = { ...local, exampleFor };
      for (const extra of [{ includeExample: false }, { includeExample: true }, { id: "build-1" }]) {
        await expectRefused(client, { ...args, ...extra }, placementName);
      }

      const reply = await client.callTool({ name: placementName, arguments: args });
      assert.ok(!reply.isError);
      const { fastifyReport: report, reason, nextCheck, guide, path } = reply.structuredContent;
      assert.equal(path, "local_worker");
      assert.match(nextCheck, /check.*stop/i);
      assert.equal(Object.keys(report)[0], "existingJob");
      assert.match(report.existingJob, /skip setup.*never save again.*original app/);
      assert.equal(report.check, "node approved.mjs check");
      assert.ok(report.review.includes("https://github.com/primitivesystemsdev/examples/releases/tag/approved-build-ee2c25ce"));
      assert.match(report.before, /ask permission.*first-worker@0\.77\.0.*first-worker\/fastify/);
      assert.equal(report.guide, "https://github.com/primitivesystemsdev/examples/blob/main/examples/fastify-report/README.md#save-an-approved-build-report");
      assert.equal(report.save, "node approved.mjs save");
      assert.match(report.pending, /Skip pickup if succeeded.*pending.*approval.*no active worker/);
      assert.equal(report.run, "node first-job/worker.mjs work-checked build-1 < sizes.json");
      assert.match(report.expected, /deltaBytes 800.*other_viewer_denied.*revoked_during_read_denied/);
      const text = [reason, nextCheck, guide, "", ...Object.values(report)].join("\n");
      assert.deepEqual(reply.content, [{ type: "text", text }]);
      assert.ok(text.indexOf(report.check) < text.indexOf(report.before) && text.indexOf(report.before) < text.indexOf(report.save));
      assert.doesNotMatch(text, /--init|--deploy|--submit|--upload/);

      for (const [change, other] of placements) {
        if (other === "local_worker") continue;
        const input = { ...facts, ...change };
        assert.deepEqual(await expectPlacement(client, { ...input, exampleFor }, other),
          await expectPlacement(client, input, other));
      }
      const plain = await expectPlacement(client, local, "local_worker");
      assert.equal(guide, plain.structuredContent.guide);
      for (const change of [{ calculation: "other" }, { data: "unknown" }, { data: "sensitive" },
        { jobSize: "large" }, { jobSize: "unknown" }]) {
        assert.deepEqual(await expectPlacement(client, { ...args, ...change }, "local_worker"), plain);
      }
    });
  }
});

test("a Lambda forecast opt-in adds the offline trial only to an unchanged hosted choice", { timeout: 60_000 }, async () => {
  const exampleFor = "lambda_forecast";
  const zip = "https://github.com/primitivesystemsdev/examples/releases/download/lambda-forecast-f91d82dc/lambda-forecast.zip";
  const sha = "ee94d211a4cff3eb3eceb2d15636f1b58abf35789eff95734920e4994bc3c314";
  const readme = "https://github.com/primitivesystemsdev/examples/blob/f91d82dc49c53a02f836486612ca219be9c599cc/examples/lambda-forecast/README.md";
  const labels = [{ calculation: "other" }, { jobSize: "large" }, { jobSize: "unknown" }, { data: "sensitive" }, { data: "unknown" }];
  const nearMisses = [ // One flag away from the hosted choice, then one flag and one label away.
    [{ existingQueueMeetsDeadline: true }, "existing_queue"], [{ mayRunInRequest: true }, "inline"],
    [{ mayRunInBrowser: true }, "browser"], [{ sharedPrivateDisk: true }, "local_worker"],
  ].flatMap(([change, path]) => [{}, ...labels].map(label => [{ ...change, ...label }, path]));
  for (const capabilities of [uiSupport, {}]) {
    await session(capabilities, async client => {
      const args = { ...facts, exampleFor };
      for (const change of [{}, ...nearMisses.map(([change]) => change), ...labels]) {
        for (const includeExample of [false, true]) {
          const refused = await client.callTool({ name: placementName, arguments: { ...args, ...change, includeExample } });
          assert.equal(refused.isError, true);
          assert.equal(refused.structuredContent, undefined);
          assert.deepEqual(refused.content, [{ type: "text", text: "Provide either exampleFor or includeExample, never both." }]);
        }
      }
      for (const extra of [{ id: "spring" }, { owner: "shop" }, { example: {} }, { exampleFor: "lambda_forecast_v2" }]) {
        await expectRefused(client, { ...args, ...extra }, placementName);
      }

      // placements covers one label away, which selects database_queue.
      for (const [change, path] of [...placements, ...nearMisses]) {
        if (path === "compare_hosted") continue;
        const input = { ...facts, ...change };
        const reply = await expectPlacement(client, { ...input, exampleFor }, path);
        assert.deepEqual(reply, await expectPlacement(client, input, path));
        assert.doesNotMatch(JSON.stringify(reply), /lambda|ee94d211|f91d82dc|379/i);
      }

      const plain = await expectPlacement(client, facts, "compare_hosted");
      const reply = await client.callTool({ name: placementName, arguments: args });
      assert.ok(!reply.isError);
      const { example, ...decision } = reply.structuredContent;
      assert.deepEqual(decision, plain.structuredContent);
      assert.deepEqual(reply.content, [{
        type: "text", text: [example.existingJob, "", plain.content[0].text, "", ...Object.values(example).slice(1)].join("\n"),
      }]);
      assert.deepEqual(Object.keys(example), ["existingJob", "before", "review", "setup", "test", "expected", "limits"]);
      assert.match(example.existingJob, /before anything else.*only GET \/reports\/\{id\}.*original authorized app\. Never POST again/);
      assert.match(example.before, /ask permission before downloading/);
      const steps = [zip, sha, "before extracting", "new private folder", "package-lock.json before installing", readme]
        .map(step => example.review.indexOf(step));
      assert.ok(!steps.includes(-1));
      assert.deepEqual(steps, steps.toSorted((a, b) => a - b));
      const exampleText = Object.values(example).join("\n");
      assert.deepEqual(exampleText.match(/https:\S+/g), [zip, readme]);
      assert.match(example.review, /both commands below from lambda-forecast\//);
      assert.equal(example.setup, "npm ci --ignore-scripts --no-audit --no-fund --no-workspaces");
      assert.equal(example.test, "node --test --test-concurrency=1 examples/lambda-forecast/*.test.mjs");
      assert.match(example.expected, /14 tests to pass offline.*one read recovers 379 stockouts.*run ID is missing.*409 unknown/);
      assert.match(example.limits, /no AWS or service credentials and deploy nothing.*does not prove a live API.*Hosting is not part.*separate approval/);
      assert.doesNotMatch(exampleText, /npx |--submit|--deploy|--upload|package\.mjs|API_KEY/);
    });
  }
});

test("a TypeScript function opt-in adds a check-first list only to a fitting local or hosted choice", { timeout: 60_000 }, async () => {
  const exampleFor = "typescript_function";
  const cli = "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.82.1 ";
  const tryFunction = cli + "--try-function './src/report.mts#buildReport'";
  const labels = [{}, { calculation: "other" }, { jobSize: "large" }, { jobSize: "unknown" }, { data: "sensitive" }, { data: "unknown" }];
  const misfits = [
    [{ existingQueueMeetsDeadline: true }, "existing_queue"], [{ mayRunInRequest: true }, "inline"],
    [{ mayRunInBrowser: true }, "browser"], [{ sharedPrivateDisk: true }, "local_worker"],
  ].flatMap(([change, path]) => labels.map(label => [{ ...change, ...label }, path]));
  for (const capabilities of [uiSupport, {}]) {
    await session(capabilities, async client => {
      const { tools } = await client.listTools();
      const { inputSchema } = tools.find(tool => tool.name === placementName);
      assert.match(inputSchema.properties.exampleFor.description,
        /typescript_function is [^.]*\. Adds example only for local_worker or compare_hosted with standalone_typescript, small and non_sensitive\./);

      const args = { ...facts, exampleFor };
      const local = { ...facts, sharedPrivateDisk: true };
      for (const change of [{}, { data: "sensitive" }, { sharedPrivateDisk: true }, { sharedPrivateDisk: true, data: "sensitive" }]) {
        for (const includeExample of [false, true]) {
          const refused = await client.callTool({ name: placementName, arguments: { ...args, ...change, includeExample } });
          assert.equal(refused.isError, true);
          assert.equal(refused.structuredContent, undefined);
          assert.deepEqual(refused.content, [{ type: "text", text: "Provide either exampleFor or includeExample, never both." }]);
        }
      }
      for (const extra of [
        { id: "demo" }, { file: "./src/report.mts" }, { code: "export {}" }, { input: {} }, { apiKey: "demo" }, { example: {} },
        { data: undefined }, { jobSize: undefined }, { exampleFor: null }, { exampleFor: true }, { exampleFor: "typescript_function_v2" },
      ]) {
        await expectRefused(client, { ...args, ...extra }, placementName);
        await expectRefused(client, { ...local, exampleFor, ...extra }, placementName);
      }

      // Every other choice ignores the option. placements covers unsuitable labels on the database path.
      for (const [change, path] of [...placements, ...misfits]) {
        const input = { ...facts, ...change };
        const fitsLocal = path === "local_worker" && input.calculation === "standalone_typescript" &&
          input.jobSize === "small" && input.data === "non_sensitive";
        if (path === "compare_hosted" || fitsLocal) continue;
        assert.deepEqual(await expectPlacement(client, { ...input, exampleFor }, path), await expectPlacement(client, input, path));
      }

      // expectPlacement also proves that omitting the option adds no example.
      const plain = await expectPlacement(client, facts, "compare_hosted");
      const reply = await client.callTool({ name: placementName, arguments: args });
      assert.ok(!reply.isError);
      const { example, nextCheck, ...decision } = reply.structuredContent;
      const { path, reason, guide } = plain.structuredContent;
      assert.deepEqual(decision, { path, reason, guide });
      assert.match(nextCheck, /^If a submission is uncertain, check the original request and stop\..*before running any code/);
      assert.deepEqual(Object.keys(example), [
        "existingJob", "before", "setup", "checkInput", "inputResult", "checkFunction", "functionResult", "review", "run", "expected", "limits",
      ]);
      const text = [example.existingJob, "", reason, nextCheck, guide, "", ...Object.values(example).slice(1)].join("\n");
      assert.deepEqual(reply.content, [{ type: "text", text }]);

      assert.match(example.existingJob, /Stop and skip every step.*original owner.*read-only.*original app.*original ID.*Do not submit again.*Never send IDs, files, code/);
      assert.match(example.before, /private app package.*Ask permission to download.*npm 11 and Node 24\.24\+ on 24\.x or 26\.15\.1\+ on 26\.x/);
      assert.match(example.before, /development machine.*--run-trusted.*package directory must be writable/);
      assert.match(example.setup, /only illustrations.*real local paths.*synthetic, non-sensitive input you know.*correct answer/);
      assert.equal(example.checkInput, cli + "--check-stage-input < sample.json");
      assert.match(example.inputResult, /ok true.*cannot check.*any failure, stop.*--check-input.*item 1.*unwrapped/);
      assert.equal(example.checkFunction, tryFunction + " < sample.json");
      assert.match(example.functionResult, /never loads or runs your code.*cannot check that the export exists.*Stop on any error/);
      assert.match(example.review, /all its imports.*side effects.*Stop.*separate explicit approval.*top-level code.*with your permissions.*temporary local queue/);
      assert.equal(example.run, tryFunction + " --run-trusted --timeout-ms 120000 < sample.json");
      assert.match(example.expected, /same unchanged synthetic input.*after succeeded.*answer you wrote down, then stop.*Never use try-1/);
      assert.match(example.limits, /no worker setup, saved job, staging, upload, network job, account or spending/);
      assert.equal(text.split("npx ").length, 4);
      assert.doesNotMatch(text, /--init|--stage-job|--compare-job|--run-free-sample|--submit|--deploy|--upload|API_KEY/);

      // A shared disk needs local JSON checks, even when the sample would not stage.
      const plainLocal = await expectPlacement(client, local, "local_worker");
      const localReply = await client.callTool({ name: placementName, arguments: { ...local, exampleFor } });
      assert.ok(!localReply.isError);
      const { nextCheck: localCheck, example: localSteps, ...localRest } = localReply.structuredContent;
      const { reason: localReason, guide: localGuide } = plainLocal.structuredContent;
      assert.deepEqual(localRest, { path: "local_worker", reason: localReason, guide: localGuide });
      assert.deepEqual(Object.keys(localSteps), Object.keys(example));
      assert.ok(localSteps.existingJob.startsWith(example.existingJob));
      assert.match(localSteps.existingJob, /confirm.*original ID and exact input bytes.*conflict even at exit 0/);
      assert.match(localSteps.inputResult, /ok true.*local input limit.*Stop on any error/);
      assert.deepEqual(localSteps, {
        ...example, existingJob: localSteps.existingJob, inputResult: localSteps.inputResult,
        checkInput: cli + "--check-input < sample.json",
      });
      assert.match(localCheck,
        /^If a save is uncertain, .*read-only check of the original request and stop\..*stop before running any code\..*private directory on persistent local disk\..*separate permission before any worker setup\.$/);
      const localText = [localSteps.existingJob, "", localReason, localCheck, localGuide, "", ...Object.values(localSteps).slice(1)].join("\n");
      assert.deepEqual(localReply.content, [{ type: "text", text: localText }]);
      assert.doesNotMatch(localText, /--check-stage-input/);

      // A local check must not change the hosted checklist or later plain answers.
      assert.deepEqual(await client.callTool({ name: placementName, arguments: args }), reply);
      assert.deepEqual(await expectPlacement(client, local, "local_worker"), plainLocal);
      assert.deepEqual(await expectPlacement(client, facts, "compare_hosted"), plain);
    });
  }
});

test("the first saved TypeScript report gets an inactive setup plan only on an explicit local fit", { timeout: 60_000 }, async () => {
  const exampleFor = "typescript_setup";
  const local = { ...facts, sharedPrivateDisk: true };
  const args = { ...local, exampleFor };
  const fields = [
    "existingJob", "before", "beforePlan", "plan", "review", "beforeSetup", "setup", "beforeCheck", "check", "expected", "guide",
  ];
  const pkg = "@primitivesystemsdev/first-worker@0.100.0";
  const spec = "'./src/report.mts#buildReport'";
  const replies = [];
  for (const capabilities of [uiSupport, {}]) {
    await session(capabilities, async client => {
      const { tools } = await client.listTools();
      const { description, inputSchema, outputSchema } = tools.find(tool => tool.name === placementName);
      assert.match(description, /typescript_function for a temporary trial.*typescript_setup.*first saved report.*no existing queue/);
      assert.match(inputSchema.properties.exampleFor.description, /typescript_setup.*no queue.*typescriptSetup only for local_worker with standalone_typescript, small and non_sensitive/);
      const schema = outputSchema.properties.typescriptSetup;
      assert.ok(!outputSchema.required.includes("typescriptSetup"));
      assert.equal(schema.additionalProperties, false);
      assert.deepEqual(schema.required.toSorted(), fields.toSorted());
      assert.deepEqual(Object.keys(schema.properties).toSorted(), fields.toSorted());

      for (const extra of [
        { includeExample: true }, { includeExample: false }, { exampleFor: "typescript_setup_v2" }, { sharedPrivateDisk: undefined },
        { path: "./private.mts" }, { code: "export {}" }, { input: {} }, { id: "report-1" }, { apiKey: "demo" },
        { argv: [] }, { setupAuthorized: true }, { typescriptSetup: {} },
      ]) await expectRefused(client, { ...args, ...extra }, placementName);

      // One changed fact can keep the existing queue or rule out local storage.
      for (const [change, path] of [...placements, [{ sharedPrivateDisk: true, existingQueueMeetsDeadline: true }, "existing_queue"]]) {
        if (path === "local_worker") continue;
        const input = { ...facts, ...change };
        assert.deepEqual(await expectPlacement(client, { ...input, exampleFor }, path), await expectPlacement(client, input, path));
      }
      const plain = await expectPlacement(client, local, "local_worker");
      for (const change of [{ calculation: "other" }, { jobSize: "large" }, { jobSize: "unknown" }, { data: "sensitive" }, { data: "unknown" }]) {
        assert.deepEqual(await expectPlacement(client, { ...args, ...change }, "local_worker"), plain);
      }

      const reply = await client.callTool({ name: placementName, arguments: args });
      assert.ok(!reply.isError);
      const { typescriptSetup: steps, nextCheck, ...decision } = reply.structuredContent;
      const { reason, guide } = plain.structuredContent;
      assert.deepEqual(decision, { path: "local_worker", reason, guide });
      assert.match(nextCheck, /check the original request and stop.*review the file plan before approving setup.*before any edits or execution/);
      assert.deepEqual(Object.keys(steps), fields);
      const text = [steps.existingJob, "", reason, nextCheck, guide, "", ...Object.values(steps).slice(1)].join("\n");
      assert.deepEqual(reply.content, [{ type: "text", text }]);
      assert.match(steps.existingJob, /lost the reply.*Skip setup.*original owner.*read-only.*original app.*confirm.*original disk and queue.*same ID and exact input bytes/);
      assert.match(steps.existingJob, /pending or succeeded.*conflict even at exit 0.*Never resubmit.*any queue or first-job\/ exists, keep it and stop/);
      assert.match(steps.before, /private persistent disk.*npm 11.*Node 24\.24\+.*26\.15\.1\+.*load no app code.*submit no job.*no Primitive account/);
      assert.match(steps.beforePlan, /Ask separately.*download and install.*write worker-plan.json.*unused private path.*0\.100\.0 throughout.*Stop if unavailable/);
      assert.match(steps.beforePlan, /interruption.*keep even partial files.*Never repeat setup/);
      assert.equal(steps.plan, `(umask 077 && set -C && npx --yes --workspaces=false --ignore-scripts ${pkg} --plan-function ${spec} > worker-plan.json) && cat worker-plan.json`);
      assert.match(steps.review, /exact stdout.*final newline.*schemaVersion 1, stop true and setupAuthorized false.*entrySha256.*SHA-256.*path, bytes and sha256.*12 files/);
      assert.ok(steps.review.includes('argv exactly ["--init","--from","./src/report.mts#buildReport"]'));
      assert.match(steps.beforeSetup, /separate explicit approval for setup and each proposed write.*Stop if first-job\/ now exists.*source changed.*new plan/);
      assert.equal(steps.setup, `npx --workspaces=false --ignore-scripts --yes ${pkg} --init --from ${spec}`);
      assert.match(steps.beforeCheck, /Skip the printed demo-1.*successful setup.*inactive.*same CLI version, export and original plan.*older, named, separate-state or active worker/);
      assert.equal(steps.check, `npx --offline --workspaces=false --ignore-scripts ${pkg} --check-function-setup ${spec} < worker-plan.json`);
      assert.ok(steps.expected.startsWith('Require exit 0 and exactly {"schemaVersion":1,"stop":true,"setupAuthorized":false,"planMatches":true,"checkedFiles":12}.'));
      assert.match(steps.expected, /mismatch keep the folder and plan untouched.*Stop even on success, before edits, check-module or submission.*match and fresh approval/);
      assert.equal(steps.guide, "https://github.com/primitivesystemsdev/examples/blob/6a98cc6f34ee6cbff1bad7c8516aa70de2202511/examples/first-worker-package/README.md#check-the-module-and-save-one-report");
      assert.doesNotMatch(text, /--try-function|--run-trusted|node first-job|--stage-job|--submit|--deploy|--upload|API_KEY/);
      assert.deepEqual(await expectPlacement(client, local, "local_worker"), plain);
      replies.push(reply);
    });
  }
  assert.deepEqual(replies[0], replies[1]);
});

test("a SvelteKit latency opt-in adds a recovery-first plan only when every fact fits", { timeout: 60_000 }, async () => {
  const exampleFor = "sveltekit_latency";
  const docs = "https://github.com/primitivesystemsdev/examples/blob/main/examples/";
  const worker = action => `node ../my-report/first-job/worker.mjs ${action} < ../my-report/sample.json`;
  const localMisfits = [{ calculation: "other" }, { jobSize: "large" }, { jobSize: "unknown" }, { data: "sensitive" }, { data: "unknown" }]
    .map(change => [{ ...change, sharedPrivateDisk: true }, "local_worker"]);
  for (const capabilities of [uiSupport, {}]) {
    await session(capabilities, async client => {
      const { tools } = await client.listTools();
      const { outputSchema } = tools.find(tool => tool.name === placementName);
      assert.equal(outputSchema.properties.svelteReport.additionalProperties, false);
      assert.ok(!outputSchema.required.includes("svelteReport"));

      for (const includeExample of [false, true]) {
        const refused = await client.callTool({ name: placementName, arguments: { ...facts, exampleFor, includeExample } });
        assert.equal(refused.isError, true);
        assert.equal(refused.structuredContent, undefined);
        assert.equal(refused.content[0].text, "Provide either exampleFor or includeExample, never both.");
      }
      await expectRefused(client, { ...facts, exampleFor, id: "demo" }, placementName);

      for (const [change, path] of [...placements, ...localMisfits]) {
        const input = { ...facts, ...change };
        const plain = await expectPlacement(client, input, path);
        const args = { ...input, exampleFor };
        const fits = ["local_worker", "compare_hosted"].includes(path) && input.calculation === "standalone_typescript" &&
          input.jobSize === "small" && input.data === "non_sensitive";
        if (!fits) {
          assert.deepEqual(await expectPlacement(client, args, path), plain);
          continue;
        }
        const reply = await client.callTool({ name: placementName, arguments: args });
        assert.ok(!reply.isError);
        const { svelteReport, nextCheck, ...decision } = reply.structuredContent;
        assert.deepEqual(decision, { path, reason: plain.structuredContent.reason, guide: plain.structuredContent.guide });
        assert.match(nextCheck, /Check the original request first and stop/);
        assert.deepEqual(reply.content, [{
          type: "text", text: [decision.reason, nextCheck, decision.guide, "", ...Object.values(svelteReport)].join("\n"),
        }]);
        assert.equal(Object.keys(svelteReport)[0], "existingJob");
        assert.match(svelteReport.before, /ask permission/);
        assert.doesNotMatch(reply.content[0].text, /npx |--submit|--deploy|--upload|API_KEY/);
        if (path === "local_worker") {
          assert.match(svelteReport.existingJob, /do not save again/);
          assert.equal(svelteReport.confirm, worker("confirm latency-1"));
          assert.match(svelteReport.before, /persistent local disk.*Do not put this SQLite queue on a serverless host/);
          assert.equal(svelteReport.guide, docs + "own-function/sv/README.md#start-a-new-app-with-a-report-page");
          assert.match(svelteReport.save, /Save request once.*stop Vite/);
          assert.equal(svelteReport.run, worker("work-checked latency-1 --timeout-ms 60000"));
          assert.match(svelteReport.check, /Check result/);
          assert.match(svelteReport.expected, /20 requests.*260 ms.*2 over budget/);
        } else {
          assert.match(svelteReport.existingJob, /only to check the original request.*Do not submit again/);
          assert.match(svelteReport.originalCheck, /original user.*read-only.*key on the server.*separate operator/);
          assert.match(svelteReport.before, /no key and spend nothing/);
          assert.equal(svelteReport.guide, docs + "sveltekit-hosted-report/README.md#try-a-lost-reply");
          assert.equal(svelteReport.run, "node --no-global-search-paths examples/sveltekit-hosted-report/rehearse.mjs");
          assert.match(svelteReport.expected, /lost reply/);
          assert.doesNotMatch(Object.values(svelteReport).join("\n"), /SQLite|my-report/);
        }
      }
    });
  }
});
