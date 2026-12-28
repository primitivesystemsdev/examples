import assert from "node:assert/strict";
import { test } from "node:test";
import { generateText, stepCountIs } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { checkBacklog } from "./tool.mts";

const saved = { owner: "violet", id: "review-05", before: "2026-05-20" };
const input = JSON.stringify({ before: saved.before });
const counts = { waiting: 3, urgent: 2, oldest: "2026-05-03", internal: "private-note" };
const ready = { status: "succeeded", input, result: JSON.stringify(counts) };

function setup() {
  const queries = [], checks = [];
  const state = { approval: saved, row: ready, onRead() {} };
  const pool = { async query(sql, values) {
    queries.push({ sql, values });
    state.onRead();
    return { rows: state.row ? [state.row] : [] };
  } };
  const report = checkBacklog(pool, saved, async (id, action) => {
    checks.push([id, action]);
    return state.approval;
  });
  const ask = (args = {}) => report.execute(args, { toolCallId: "call-1", messages: [] });
  function verify(reads, permissions) {
    // Check outside the callbacks since the shared handler catches database errors.
    assert.equal(queries.length, reads);
    for (const { sql, values } of queries) {
      assert.match(sql, /^SELECT input, status, result FROM \w+\.jobs WHERE owner = \$1 AND id = \$2$/);
      assert.deepEqual(values, [saved.owner, saved.id]);
    }
    assert.deepEqual(checks, Array(permissions).fill([saved.id, "check"]));
  }
  return { state, report, ask, verify };
}

// Script the two model replies. Let the SDK validate, execute and build the second prompt.
async function modelCalls(report, args) {
  const step = (part, unified) => ({
    content: [part], finishReason: { unified, raw: undefined },
    usage: { inputTokens: { total: 0 }, outputTokens: { total: 0 } }, warnings: [],
  });
  const model = new MockLanguageModelV4({ doGenerate: [
    step({ type: "tool-call", toolName: "checkReport", toolCallId: "call-1", input: JSON.stringify(args) }, "tool-calls"),
    step({ type: "text", text: "Checked." }, "stop"),
  ] });
  await generateText({
    model, tools: { checkReport: report }, prompt: "Is my saved report ready?",
    stopWhen: stepCountIs(2), maxRetries: 0,
  });
  return model.doGenerateCalls;
}

test("the SDK sends the next step a fixed message without report data", async () => {
  const { report, verify } = setup();
  const calls = await modelCalls(report, {});
  assert.equal(calls.length, 2);
  const schema = calls[0].tools[0].inputSchema;
  assert.deepEqual(schema.properties, {});
  assert.equal(schema.additionalProperties, false);
  assert.deepEqual(calls[1].prompt.at(-1).content[0].output, {
    type: "json",
    value: {
      status: "ready",
      message: "The report is ready. Open it in the app to see the counts. Don't click Start again.",
    },
  });
  assert.doesNotMatch(JSON.stringify(calls), /violet|review-05|2026-05|waiting|urgent|oldest|private-note/);
  verify(1, 2);
});

test("extra arguments never reach authorization or the queue", async () => {
  const { report, ask, verify } = setup();
  const calls = await modelCalls(report, { id: "another", owner: "mint", action: "start" });
  assert.equal(calls[1].prompt.at(-1).content[0].output.type, "error-text");
  for (const key of ["id", "owner", "account", "before", "session", "action", "sql"]) {
    assert.equal((await ask({ [key]: "other" })).status, "cannot_confirm");
  }
  verify(0, 0);
});

test("repeated checks read the original input and distinguish pending, ready and failed", async () => {
  const { state, ask, verify } = setup();
  state.row = { status: "pending", input };
  assert.equal((await ask()).status, "pending");
  assert.equal((await ask()).status, "pending");
  state.row = ready;
  assert.equal((await ask()).status, "ready");
  state.row = { status: "failed", input };
  assert.equal((await ask()).status, "failed");
  verify(4, 8);
});

test("switching accounts, approvals or access hides status even during a read", async () => {
  for (const changed of [null, { ...saved, owner: "mint" }, { ...saved, before: "2026-05-21" }, { ...saved, id: "review-06" }]) {
    const { state, ask, verify } = setup();
    state.onRead = () => { state.approval = changed; };
    assert.equal((await ask()).status, "cannot_confirm");
    assert.equal((await ask()).status, "cannot_confirm");
    verify(1, 3);
  }
});

test("missing, conflicting and unreadable results disclose no more than denial", async () => {
  const denied = setup();
  denied.state.approval = null;
  const expected = await denied.ask();
  assert.equal(expected.status, "cannot_confirm");
  denied.verify(0, 1);
  for (const [row, checks] of [
    [null, 2],
    [{ ...ready, input: '{"before":"2026-05-21"}' }, 2],
    [{ ...ready, result: JSON.stringify({ ...counts, urgent: 9 }) }, 2],
    // Parsing can fail before the handler reaches its second permission check.
    [{ ...ready, result: "private-note" }, 1],
  ]) {
    const { state, ask, verify } = setup();
    state.row = row;
    assert.deepEqual(await ask(), expected);
    verify(1, checks);
  }
  const { state, ask, verify } = setup();
  state.onRead = () => { throw new Error("private-note violet"); };
  assert.deepEqual(await ask(), expected);
  verify(1, 1);
});
