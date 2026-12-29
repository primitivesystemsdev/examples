import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readFileSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { generateText, tool } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { propose, recordApproval, reportAction } from "./report.mjs";

function turn(call) {
  return new MockLanguageModelV4({
    doGenerate: async () => ({
      content: call
        ? [{ type: "tool-call", toolName: "report", toolCallId: call, input: "{}" }]
        : [{ type: "text", text: "Check the receipt." }],
      finishReason: { unified: call ? "tool-calls" : "stop", raw: undefined },
      usage: {
        inputTokens: { total: 0, noCache: 0, cacheRead: 0, cacheWrite: 0 },
        outputTokens: { total: 0, text: 0, reasoning: 0 },
      },
      warnings: [],
    }),
  });
}

async function approvedTurn() {
  /** @type {import("ai").ModelMessage[]} */
  const messages = [{ role: "user", content: "Prepare my saved latency report." }];
  const result = await generateText({ model: turn("call-1"), messages, ...propose, maxRetries: 0 });
  const { approvalId, toolCall } = result.content.find(c => c.type === "tool-approval-request");
  const saved = JSON.stringify([...messages, ...result.response.messages, {
    role: "tool", content: [{ type: "tool-approval-response", approvalId, approved: true }],
  }]);
  return { saved, approvalId, toolCallId: toolCall.toolCallId };
}

async function resume(settings, saved) {
  const model = turn();
  await generateText({ model, messages: JSON.parse(saved), ...settings, maxRetries: 0 });
  const reply = model.doGenerateCalls[0].prompt.at(-1);
  assert.ok(reply?.role === "tool");
  const result = reply.content[0];
  assert.ok(result.type === "tool-result" && result.output.type === "json");
  return result.output.value;
}

test("two AI SDK continuations of one approved report dispatch at most one save", async t => {
  const cwd = mkdtempSync(join(tmpdir(), "ai-sdk-report-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const run = (args, input) => execFileSync(process.execPath, args, {
    cwd, input, encoding: "utf8", timeout: 30000, env: { TMPDIR: cwd },
  });
  const file = name => new URL(name, import.meta.url);
  const input = readFileSync(file("../sample.json"));
  copyFileSync(file("../src/report.ts"), join(cwd, "report.mts"));
  run([fileURLToPath(file("../../first-worker.mjs")), "--init", "--from", "./report.mts#buildReport"]);
  const { createJobHandler } = await import(pathToFileURL(join(cwd, "first-job/route.mjs")).href);

  const { saved, approvalId, toolCallId } = await approvedTurn();

  // Control. The SDK dispatches twice when two callers resume the same approved history.
  let calls = 0;
  const naive = { ...propose, tools: {
    report: tool({ ...propose.tools.report, execute: async () => ({ calls: ++calls }) }),
  } };
  await resume(naive, saved);
  await resume(naive, saved);
  assert.equal(calls, 2);

  // The host received a yes for these exact bytes. No model chooses the key or owner.
  const scope = { owner: "sam", key: "latency-42", approvalId };
  const ledger = join(cwd, "app.sqlite");
  const db = new DatabaseSync(ledger);
  const other = new DatabaseSync(ledger);
  const requests = [];
  const action = (connection, options = {}) => reportAction({
    db: connection, ...scope, authorize: async () => true,
    createJobHandler(options) {
      const handle = createJobHandler(options);
      return request => {
        requests.push(request.method);
        return handle(request);
      };
    },
    selectResult({ p95Ms }) {
      if (!Number.isFinite(p95Ms) || p95Ms < 0) throw new Error("Invalid p95");
      return { p95Ms };
    },
    ...options,
  });

  try {
    const approval = { ...scope, input, toolCallId };
    recordApproval(db, approval);
    const refused = action(db, { authorize: async () => false });
    assert.deepEqual(await resume(refused.settings, saved), { status: "not_found" });
    const anotherChat = await approvedTurn();
    assert.equal(anotherChat.toolCallId, toolCallId);
    assert.deepEqual(await resume(action(db).settings, anotherChat.saved), { status: "not_found" });
    assert.deepEqual(requests, []);
    // Two copies of the last checkpoint. Discard both answers.
    await Promise.all([resume(action(db).settings, saved), resume(action(other).settings, saved)]);
    assert.deepEqual(requests.sort(), ["GET", "POST"]);
    // A fresh tool call ID still cannot authorize a second copy of the same job.
    const again = { ...approval, toolCallId: "call-2", approvalId: "another-approval" };
    assert.throws(() => recordApproval(db, again), /UNIQUE/);
  } finally {
    db.close();
    other.close();
  }

  const reopened = new DatabaseSync(ledger, { readOnly: true });
  try {
    const report = action(reopened);
    assert.deepEqual(await report.read(), { status: "pending" });
    run(["first-job/worker.mjs", "work-checked", scope.key], input);
    const expected = { status: "succeeded", result: { p95Ms: 260 } };
    const finished = await report.read();
    assert.deepEqual(finished, expected);
    assert.deepEqual(await resume(report.settings, saved), expected);
    assert.equal((await action(reopened, { owner: "different" }).read()).status, "not_found");
    let reads = 0;
    const revoked = action(reopened, { authorize: async () => ++reads === 1 });
    assert.equal((await revoked.read()).status, "not_found");

    // A repeated approval must never recreate a missing queue.
    const queue = join(cwd, "first-job/requests.sqlite");
    renameSync(queue, queue + ".held");
    assert.deepEqual(await resume(report.settings, saved), { status: "unknown" });
    assert.equal(existsSync(queue), false);
    const saves = requests.filter(method => method === "POST").length;
    assert.equal(saves, 1);
    t.diagnostic(JSON.stringify({ controlCalls: calls, saves, finished }));
  } finally {
    reopened.close();
  }
});
