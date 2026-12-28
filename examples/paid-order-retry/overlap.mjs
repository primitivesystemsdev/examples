// Two processes save the same synthetic delivery before any worker runs.
import assert from 'node:assert/strict';
import { execFileSync, fork } from 'node:child_process';
import { once } from 'node:events';
import { lstatSync } from 'node:fs';
import { acknowledge, check, paidInput } from './receiver.mjs';

// Same ID and bytes as try.mjs, so its check and finish commands can recover this run.
const id = 'delivery-7';
const original = Buffer.from(JSON.stringify({
  event: 'order.paid',
  data: { orderId: 'o17', payments: [{ method: 'CASH', cents: 300 }, { method: 'CARD', cents: 700 }] },
}));
const worker = 'first-job/worker.mjs';
const cwd = import.meta.dirname;

function run(args, input) {
  return JSON.parse(execFileSync(process.execPath, [worker, ...args], {
    cwd, input, encoding: 'utf8', timeout: 15000,
  }));
}

function queueExists() {
  return ['', '-journal', '-wal', '-shm'].some(suffix =>
    lstatSync(new URL('./first-job/requests.sqlite' + suffix, import.meta.url), { throwIfNoEntry: false }));
}

// Delivery process: report ready, wait for release, then save once.
// If the parent goes away first, it exits without saving.
async function deliver() {
  const released = once(process, 'message');
  process.send('ready');
  const [command] = await released;
  assert.equal(command, 'go');
  process.send(await acknowledge(id, original));
}

function start() {
  // The timeout only stops a stuck process. It does not set the order.
  const child = fork(import.meta.filename, ['deliver'], { cwd, timeout: 15000 });
  const closed = once(child, 'close');
  const ready = Promise.race([
    once(child, 'message').then(([message]) => assert.equal(message, 'ready')),
    closed.then(() => { throw Error('A delivery process stopped before it was ready'); }),
  ]);
  return { child, closed, ready };
}

// Return the status, or undefined if the process failed without one.
async function release({ child, closed }) {
  let status;
  child.once('message', value => { status = value; });
  child.send('go');
  const [code] = await closed;
  return code === 0 ? status : undefined;
}

async function deliverTogether() {
  const deliveries = [];
  try {
    deliveries.push(start());
    deliveries.push(start());
    // Barrier: neither process may save until both are ready.
    await Promise.all(deliveries.map(({ ready }) => ready));
    // Both are released before either reply is read, and both exit before we continue.
    return await Promise.all(deliveries.map(release));
  } finally {
    for (const { child } of deliveries) if (child.connected) child.disconnect();
  }
}

async function main() {
  // Load the module only. No job runs until work-checked below.
  assert.equal(run(['check-module']).status, 'loaded');

  const replies = await deliverTogether();
  console.log(JSON.stringify({ replies }));
  if (!replies.every(status => status === 202 || status === 503)) {
    throw Error('Unexpected or missing reply. Run node try.mjs check before anything else');
  }

  // A 503 may or may not have saved. Only this read decides. Nothing is resent.
  const saved = await check(id, original);
  if (saved.status !== 'pending') {
    throw Error(`Expected a pending delivery, found ${saved.status}. Nothing was resent or finished. Keep this directory`);
  }
  assert.deepEqual(run(['summary']), { pending: 1, completed: 0 });

  // One explicit pickup of this ID and input.
  run(['work-checked', id], paidInput(original));
  const result = await check(id, original);
  assert.deepEqual(result, {
    status: 'succeeded', report: { orderId: 'o17', tenders: ['CARD', 'CASH'], mixed: true },
  });
  const counts = run(['summary']);
  assert.deepEqual(counts, { pending: 0, completed: 1 });
  console.log(JSON.stringify({ ...counts, report: result.report }));
}

const args = process.argv.slice(2);
if (process.send && args.length === 1 && args[0] === 'deliver') {
  await deliver();
} else if (args.length) {
  throw Error('Use node overlap.mjs. To recover, use node try.mjs check');
} else if (queueExists()) {
  console.error('Keep the existing SQLite files together. Check the queue or restore a consistent backup first.');
  process.exitCode = 1;
} else {
  await main();
}
