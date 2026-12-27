import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { lstatSync } from 'node:fs';
import { acknowledge, check, paidInput } from './receiver.mjs';

const id = 'delivery-7';
const paid = cash => Buffer.from(JSON.stringify({
  event: 'order.paid',
  data: { orderId: 'o17', payments: [{ method: 'CASH', cents: cash }, { method: 'CARD', cents: 700 }] },
}));
const original = paid(300);
const [action, ...extra] = process.argv.slice(2);
const worker = 'first-job/worker.mjs';

function run(file, args, input) {
  const output = execFileSync(process.execPath, [file, ...args], {
    cwd: import.meta.dirname, input, encoding: 'utf8', timeout: 15000,
  });
  return output ? JSON.parse(output) : undefined;
}
const step = name => run('try.mjs', [name]);

if (extra.length) throw Error('Expected one step');
function queueExists() {
  return ['', '-journal', '-wal', '-shm'].some(suffix =>
    lstatSync(new URL('./first-job/requests.sqlite' + suffix, import.meta.url), { throwIfNoEntry: false }));
}

if ((action === undefined || action === 'drop') && queueExists()) {
  console.error('Queue exists or has leftover SQLite files. Keep them together. Check the original queue before retrying.');
  process.exitCode = 1;
} else if (action === 'check' || action === 'finish') {
  if (action === 'finish') run(worker, ['work-checked', id], paidInput(original));
  const result = await check(id, original);
  console.log(JSON.stringify(result));
  if (!['pending', 'succeeded'].includes(result.status)) process.exitCode = 1;
} else if (action === 'drop') {
  assert.equal(await acknowledge(id, original), 202);
  // Exit after saving. No status reaches the sender.
} else if (action === 'retry' || action === 'mismatch') {
  const saved = await check(id, original);
  if (!['pending', 'succeeded'].includes(saved.status)) {
    throw Error('Check the original queue before simulating redelivery');
  }
  console.log(await acknowledge(id, action === 'retry' ? original : paid(301)));
} else if (action === undefined) {
  assert.equal(run(worker, ['check-module']).status, 'loaded');
  assert.equal(step('drop'), undefined);
  assert.deepEqual(step('check'), { status: 'pending' });
  console.log('No reply. Read-only check found the pending delivery.');
  assert.equal(step('retry'), 202);
  assert.equal(step('mismatch'), 409);
  assert.deepEqual(run(worker, ['summary']), { pending: 1, completed: 0 });
  console.log('Same delivery returned 202. Changed amount returned 409. One job pending.');
  const result = step('finish');
  assert.deepEqual(result, {
    status: 'succeeded', report: { orderId: 'o17', tenders: ['CARD', 'CASH'], mixed: true },
  });
  // A late retry after completion must not enqueue a second report.
  assert.equal(step('retry'), 202);
  assert.equal(step('mismatch'), 409);
  assert.deepEqual(step('check'), result);
  assert.deepEqual(run(worker, ['summary']), { pending: 0, completed: 1 });
  console.log(JSON.stringify(result));
} else {
  throw Error('Use node try.mjs, node try.mjs check or node try.mjs finish');
}
