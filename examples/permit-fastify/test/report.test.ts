import assert from 'node:assert/strict';
import { test } from 'node:test';
import { demo } from '#src/demo';

test('read access must still hold when the finished report is returned', async () => {
  const denied = { code: 404, body: { status: 'not_found' } };
  const count = { code: 200, body: { status: 'succeeded', result: { count: 2 } } };
  assert.deepEqual(await demo(), {
    readerSave: denied,
    recovered: { code: 202, body: { status: 'pending' } },
    readerView: count,
    revokedDuringRead: denied,
    revoked: denied,
    restored: count,
  });
});
