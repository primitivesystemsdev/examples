import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readFileSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { MASTRA_RESOURCE_ID_KEY, RequestContext } from "@mastra/core/request-context";
import { isValidationError } from "@mastra/core/tools";
import { reportTool } from "./report.mjs";

test("two Mastra calls, a lost reply and a separate worker", async t => {
  const cwd = mkdtempSync(join(tmpdir(), "approved report "));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const source = name => new URL(name, import.meta.url);
  const input = readFileSync(source("../sample.json"));
  copyFileSync(source("../src/report.ts"), join(cwd, "report.mts"));
  const run = args => execFileSync(process.execPath, args, { cwd, input, env: {}, timeout: 15000 });
  run([fileURLToPath(source("../../first-worker.mjs")), "--init", "--from", "./report.mts#buildReport"]);
  const { createJobHandler } = await import(pathToFileURL(join(cwd, "first-job/route.mjs")).href);
  const ledger = join(cwd, "app.sqlite");
  const queue = join(cwd, "first-job/requests.sqlite");
  const key = "april-r1";
  const requests = [];
  const loadApproved = async (owner, revision) => owner === "alice" && revision === key ? input : null;
  function make(db, lookup = loadApproved) {
    return reportTool({
      db, loadApproved: lookup,
      createJobHandler(options) {
        const handler = createJobHandler(options);
        return request => {
          requests.push(request.method);
          return handler(request);
        };
      },
      selectResult({ p95Ms }) {
        assert.ok(Number.isFinite(p95Ms) && p95Ms >= 0);
        return { p95Ms };
      },
    });
  }
  const call = (tool, owner = "alice", revision = key, args = {}) => {
    const requestContext = new RequestContext();
    requestContext.set(MASTRA_RESOURCE_ID_KEY, owner);
    requestContext.set("reportRevision", revision);
    return tool.execute(args, { requestContext });
  };
  const a = new DatabaseSync(ledger);
  const b = new DatabaseSync(ledger);
  try {
    const first = make(a);
    assert.equal(isValidationError(await call(first, "alice", key, { key: "another" })), true);
    assert.deepEqual(await first.execute({}), { status: "not_found" });
    assert.deepEqual(await call(first, "bob"), { status: "not_found" });
    assert.deepEqual(await call(first, "alice", "other"), { status: "not_found" });
    a.exec("BEGIN");
    assert.deepEqual(await call(first), { status: "unknown" });
    a.exec("ROLLBACK");
    assert.equal(existsSync(queue), false);
    // Discard both answers. Each call has its own context and app connection.
    await Promise.all([call(first), call(make(b))]);
    assert.deepEqual([...requests].sort(), ["GET", "POST"]);
  } finally {
    a.close();
    b.close();
  }

  const db = new DatabaseSync(ledger);
  try {
    const restored = make(db);
    assert.deepEqual(await call(restored), { status: "pending" });
    assert.deepEqual(await call(make(db, async () => Buffer.concat([input, Buffer.of(10)]))), { status: "conflict" });
    assert.deepEqual(await call(make(db, async () => input), "bob"), { status: "not_found" });
    run(["first-job/worker.mjs", "work-checked", key]);
    const result = await call(restored);
    assert.deepEqual(result, { status: "succeeded", result: { p95Ms: 260 } });
    let reads = 0;
    const revoked = make(db, async () => ++reads < 3 ? input : null);
    assert.deepEqual(await call(revoked), { status: "not_found" });
    renameSync(queue, queue + ".held");
    assert.deepEqual(await call(restored), { status: "unknown" });
    assert.equal(existsSync(queue), false);
    assert.equal(requests.filter(method => method === "POST").length, 1);
    t.diagnostic(JSON.stringify({ requests, result }));
  } finally {
    db.close();
  }
});

test("an interruption after the app commit cannot authorize another save", async t => {
  const cwd = mkdtempSync(join(tmpdir(), "report claim "));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const ledger = join(cwd, "app.sqlite");
  const calls = [];
  async function attempt() {
    const db = new DatabaseSync(ledger);
    try {
      const tool = reportTool({
        db, loadApproved: async () => Buffer.from("{}"),
        createJobHandler: () => request => {
          calls.push(request.method);
          throw Error("Interrupted before queue access");
        },
      });
      const requestContext = new RequestContext();
      requestContext.set(MASTRA_RESOURCE_ID_KEY, "alice");
      requestContext.set("reportRevision", "interrupt-r1");
      assert.deepEqual(await tool.execute({}, { requestContext }), { status: "unknown" });
    } finally {
      db.close();
    }
  }
  await attempt();
  await attempt();
  assert.deepEqual(calls, ["POST", "GET"]);
});
