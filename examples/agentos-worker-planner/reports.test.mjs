import assert from "node:assert/strict";
import test from "node:test";
import { reportTool } from "./reports.mjs";

test("change only the target for the same pair of reports", async () => {
  const tool = reportTool(70, 30);
  assert.equal(tool.hasSideEffects, false);
  assert.deepEqual(Object.keys(tool.inputSchema.properties), ["deadlineMs"]);
  for (const [deadlineMs, slots, tooSlow] of [
    [100, 1, 0], [99, 2, 0], [70, 2, 0], [69, null, 1], [29, null, 2],
  ]) {
    const result = await tool.execute({ deadlineMs }, {});
    assert.equal(result.success, true, result.error);
    assert.deepEqual(result.output, { slots, tooSlow });
  }
});

test("each customer's clock starts on arrival", async () => {
  const tool = reportTool(70, 30, 30);
  const result = await tool.execute({ deadlineMs: 70 }, {});
  assert.deepEqual(result.output, { slots: 1, tooSlow: 0 });
});

test("direct calls cannot replace the app's timings or send report contents", async () => {
  assert.throws(() => reportTool(0, 30), RangeError);
  assert.throws(() => reportTool(70, 30, -1), RangeError);
  const tool = reportTool(70, 30);
  for (const args of [
    { deadlineMs: 100, jobs: ["private-row"] },
    { deadlineMs: "private-row" }, { deadlineMs: 1.5 }, { deadlineMs: 86_400_001 },
  ]) {
    const result = await tool.execute(args, {});
    assert.equal(result.success, false);
    assert.match(result.error, /Supply only deadlineMs/);
    assert.doesNotMatch(JSON.stringify(result), /private-row/);
  }
});
