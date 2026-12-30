import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { hash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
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

test('check a #654 manual request without recreating or running it', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'cron-original-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const queue = join(cwd, 'first-job');
  mkdirSync(queue);
  const source = 'throw new Error("Do not load the report");';
  const entry = join(cwd, 'report.mts');
  writeFileSync(entry, source);
  const spec = './report.mts#buildReport';
  const job = JSON.stringify({ spec, sha256: hash('sha256', source) });
  writeFileSync(join(queue, 'job.json'), job);
  const input = '[50, 75, 125]\n';
  const sample = join(cwd, 'sample.json');
  writeFileSync(sample, input);
  const check = (id = 'october', ...flags) => execFileSync(process.execPath, [
    fileURLToPath(new URL('check-original.mjs', import.meta.url)), ...flags, id, spec, 'sample.json'
  ], { cwd, encoding: 'utf8', timeout: 5000, stdio: 'pipe' });
  const refused = (id, ...flags) => assert.throws(() => check(id, ...flags), {
    status: 1, stdout: '', stderr: /Request unconfirmed/
  });

  const path = join(queue, 'requests.sqlite');
  refused();
  assert(!existsSync(path));
  const db = new DatabaseSync(path);
  try {
    // Original layout from examples/function-worker.mjs in 0.8.1 and 0.9.0.
    db.exec(`CREATE TABLE requests (
      id TEXT PRIMARY KEY NOT NULL, binding TEXT NOT NULL, input TEXT NOT NULL,
      result TEXT, sha256 TEXT, CHECK ((result IS NULL) = (sha256 IS NULL))
    ) STRICT`);
    db.prepare('INSERT INTO requests(id,binding,input) VALUES (?,?,?)').run('october', job, input);
    const before = readFileSync(path);
    assert.deepEqual(JSON.parse(check()), { id: 'october', status: 'pending' });
    const readResult = () => check('october', '--result');
    assert.throws(readResult, { status: 1, stdout: '', stderr: /Request pending/ });
    refused('november');
    writeFileSync(sample, input.trimEnd());
    refused();
    writeFileSync(sample, input);
    const edited = source + '\n';
    writeFileSync(entry, edited);
    refused();
    // Even when the revised entry and job.json agree, the saved binding must match.
    writeFileSync(join(queue, 'job.json'), JSON.stringify({ spec, sha256: hash('sha256', edited) }));
    refused();
    writeFileSync(join(queue, 'job.json'), job);
    writeFileSync(entry, source);
    assert.deepEqual(readFileSync(path), before);

    const result = '{"count":3,"total":250}';
    db.prepare('UPDATE requests SET result=?, sha256=?').run(result, hash('sha256', result));
    assert.deepEqual(JSON.parse(check()), { id: 'october', status: 'succeeded' });
    const completed = readFileSync(path);
    assert.equal(readResult(), result + '\n');
    refused('november', '--result');
    writeFileSync(sample, '[50, 75, 126]\n');
    refused('october', '--result');
    writeFileSync(sample, input);
    writeFileSync(entry, edited);
    writeFileSync(join(queue, 'job.json'), JSON.stringify({ spec, sha256: hash('sha256', edited) }));
    refused('october', '--result');
    writeFileSync(entry, source);
    writeFileSync(join(queue, 'job.json'), job);
    assert.equal(readResult(), result + '\n');
    assert.deepEqual(readFileSync(path), completed);
    db.exec("UPDATE requests SET result='{}'");
    refused();
    refused('october', '--result');
  } finally {
    db.close();
  }
});
