// Only for this synthetic loopback exercise. In an app, verify the sender,
// timestamp, subscription, stable delivery ID and exact body before saving.
// A header alone cannot identify the caller.
import assert from 'node:assert/strict';
import { execFileSync, fork } from 'node:child_process';
import { once } from 'node:events';
import { lstatSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { buffer } from 'node:stream/consumers';
import { acknowledge } from './receiver.mjs';

// Same ID and bytes as try.mjs, so its check and finish commands can recover this run.
const id = 'delivery-7';
const paid = cash => Buffer.from(JSON.stringify({
  event: 'order.paid',
  data: { orderId: 'o17', payments: [{ method: 'CASH', cents: cash }, { method: 'CARD', cents: 700 }] },
}));
const original = paid(300);
const changed = paid(301); // Same length as the original.
const worker = 'first-job/worker.mjs';
const cwd = import.meta.dirname;

function run(file, args) {
  const output = execFileSync(process.execPath, [file, ...args], {
    cwd, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', timeout: 15000,
  });
  return output ? JSON.parse(output) : undefined;
}

// Receiver process: handle one fixture delivery, then exit.
function receive(drop) {
  const server = createServer(async (incoming, response) => {
    const reply = status => response.writeHead(status, { 'content-length': 0, connection: 'close' }).end();
    // Requiring the fixture's exact length also bounds the read.
    if (incoming.method !== 'POST' || incoming.url !== '/paid-order' ||
        incoming.headers['x-delivery-id'] !== id ||
        incoming.headers['content-length'] !== String(original.length)) return reply(400);
    const body = await buffer(incoming);
    if (!original.equals(body) && !changed.equals(body)) return reply(400);

    incoming.socket.once('close', () => server.close());
    const status = await acknowledge(id, body);
    // The job is saved. Cut the connection before sending any status.
    if (drop && status === 202) incoming.socket.destroy();
    else reply(status);
  });
  // Exit when finished, or when the parent process goes away.
  process.once('disconnect', () => server.close());
  server.once('close', () => { if (process.connected) process.disconnect(); });
  server.listen(0, '127.0.0.1', () => process.send({ port: server.address().port }));
}

// Send one real POST. Return its status, or undefined if the connection was lost.
async function post(port, body) {
  const outgoing = request({
    host: '127.0.0.1', port, path: '/paid-order', method: 'POST', agent: false,
    headers: { 'content-length': body.length, 'x-delivery-id': id },
    signal: AbortSignal.timeout(10000),
  });
  outgoing.end(body);
  try {
    const [response] = await once(outgoing, 'response');
    assert.equal((await buffer(response)).length, 0);
    return response.statusCode;
  } catch (error) {
    if (error.code === 'ECONNRESET') return undefined;
    throw error;
  }
}

// Each attempt gets a new receiver process and port. It must exit cleanly.
async function deliver(body, mode = 'receive') {
  const receiver = fork(import.meta.filename, [mode], { cwd, timeout: 15000 });
  const exited = once(receiver, 'exit');
  try {
    const [{ port }] = await Promise.race([
      once(receiver, 'message'),
      exited.then(() => { throw Error('Receiver stopped before listening'); }),
    ]);
    const status = await post(port, body);
    assert.deepEqual(await exited, [0, null]);
    return status;
  } finally {
    if (receiver.connected) receiver.disconnect();
  }
}

const [action, ...extra] = process.argv.slice(2);
function queueExists() {
  return ['', '-journal', '-wal', '-shm'].some(suffix =>
    lstatSync(new URL('./first-job/requests.sqlite' + suffix, import.meta.url), { throwIfNoEntry: false }));
}

if (process.send && !extra.length && (action === 'receive' || action === 'drop')) {
  receive(action === 'drop');
} else if (action !== undefined) {
  throw Error('Use node http.mjs. To recover, use node try.mjs check');
} else if (queueExists()) {
  console.error('Queue exists or has leftover SQLite files. Keep them together. Check the original queue before retrying.');
  process.exitCode = 1;
} else {
  // Load the module only. No job runs until work-checked below.
  assert.equal(run(worker, ['check-module']).status, 'loaded');

  assert.equal(await deliver(original, 'drop'), undefined);
  assert.deepEqual(run('try.mjs', ['check']), { status: 'pending' });
  assert.equal(await deliver(original), 202);
  assert.equal(await deliver(changed), 409);
  assert.deepEqual(run(worker, ['summary']), { pending: 1, completed: 0 });

  const result = run('try.mjs', ['finish']);
  assert.deepEqual(result, {
    status: 'succeeded', report: { orderId: 'o17', tenders: ['CARD', 'CASH'], mixed: true },
  });

  // Late redeliveries must not add a second job.
  assert.equal(await deliver(original), 202);
  assert.equal(await deliver(changed), 409);
  assert.deepEqual(run('try.mjs', ['check']), result);
  assert.deepEqual(run(worker, ['summary']), { pending: 0, completed: 1 });
  console.log(JSON.stringify({
    lostReply: true, retry: 202, changedBody: 409, completed: 1, report: result.report,
  }));
}
