// Exercise the route with Web Requests, without Vite, a listener or a preexisting queue.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../../examples/first-worker.mjs', import.meta.url));
const input = '{"snapshot":"mixed"}\n';

test('a separate process finishes the SvelteKit request after a lost POST reply', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'weekly stock '));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const file of ['package.json', 'src/routes/weekly-stock/+server.js', 'src/lib/server/demand.mjs']) {
    mkdirSync(dirname(join(cwd, file)), { recursive: true });
    copyFileSync(new URL('../' + file, import.meta.url), join(cwd, file));
  }
  const node = (args, stdin) => execFileSync(process.execPath, args, {
    cwd, input: stdin, env: {}, timeout: 15000, encoding: 'utf8'
  });
  const worker = (...args) => JSON.parse(node(['first-job-stock/worker.mjs', ...args], input));
  // Each invocation starts a fresh app process. Only files persist across calls.
  const visit = (method, origin = 'http://127.0.0.1:4175') => JSON.parse(node([
    '--input-type=module', '-e', `
      import * as route from './src/routes/weekly-stock/+server.js';
      process.env.LOCAL_WEEKLY_STOCK = '1';
      const [method, origin] = process.argv.slice(1);
      const url = new URL('http://127.0.0.1:4175/weekly-stock');
      const request = new Request(url, { method, headers: { origin } });
      const reply = await route[method]({ request, url, getClientAddress: () => '127.0.0.1' });
      console.log(JSON.stringify([reply.status, await reply.text()]));
    `, method, origin
  ]));

  node([cli, '--init', '--from', './src/lib/server/demand.mjs#weeklyStock', '--name', 'stock', '--separate-state']);
  const db = join(cwd, 'first-job-stock/state/requests.sqlite');
  assert.equal(visit('GET')[0], 503);
  assert.equal(visit('POST')[0], 503);
  assert.equal(existsSync(db), false);
  assert.equal(worker('prepare-state').status, 'prepared');
  assert.equal(visit('POST', 'https://other.invalid')[0], 403);
  assert.deepEqual(worker('summary'), { pending: 0, completed: 0 });

  visit('POST'); // Discard the reply. Do not POST again.
  assert.deepEqual(visit('GET'), [202, '{"status":"pending"}']);
  assert.equal(worker('confirm', 'stock-week-1').status, 'pending');
  assert.equal(worker('work-checked', 'stock-week-1').status, 'succeeded');
  const finished = readFileSync(db);
  const [status, body] = visit('GET');
  assert.equal(status, 200);
  assert.deepEqual(JSON.parse(body), { status: 'succeeded', result: { units: 18491 } });
  assert.deepEqual(readFileSync(db), finished);
  assert.deepEqual(worker('summary'), { pending: 0, completed: 1 });
  const state = dirname(db);
  renameSync(state, join(cwd, 'unmounted'));
  assert.equal(visit('GET')[0], 503);
  assert.equal(existsSync(state), false);
});
