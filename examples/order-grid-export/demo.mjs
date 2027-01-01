// Offline terminal rehearsal. All requests stay in this process.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { putExport, checkExport } from './client.mjs';
import { orders } from './route.mjs';
import { readJobStatusChecked } from './first-job/client.mjs';

const id = 'grid-1';
const send = (path, init) => orders(new Request('https://app.invalid' + path, init), 'blue');
if (process.argv[2] === 'save') {
  assert.ok(!existsSync(new URL('./approvals.sqlite', import.meta.url)), 'Stop. Use read for a previous trial.');
  const query = {
    fields: ['units', 'id'],
    filterModel: {
      items: [{ id: 1, field: 'region', operator: 'is', value: 'west' }],
      logicOperator: 'and', quickFilterValues: [], quickFilterLogicOperator: 'and',
    },
    sortModel: [{ field: 'id', sort: 'desc' }],
  };
  const lost = new Error('Lost reply');
  await assert.rejects(putExport(id, query, async (path, init) => {
    assert.equal(init.method, 'PUT');
    assert.equal((await send(path, init)).status, 202);
    throw lost;
  }), (error) => error === lost);
  console.log('Lost the PUT reply. Check grid-1 with read.');
} else if (process.argv[2] === 'read') {
  const input = readFileSync(new URL('./approved.json', import.meta.url));
  const job = await readJobStatusChecked('blue-grid-1', input);
  assert.ok(job.ok, 'Stop. The original request and queue could not be confirmed.');
  const result = await checkExport(id, (path, init) => {
    assert.equal(init.method, 'GET');
    return send(path, init);
  });
  if (result.status === 'pending') {
    console.log('grid-1 pending');
  } else {
    const lines = result.csv.split('\r\n');
    assert.equal(lines.pop(), '');
    assert.equal(lines.shift(), 'units,id');
    assert.equal(lines.length, 10000);
    for (const [i, line] of lines.entries()) {
      const order = 19999 - 2 * i;
      assert.equal(line, ((order % 9) + 1) + ',' + order);
    }
    console.log('grid-1 ready. Verified 10,000 orders from 19999 to 1.');
  }
} else {
  throw new Error('Choose save or read.');
}
