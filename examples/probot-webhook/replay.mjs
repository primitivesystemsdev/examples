// Use only in the synthetic trial, with both jobs confirmed and the worker stopped.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { Webhooks } from '@octokit/webhooks';
import registerApp from './app.js';
import { readJobStatusChecked } from './first-job/client.mjs';

const FIRST = '11111111-1111-4111-8111-111111111111';
const SECOND = '22222222-2222-4222-8222-222222222222';
const created_at = '2026-01-01T00:00:00Z';
const first = { id: 101, created_at, closed_at: '2026-01-01T01:00:00Z' };
const second = { id: 101, created_at, closed_at: '2026-01-01T02:00:00Z' };

// Checks the saved input for each job as well as its status.
async function readStatuses() {
  const statuses = [];
  for (const [id, issue] of [[FIRST, first], [SECOND, second]]) {
    const reply = await readJobStatusChecked(id, Buffer.from(JSON.stringify(issue)));
    assert.ok(reply.ok, `Job ${id} is not confirmed: ${reply.outcome}. Check the original trial with node trial.js inspect.`);
    const { status } = reply.receipt;
    assert.ok(['pending', 'succeeded'].includes(status), `Job ${id} is ${status}.`);
    statuses.push(status);
  }
  return statuses;
}

// Counts jobs only. It does not run the worker.
const summary = () =>
  execFileSync(process.execPath, ['first-job/worker.mjs', 'summary'], {
    cwd: import.meta.dirname,
    timeout: 10000,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

// Stop here unless both jobs already exist with matching input.
const statusesBefore = await readStatuses();
const summaryBefore = summary();

const webhooks = new Webhooks({ secret: 'fictional-offline-test-key' });
const seen = [];
registerApp(webhooks);
webhooks.on('issues.closed', ({ id }) => {
  seen.push(id);
});

// Simulate a proxy assigning a new request ID on each attempt.
for (const [requestId, deliveryId, issue] of [
  ['proxy-request-1', FIRST, first],
  ['proxy-request-2', FIRST, first],
  ['proxy-request-3', SECOND, second],
]) {
  const payload = JSON.stringify({ action: 'closed', issue: { ...issue, title: 'Synthetic title' } });
  const headers = {
    'x-request-id': requestId,
    'x-github-delivery': deliveryId,
    'x-github-event': 'issues',
    'x-hub-signature-256': await webhooks.sign(payload),
  };
  // Rejects if the signature is wrong or the app handler fails.
  await webhooks.verifyAndReceive({
    id: headers['x-github-delivery'],
    name: headers['x-github-event'],
    signature: headers['x-hub-signature-256'],
    payload,
  });
}

assert.deepEqual(seen, [FIRST, FIRST, SECOND]);
assert.deepEqual(await readStatuses(), statusesBefore);
assert.equal(summary(), summaryBefore);

console.log('Replayed 3 signed deliveries. Both saved jobs and the worker summary are unchanged.');
