import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { stockSummary } from '../../lib/server/demand.mjs';

// Resolve the generated handler at runtime beside the app, outside the Vite bundle.
const fromApp = createRequire(resolve('package.json'));
const input = Buffer.from('{"snapshot":"mixed"}\n');

/** @param {import('@sveltejs/kit').RequestEvent} event */
async function handle({ request, url, getClientAddress }) {
  if (process.env.LOCAL_WEEKLY_STOCK !== '1' || url.hostname !== '127.0.0.1' ||
      !['127.0.0.1', '::ffff:127.0.0.1'].includes(getClientAddress())) {
    return new Response(null, { status: 404 });
  }
  if (request.method === 'POST' && request.headers.get('origin') !== url.origin) {
    return new Response(null, { status: 403 });
  }

  try {
    const job = JSON.parse(readFileSync('first-job-stock/job.json', 'utf8'));
    if (job.spec !== './src/lib/server/demand.mjs#weeklyStock' ||
        job.state !== 'separate' || job.queue !== 'first-job-stock') throw Error('Check the worker');

    const { createJobHandler } = fromApp('./first-job-stock/route.mjs');
    return await createJobHandler({
      // One developer, one synthetic snapshot. The caller supplies neither the key nor the input.
      lookup: () => ({ key: 'stock-week-1', input }),
      selectResult: stockSummary
    })(request);
  } catch {
    return Response.json({ status: 'unknown' }, { status: 503, headers: { 'cache-control': 'private, no-store' } });
  }
}

export const POST = handle;
export const GET = handle;
