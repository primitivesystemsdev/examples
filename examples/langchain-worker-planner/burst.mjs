import assert from 'node:assert/strict';

const jobs = [
  { arrivalMs: 0, runMs: 90_000 },
  { arrivalMs: 0, runMs: 80_000 },
  { arrivalMs: 45_000, runMs: 60_000 },
];

export async function replay(compare, deadlineMs) {
  const rows = [];
  for (const maxWorkers of [2, 3]) {
    // A ToolCall with an ID keeps the MCP artifacts on the returned ToolMessage.
    const id = `exports-${deadlineMs}-${maxWorkers}`;
    const reply = await compare.invoke({
      type: 'tool_call',
      name: compare.name,
      id,
      args: { source: 'timings', jobs, deadlineMs, maxWorkers },
    });
    assert.equal(reply.status, 'success', 'Worker Planner call failed');
    assert.equal(reply.tool_call_id, id);
    assert.ok(Array.isArray(reply.artifact), 'Missing MCP artifacts');
    const results = reply.artifact.filter((item) => item?.type === 'mcp_structured_content');
    assert.equal(results.length, 1, 'Expected one structured MCP result');

    const { firstOnTimeSlots: slots, lateEvenWithoutWaiting: late } = results[0].data;
    assert.ok(Number.isInteger(late) && late >= 0 && late <= jobs.length);
    if (slots === null) {
      assert.ok(late > 0 || maxWorkers < jobs.length, 'Unexpected miss with one worker per job');
    } else {
      assert.ok(Number.isInteger(slots) && slots > 0 && slots <= maxWorkers);
      assert.equal(late, 0, 'A job already exceeds the deadline');
    }

    rows.push({ deadlineMs, maxWorkers, firstOnTimeSlots: slots, lateEvenWithoutWaiting: late });
    // Try a third worker only if waiting alone caused the miss.
    if (slots !== null || late > 0) break;
  }
  return rows;
}
