// Replay only the synthetic ticket in a new private scratch directory.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { hash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'billing-check-'));
const worker = 'first-job/worker.mjs';
try {
  mkdirSync(join(dir, 'first-job'), { mode: 0o700 });
  for (const name of ['handoff.mjs', 'check.mts', 'invoice.json', 'decision.json', worker,
    'first-job/check-job-input.mjs', 'first-job/client.mjs', 'first-job/job.json']) {
    const bytes = readFileSync(new URL(name, import.meta.url));
    writeFileSync(join(dir, name), bytes, { flag: 'wx', mode: 0o600 });
  }
  const invoice = readFileSync(join(dir, 'invoice.json'));
  assert.equal(hash('sha256', invoice), 'c2d86f95a325a348365fffe65948ac9a698a6593d36027f7ad6c41261bdb56ed');
  const decision = readFileSync(join(dir, 'decision.json'));
  assert.equal(hash('sha256', decision), '8665af7dea38a5c83f95cb8fe90aadb5b26c11ef0295b06cc1d62cf1042c59d1');

  const run = (args, input, discard = false) => execFileSync(process.execPath, args, {
    cwd: dir, env: {}, input, encoding: 'utf8', timeout: 15000,
    stdio: ['pipe', discard ? 'ignore' : 'pipe', 'inherit'],
  });
  const read = (command, bytes = invoice) => JSON.parse(run([worker, command, 'ticket-1'], bytes));
  assert.match(run(['handoff.mjs']), /^Ready for billing/);
  assert.deepEqual(JSON.parse(run([worker, 'check-module'])), { status: 'loaded' });
  run(['handoff.mjs', '--save'], undefined, true);
  assert.deepEqual(read('confirm'), { id: 'ticket-1', status: 'pending' });
  assert.equal(read('confirm', Buffer.concat([invoice, Buffer.from('\n')])).status, 'conflict');
  run([worker, 'work-checked', 'ticket-1'], invoice, true);
  const receipt = read('confirm');
  assert.equal(receipt.id, 'ticket-1');
  assert.equal(receipt.status, 'succeeded');
  const result = run([worker, 'result-checked', 'ticket-1'], invoice).trimEnd();
  assert.equal(receipt.bytes, Buffer.byteLength(result));
  assert.equal(receipt.sha256, hash('sha256', result));
  assert.deepEqual(JSON.parse(result), { settled: 2, paidCents: 2500, review: true });
  assert.deepEqual(JSON.parse(run([worker, 'summary'])), { pending: 0, completed: 1 });
  console.log('Recovered ticket-1 after two lost replies. One completion in a disposable queue.');
  console.log(result);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
