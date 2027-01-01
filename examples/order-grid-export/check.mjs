// One disposable test with the checkout's CLI, no UI packages or listener.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const cwd = mkdtempSync(join(tmpdir(), 'order-grid-'));
const run = (...args) => execFileSync(process.execPath, args, { cwd, encoding: 'utf8' }).trim();
try {
  for (const file of ['demo.mjs', 'approved.json', 'report.mjs', 'client.mjs', 'route.mjs']) {
    copyFileSync(new URL(file, import.meta.url), join(cwd, file));
  }
  const cli = fileURLToPath(new URL('../first-worker.mjs', import.meta.url));
  run(cli, '--init', '--from', './report.mjs#buildCsv');
  run('demo.mjs', 'save');
  assert.equal(run('demo.mjs', 'read'), 'grid-1 pending');

  // Deliberate ID collisions in the test only. Recovery above uses GET.
  const { orders } = await import(pathToFileURL(join(cwd, 'route.mjs')));
  const url = 'https://app.invalid/api/order-exports/grid-1';
  const item = { field: 'region', operator: 'is', value: 'west' };
  const filterModel = { items: [item] };
  const query = { fields: ['units', 'id'], filterModel, sortModel: [{ field: 'id', sort: 'desc' }] };
  const put = (changes) => orders(new Request(url, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...query, ...changes }),
  }), 'blue');
  for (const changes of [
    { fields: ['margin'] }, { fields: ['id', 'id'] }, { paginationModel: { page: 2, pageSize: 5 } },
    { filterModel: { items: [] } }, { filterModel: { items: [item, item] } },
    { filterModel: { ...filterModel, quickFilterValues: ['extra'] } },
    { filterModel: { items: [{ ...item, operator: 'contains' }] } },
    { sortModel: [{ field: 'units', sort: 'desc' }] }, { owner: 'green' },
  ]) assert.equal((await put(changes)).status, 400);
  assert.equal((await put({})).status, 202); // Controlled model without optional defaults.
  assert.equal((await put({ fields: ['id', 'units'] })).status, 409);
  assert.equal((await put({ sortModel: [{ field: 'id', sort: 'asc' }] })).status, 409);
  assert.equal((await put({ filterModel: { items: [{ ...item, value: 'east' }] } })).status, 409);
  assert.equal((await orders(new Request(url), null)).status, 401);
  assert.equal((await orders(new Request(url), 'green')).status, 404);

  const worker = 'first-job/worker.mjs';
  assert.deepEqual(JSON.parse(run(worker, 'summary')), { pending: 1, completed: 0 });
  const receipt = JSON.parse(run(worker, 'work-checked', 'blue-grid-1', '--input-file', 'approved.json'));
  assert.equal(receipt.status, 'succeeded');
  const result = run('demo.mjs', 'read');
  assert.equal(result, 'grid-1 ready. Verified 10,000 orders from 19999 to 1.');
  assert.equal(run('demo.mjs', 'read'), result);
  assert.equal((await orders(new Request(url), 'green')).status, 404);
  assert.deepEqual(JSON.parse(run(worker, 'summary')), { pending: 0, completed: 1 });
  console.log(result);
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
