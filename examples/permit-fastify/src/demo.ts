import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import firstWorker, { type FirstWorkerOptions } from '@primitivesystemsdev/first-worker/fastify';
import Fastify from 'fastify';
import { reportAccess, selectResult } from '#src/access';
import { localPolicy } from '#src/policy';

// A fixed stocktake approved by the shop. Only the server knows its key and original bytes.
const approval = {
  user: 'alex',
  tenant: 'shop',
  key: 'shop-stock-1',
  input: Buffer.from(JSON.stringify([
    { sku: 'pencil', stock: 7, reserved: 8 },
    { sku: 'notebook', stock: 6, reserved: 6 },
    { sku: 'folder', stock: 0, reserved: 3 },
  ])),
};

export async function demo() {
  const root = mkdtempSync(join(tmpdir(), 'stock-report-'));
  try {
    const cli = import.meta.resolve('@primitivesystemsdev/first-worker/examples/first-worker.mjs');
    copyFileSync(new URL('./report.mts', import.meta.url), join(root, 'report.mts'));
    const options = { cwd: root, env: {}, timeout: 15000 };
    execFileSync(process.execPath, [fileURLToPath(cli), '--init', '--from', './report.mts#stockReport'], options);
    const route = pathToFileURL(join(root, 'first-job/route.mjs'));
    const { createJobHandler }: Pick<FirstWorkerOptions, 'createJobHandler'> = await import(route.href);
    const policy = localPolicy();

    // Only this in-memory demonstration has a fixed session. No HTTP listener.
    async function send(method: 'POST' | 'GET') {
      const app = Fastify();
      try {
        app.register(firstWorker, {
          createJobHandler,
          lookup: reportAccess(policy.permit, async () => approval),
          selectResult,
        });
        const response = await app.inject({ method, url: '/report' });
        return { code: response.statusCode, body: response.json<unknown>() };
      } finally {
        await app.close();
      }
    }

    const readerSave = await send('POST');
    policy.setRole('analyst');
    await send('POST'); // The client loses the reply. Only GET is used from here.
    const recovered = await send('GET');
    if (recovered.code !== 202) throw new Error('Expected a saved, pending request');
    execFileSync(process.execPath, ['first-job/worker.mjs', 'work-checked', approval.key], {
      ...options,
      input: approval.input,
    });

    policy.setRole('reader');
    const readerView = await send('GET');
    policy.revokeAfterNextRead();
    const revokedDuringRead = await send('GET');
    const revoked = await send('GET');
    policy.setRole('reader');
    const restored = await send('GET');
    return { readerSave, recovered, readerView, revokedDuringRead, revoked, restored };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

if (import.meta.main) console.log(JSON.stringify(await demo(), null, 2));
