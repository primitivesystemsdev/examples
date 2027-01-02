// Reproduce the DataTables Ajax and Select APIs without a browser or listener.
import assert from 'node:assert/strict';
import { capture, tableOptions } from './table.mjs';
import { page } from './report.mjs';

export function draw(start, value, dir, draw = 1) {
  const { columns } = tableOptions({ url: '/inventory' }, {});
  return {
    draw, start, length: 10, search: { value, regex: false, fixed: [] },
    order: [{ column: 2, name: 'units', dir }],
    columns: columns.map(({ data, name, searchable, orderable }) => ({
      data, name, searchable, orderable, search: { value: '', regex: false, fixed: [] },
    })),
  };
}

export function sample() {
  // One selection from an earlier East search and four from several West pages.
  const firstEast = page('blue', draw(0, 'east', 'desc', 1)).data;
  const middle = page('blue', draw(4660, 'wes', 'desc', 2)).data;
  const earlier = page('blue', draw(660, 'wes', 'desc', 3)).data;
  const params = draw(0, 'wes', 'desc', 4);
  const result = page('blue', params);
  const rows = [firstEast[0], middle[7], middle[6], earlier[5], result.data[0]].map(row => row.id);
  assert.equal(result.recordsFiltered, 6000);
  assert.equal(result.data.length, 10);
  assert.deepEqual(result.data.filter(row => rows.includes(row.id)).map(row => row.id), ['blue-17']);
  const snapshot = capture({
    ajax: { params: () => params, json: () => result },
    select: { cumulative: () => ({ mode: 'additive', rows }) },
  });
  rows.length = 0;
  params.search.value = 'east';
  return snapshot;
}

export const expected = [
  'id,site,units,note',
  '"blue-17","West","9","\'Stock 17"',
  '"blue-11987","West","9","\'Stock 11987"',
  '"blue-1","West","2","\' =1+2"',
  '"blue-19","West","2","\'Bin ""A"",\r\nshelf 2"',
  '',
].join('\r\n');

if (import.meta.main) {
  const { save, check } = await import('./exports.mjs');
  if (process.argv[2] === 'save') {
    await save('blue', 'pick-1', sample()); // Discard the reply.
    console.log('Check pick-1 in a new process.');
  } else if (process.argv[2] === 'read') {
    const result = await check(() => 'blue', 'pick-1');
    if (result.status === 'pending') {
      console.log('pick-1 pending');
    } else {
      assert.equal(result.csv, expected);
      console.log('pick-1 verified. Four selected West rows.');
    }
  } else {
    throw new Error('Use save or read.');
  }
}
