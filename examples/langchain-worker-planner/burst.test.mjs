import assert from 'node:assert/strict';
import test from 'node:test';
import { replay } from './burst.mjs';

function fixture(...replies) {
  return {
    name: 'planner_compare_worker_counts',
    async invoke({ type, id, name, args }) {
      assert.equal(type, 'tool_call');
      assert.equal(name, this.name);
      assert.ok(id);
      assert.equal(args.source, 'timings');
      const reply = replies.shift();
      assert.ok(reply, 'Unexpected extra call');
      return { tool_call_id: id, status: 'success', ...reply };
    },
  };
}

function result(firstOnTimeSlots, lateEvenWithoutWaiting) {
  const data = { firstOnTimeSlots, lateEvenWithoutWaiting };
  return {
    artifact: [{ type: 'mcp_meta', data: {} }, { type: 'mcp_structured_content', data }],
  };
}

test('try three only after a queueing miss at two', async () => {
  const tool = fixture(result(null, 0), result(3, 0));
  assert.deepEqual(await replay(tool, 90_000), [
    { deadlineMs: 90_000, maxWorkers: 2, firstOnTimeSlots: null, lateEvenWithoutWaiting: 0 },
    { deadlineMs: 90_000, maxWorkers: 3, firstOnTimeSlots: 3, lateEvenWithoutWaiting: 0 },
  ]);
});

test('stop when two fit or one export is already too slow', async () => {
  assert.equal((await replay(fixture(result(2, 0)), 95_000))[0].firstOnTimeSlots, 2);
  assert.equal((await replay(fixture(result(null, 1)), 89_999))[0].lateEvenWithoutWaiting, 1);
});

test('an error or missing field is never a reason to increase the cap', async () => {
  for (const bad of [
    { ...result(null, 0), status: 'error' },
    { content: 'null' },
    result(undefined, 0),
    result(0, 0),
    result(2, 1),
  ]) {
    await assert.rejects(replay(fixture(bad, result(3, 0)), 90_000));
  }
});
