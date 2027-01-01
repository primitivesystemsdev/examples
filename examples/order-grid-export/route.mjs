// Server only. Authenticate, authorize this export and check CSRF before calling.
// The two fixtures have different orders. Never accept owner from the request body.
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { requestJobChecked, readJobStatusChecked, readJobResult } from './first-job/client.mjs';

const dbPath = fileURLToPath(new URL('./approvals.sqlite', import.meta.url));
const empty = (status, headers = {}) => new Response(null, {
  status, headers: { 'Cache-Control': 'private, no-store', ...headers },
});
const only = (obj, keys) => obj && typeof obj === 'object' && !Array.isArray(obj) &&
  Object.keys(obj).every((key) => keys.includes(key));

// Support one region filter and one ID sort. Reject other query shapes instead
// of quietly dropping filters, exporting a different set of orders or leaking fields.
function approvedBytes(owner, raw) {
  const q = JSON.parse(raw);
  if (JSON.stringify(q) !== raw || !only(q, ['fields', 'filterModel', 'sortModel'])) return;
  const { fields, filterModel: filter, sortModel } = q;
  if (!Array.isArray(fields) || !fields.length || fields.length > 2 ||
      new Set(fields).size !== fields.length ||
      !fields.every((field) => field === 'id' || field === 'units')) return;
  if (!only(filter, ['items', 'logicOperator', 'quickFilterLogicOperator',
      'quickFilterValues', 'quickFilterExcludeHiddenColumns']) ||
      !Array.isArray(filter.items) || filter.items.length !== 1 ||
      ![undefined, 'and'].includes(filter.logicOperator) ||
      ![undefined, 'and'].includes(filter.quickFilterLogicOperator) ||
      ![undefined, true].includes(filter.quickFilterExcludeHiddenColumns) ||
      (filter.quickFilterValues !== undefined &&
        (!Array.isArray(filter.quickFilterValues) || filter.quickFilterValues.length))) return;
  const item = filter.items[0];
  if (!only(item, ['id', 'field', 'operator', 'value']) ||
      (item.id !== undefined && typeof item.id !== 'string' && !Number.isSafeInteger(item.id)) ||
      item.field !== 'region' ||
      item.operator !== 'is' || !['east', 'west'].includes(item.value)) return;
  if (!Array.isArray(sortModel) || sortModel.length !== 1 ||
      !only(sortModel[0], ['field', 'sort']) || sortModel[0].field !== 'id' ||
      !['asc', 'desc'].includes(sortModel[0].sort)) return;
  return Buffer.from(JSON.stringify({ owner, fields, region: item.value, sort: sortModel[0].sort }));
}

// Record the exact approved job bytes before the first attempt. Subsequent PUTs
// and all GETs only confirm the original request, including after a lost reply.
function lookup(jobId, input) {
  const db = new DatabaseSync(dbPath, { readOnly: !input });
  try {
    let first = false;
    if (input) {
      db.exec('CREATE TABLE IF NOT EXISTS approvals (id TEXT PRIMARY KEY, input BLOB NOT NULL)');
      first = db.prepare('INSERT INTO approvals VALUES (?, ?) ON CONFLICT(id) DO NOTHING')
        .run(jobId, input).changes === 1;
    }
    const saved = db.prepare('SELECT input FROM approvals WHERE id = ?').get(jobId);
    return { first, bytes: saved && Buffer.from(saved.input) };
  } finally {
    db.close();
  }
}

export async function orders(request, owner) {
  if (!['blue', 'green'].includes(owner)) return empty(401);
  const { pathname, search } = new URL(request.url);
  const match = /^\/api\/order-exports\/([a-z0-9][a-z0-9-]{0,39})$/.exec(pathname);
  if (!match || search) return empty(404);
  const id = owner + '-' + match[1];
  const put = request.method === 'PUT';
  if (!put && request.method !== 'GET') return empty(405, { Allow: 'GET, PUT' });
  let input;
  if (put) {
    if (request.headers.get('content-type') !== 'application/json') return empty(415);
    try {
      let body = Buffer.alloc(0);
      for await (const chunk of request.body ?? []) {
        if (body.length + chunk.length > 2048) return empty(413);
        body = Buffer.concat([body, chunk]);
      }
      const raw = new TextDecoder('utf-8', { fatal: true }).decode(body);
      input = approvedBytes(owner, raw);
    } catch {
      return empty(400);
    }
    if (!input) return empty(400);
  }

  try {
    const { first, bytes } = lookup(id, input);
    if (!bytes) return empty(404);
    if (put && !input.equals(bytes)) return empty(409);
    const job = first ? await requestJobChecked(id, bytes) : await readJobStatusChecked(id, bytes);
    if (!job.ok) return empty(job.outcome === 'conflict' ? 409 : 503);
    if (put || job.receipt.status === 'pending') return empty(202, { Location: pathname });
    const result = await readJobResult(job.receipt);
    if (!result.ok || typeof result.value !== 'string') return empty(503);
    return new Response(result.value, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="orders.csv"',
        'Cache-Control': 'private, no-store',
      },
    });
  } catch {
    // A missing disk, approval store or queue leaves the outcome uncertain.
    return empty(503);
  }
}
