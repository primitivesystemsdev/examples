// These tests run the real reader against the in-memory simulation.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';

import { createReader } from '../../python/postgres_reports/readings/read-csv.mjs';
import { makeExportDemo } from './export-demo.mjs';

const BASE = '/exports/daily-1';
const INTERRUPTED = 'part-1-interrupted-source-now-25';
const RECEIPT_JSON = '{"id":"daily-1","state":"ready","rows":1001,"parts":2,"bytes":33960,'
  + '"sha256":"d2d66487d28764aded74abf800280f06dface21b2a25b96d82d92d0da7969eb3"}';
const LAST_ROW = '1001,2026-03-08T04:05:06.000000Z,9\n';

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');

function setup() {
  const events = [];
  const demo = makeExportDemo((event) => events.push(event));
  return { demo, events };
}

async function assertNotFound(response) {
  assert.equal(response.status, 404);
  assert.deepEqual(Object.fromEntries(response.headers), {
    'cache-control': 'no-store',
    'content-length': '22',
    'content-type': 'application/json',
  });
  assert.deepEqual(await response.json(), { detail: 'Not Found' });
}

test('receipt is immutable and each response has a fresh body', async () => {
  const { demo } = setup();
  assert.ok(Object.isFrozen(demo.receipt));
  assert.equal(JSON.stringify(demo.receipt), RECEIPT_JSON);
  for (let read = 0; read < 2; read += 1) {
    const response = await demo.request(BASE);
    assert.equal(response.status, 200);
    assert.deepEqual(Object.fromEntries(response.headers), {
      'cache-control': 'no-store',
      'content-length': String(RECEIPT_JSON.length),
      'content-type': 'application/json',
    });
    assert.equal(await response.text(), RECEIPT_JSON);
  }
});

test('parts match the saved bytes, digests and headers', async () => {
  const { demo } = setup();
  await assert.rejects(demo.request(`${BASE}/parts/1`), TypeError);
  const expected = [
    [33925, 'ea03c43e1ae312e16eee15b6ab827eacc820d2ba1c81982a54ed6b0181e76599'],
    [35, 'ce60ad3328bacad2b07aeebb1d23d396aecc99122f178c1c48b53d1cb6bfe2b8'],
  ];
  for (const [number, [size, sha256]] of expected.entries()) {
    const response = await demo.request(`${BASE}/parts/${number}`);
    assert.equal(response.status, 200);
    assert.deepEqual(Object.fromEntries(response.headers), {
      'cache-control': 'no-store',
      'content-disposition': `attachment; filename="readings-${number}.csv"`,
      'content-length': String(size),
      'content-type': 'text/csv; charset=utf-8',
      'x-part-sha256': sha256,
    });
    const bytes = new Uint8Array(await response.arrayBuffer());
    assert.equal(bytes.length, size);
    assert.equal(digest(bytes), sha256);
  }
});

test('an explicit retry gets the saved 9 without refetching part 0', async () => {
  const { demo, events } = setup();
  const reader = createReader('daily-1', demo.request);

  await assert.rejects(reader.read(), { code: 'interrupted' });
  assert.equal(reader.progress, 1);
  assert.deepEqual(events, ['receipt-read', 'part-0-read', INTERRUPTED]);

  const blob = await reader.read();
  const bytes = new Uint8Array(await blob.arrayBuffer());
  assert.equal(bytes.length, demo.receipt.bytes);
  assert.equal(digest(bytes), demo.receipt.sha256);
  assert.ok((await blob.text()).endsWith(LAST_ROW));
  assert.deepEqual(events.slice(3), ['receipt-read', 'part-1-read', 'receipt-read']);
  assert.equal(events.filter((event) => event === 'part-0-read').length, 1);
});

test('access revoked before the retry rejects it and discards kept parts', async () => {
  const { demo, events } = setup();
  const reader = createReader('daily-1', demo.request);
  await assert.rejects(reader.read(), { code: 'interrupted' });

  demo.revoke();
  await assert.rejects(reader.read(), { code: 'rejected' });
  assert.equal(reader.progress, 0);
  assert.deepEqual(events, ['receipt-read', 'part-0-read', INTERRUPTED, 'access-denied']);

  for (const path of [BASE, `${BASE}/parts/0`, `${BASE}/parts/1`]) {
    await assertNotFound(await demo.request(path));
  }
});

test('aborted and unsupported requests have no side effects', async () => {
  const { demo, events } = setup();
  const path = `${BASE}/parts/1`;
  await assert.rejects(demo.request(path, { signal: AbortSignal.abort() }), { name: 'AbortError' });
  await assertNotFound(await demo.request(path, { method: 'POST' }));
  for (const other of ['/exports/other', `${BASE}/parts/2`, `${path}?x=1`]) {
    await assertNotFound(await demo.request(other));
  }
  assert.deepEqual(events, []);

  // The one simulated drop is still unused.
  await assert.rejects(demo.request(path), TypeError);
  assert.deepEqual(events, [INTERRUPTED]);
});
