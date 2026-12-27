import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

test('confirm both saved invoices after the scheduler stops replying', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'cron-invoices-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const demo = fileURLToPath(new URL('handoff.mjs', import.meta.url));
  const run = () => execFileSync(process.execPath, [demo], {
    cwd: root, encoding: 'utf8', timeout: 20000, stdio: 'pipe'
  });
  assert.match(run(), /Both execute\(\) calls rejected on daemon exit 42/);
  assert.throws(run, (error) =>
    error.status === 1 && error.stderr.includes('No new requests sent')
  );
  const cwd = join(root, 'billing-demo', 'invoice-worker');

  // Each command starts a fresh process. The queue on disk survives them all.
  const worker = (args, input = '') => JSON.parse(execFileSync(
    process.execPath, ['first-job/worker.mjs', ...args],
    { cwd, input, encoding: 'utf8', timeout: 5000, stdio: 'pipe' }
  ));
  const ids = ['october', 'november'];
  const source = join(cwd, 'sample.json');
  const original = readFileSync(source);
  const saved = (id) => readFileSync(join(cwd, `${id}.input.json`));
  // Another invoice changes the source before we recover either reply.
  const changed = original.toString().replace(/\d+(?=\D*$)/, (cents) => String(Number(cents) + 1));
  writeFileSync(source, changed);
  assert.deepEqual(worker(['pending']), { ids, more: false });

  // Confirm compares the original bytes without saving or running anything.
  for (const id of ids) {
    assert.deepEqual(saved(id), original);
    assert.deepEqual(worker(['confirm', id], saved(id)), { id, status: 'pending' });
  }

  // A one-cent change conflicts even though confirm exits with code 0.
  assert.equal(worker(['confirm', 'october'], readFileSync(source)).status, 'conflict');
  assert.equal(worker(['confirm', 'october'], saved('october')).status, 'pending');

  // The file can change after confirmation. Neither command should accept it.
  const rejectsChange = (command) => assert.throws(
    () => worker([command, 'october'], changed),
    { status: 1, stdout: '', stderr: /different input bytes/ }
  );
  rejectsChange('work-checked');
  assert.deepEqual(worker(['pending']), { ids, more: false });

  // A real scheduler tick on one ID must leave the other job alone.
  const pickup = () => execFileSync(process.execPath, [
    fileURLToPath(new URL('pickup.mjs', import.meta.url)), 'november'
  ], { cwd, encoding: 'utf8', timeout: 10000, stdio: 'pipe' });
  const november = join(cwd, 'november.input.json');
  writeFileSync(november, changed);
  assert.throws(pickup, { status: 1, stdout: '', stderr: /Pickup unconfirmed/ });
  assert.deepEqual(worker(['pending']), { ids, more: false });
  writeFileSync(november, original);
  assert.equal(pickup(), 'Saved result confirmed for november\n');
  assert.deepEqual(worker(['pending']), { ids: ['october'], more: false });
  assert.deepEqual(worker(['result-checked', 'november'], original), { count: 3, total: 250 });

  for (const id of ids) {
    const input = saved(id);
    const receipt = worker(['work-checked', id], input);
    assert.equal(receipt.id, id);
    assert.equal(receipt.status, 'succeeded');
    assert.equal(worker(['confirm', id], input).status, 'succeeded');
    if (id === 'october') rejectsChange('result-checked');
    assert.deepEqual(worker(['result-checked', id], input), { count: 3, total: 250 });
  }
  assert.deepEqual(worker(['summary']), { pending: 0, completed: 2 });
  t.diagnostic('Both calls rejected on daemon exit 42. Confirm matched both saved requests.');
  t.diagnostic('Changing one cent blocked both pickup and result lookup for October.');
  t.diagnostic('A scheduled pickup refused a changed input, then completed November alone.');
  t.diagnostic('October and November each total 250. No pending jobs remain.');
});
