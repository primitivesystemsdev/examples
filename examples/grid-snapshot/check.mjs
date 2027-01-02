import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { capture } from './table.mjs';
import { approve, buildCsv, page } from './report.mjs';
import { draw, expected, sample } from './demo.mjs';

const original = sample();
const bytes = approve('blue', original);
assert.equal(buildCsv(JSON.parse(bytes)), expected);
const otherPage = { ...original, params: draw(660, 'Wes', 'desc') };
assert.deepEqual(approve('blue', otherPage), bytes);
const ascending = { ...original, params: draw(0, 'wes', 'asc') };
assert.ok(buildCsv(JSON.parse(approve('blue', ascending))).startsWith('id,site,units,note\r\n"blue-1",'));
const none = { ...original, params: draw(0, 'north', 'desc') };
assert.equal(buildCsv(JSON.parse(approve('blue', none))), 'id,site,units,note\r\n');

const stale = page('blue', draw(0, 'east', 'desc', 3));
assert.throws(() => capture({
  ajax: { params: () => original.params, json: () => stale },
  select: { cumulative: () => original.selection },
}), /Wait/);
for (const mutate of [
  s => { s.selection.mode = 'subtractive'; },
  s => { s.selection.rows = []; },
  s => { s.selection.rows.push('blue-1'); },
  s => { s.selection.rows.push('red-1'); },
  s => { s.selection.rows.push('blue-12001'); },
  s => { s.version = 'inventory-6'; },
  s => { s.params.order.push(s.params.order[0]); },
  s => { s.params.search.regex = true; },
  s => { s.params.columns[0].search.value = 'hidden'; },
  s => { s.params.columns[2].data = 'cost'; },
]) {
  const changed = structuredClone(original);
  mutate(changed);
  assert.throws(() => approve('blue', changed));
}

// Real generated worker, separate processes, one disposable private queue.
const cwd = mkdtempSync(join(tmpdir(), 'grid-snapshot-'));
const run = (...args) => execFileSync(process.execPath, args, { cwd, encoding: 'utf8' }).trim();
try {
  for (const name of ['report.mjs', 'demo.mjs', 'table.mjs', 'exports.mjs']) {
    copyFileSync(new URL(name, import.meta.url), join(cwd, name));
  }
  const cli = fileURLToPath(new URL('../first-worker.mjs', import.meta.url));
  run(cli, '--init', '--from', './report.mjs#buildCsv');
  const worker = 'first-job/worker.mjs';
  const key = 'blue-pick-1';
  const input = key + '.json';
  const approved = join(cwd, input);
  const { save, check } = await import(pathToFileURL(join(cwd, 'exports.mjs')));
  const blue = () => 'blue';
  assert.equal(JSON.parse(run(worker, 'check-module')).status, 'loaded');
  // Simulate the gap between saving the private file and queuing the request.
  writeFileSync(join(cwd, 'blue-gap.json'), bytes);
  await assert.rejects(check(blue, 'gap'), /Cannot verify/);
  assert.equal(existsSync(join(cwd, 'first-job/requests.sqlite')), false);

  run('demo.mjs', 'save');
  assert.deepEqual(readFileSync(approved), bytes);
  assert.equal(run('demo.mjs', 'read'), 'pick-1 pending');
  await assert.rejects(save('blue', 'pick-1', ascending), { code: 'EEXIST' });
  await assert.rejects(check(() => 'red', 'pick-1'), /unavailable/);
  assert.deepEqual(JSON.parse(run(worker, 'summary')), { pending: 1, completed: 0 });

  const receipt = JSON.parse(run(worker, 'work-checked', key, '--input-file', input));
  assert.equal(receipt.status, 'succeeded');
  const result = run('demo.mjs', 'read');
  assert.equal(result, 'pick-1 verified. Four selected West rows.');
  let account = 0;
  await assert.rejects(check(() => ['blue', 'red'][account++], 'pick-1'), /Cannot verify/);
  run('first-job/save-text.mjs', key, input, 'selection.csv');
  assert.equal(readFileSync(join(cwd, 'selection.csv'), 'utf8'), expected);
  const verified = run('first-job/save-text.mjs', '--check', key, input, 'selection.csv');
  assert.equal(JSON.parse(verified).status, 'verified');
  writeFileSync(approved, Buffer.concat([bytes, Buffer.from('\n')]));
  await assert.rejects(check(blue, 'pick-1'), /Cannot verify/);
  assert.deepEqual(JSON.parse(run(worker, 'summary')), { pending: 0, completed: 1 });
  // The largest supported selection spans at least 200 pages. Feed IDs in reverse
  // order, then verify every ID and the numeric tie breaker independently.
  const bulk = structuredClone(original);
  bulk.selection.rows = Array.from({ length: 2000 }, (_, i) => 'blue-' + (11999 - i * 2));
  await save('blue', 'bulk', bulk);
  run(worker, 'work-checked', 'blue-bulk', '--input-file', 'blue-bulk.json');
  const lines = (await check(blue, 'bulk')).csv.split('\r\n');
  assert.equal(lines.shift(), 'id,site,units,note');
  assert.equal(lines.pop(), '');
  const remaining = new Set(bulk.selection.rows);
  let lastUnits = Infinity, lastId = 0;
  for (const line of lines) {
    const [, id, units] = /^"blue-(\d+)","West","(\d+)","'Stock \1"$/.exec(line);
    assert.ok(remaining.delete('blue-' + id));
    assert.equal(Number(units), Number(id) % 9 + 1);
    assert.ok(Number(units) < lastUnits || (Number(units) === lastUnits && Number(id) > lastId));
    lastUnits = Number(units);
    lastId = Number(id);
  }
  assert.equal(remaining.size, 0);
  bulk.selection.rows.push('blue-1');
  assert.throws(() => approve('blue', bulk));
  console.log(result, 'Verified all 2,000 rows in the second export.');
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
