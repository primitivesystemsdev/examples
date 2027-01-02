// One synthetic account, one export, one dedicated private demo directory.
// The worker is generated separately. HTTP never picks up work.
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { approve, page } from './report.mjs';
import { check, save } from './exports.mjs';

const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/inventory.css', ['inventory.css', 'text/css']],
  ['/inventory.mjs', ['inventory.mjs', 'text/javascript']],
  ['/table.mjs', ['table.mjs', 'text/javascript']],
  ['/jquery.js', ['node_modules/jquery/dist/jquery.js', 'text/javascript']],
  ['/dataTables.js', ['node_modules/datatables.net/js/dataTables.js', 'text/javascript']],
  ['/dataTables.select.js', ['node_modules/datatables.net-select/js/dataTables.select.js', 'text/javascript']],
]);
const id = 'table-1';
const loopback = '127.0.0.1';
const worker = new URL('./first-job/', import.meta.url);
const limit = 64 * 1024;
let observed = false;

// A missing approval alongside any queue files is ambiguous. Never infer a
// fresh trial after seeing state, even if files disappear while we're running.
function empty() {
  if (observed) return false;
  const job = JSON.parse(readFileSync(new URL('job.json', worker), 'utf8'));
  if (job.spec !== './report.mjs#buildCsv' || job.state !== undefined) throw new Error();
  observed = readdirSync(worker).some(name => name === 'state' || name.startsWith('requests.sqlite')) ||
    readdirSync(import.meta.dirname).some(name => /^blue-.*\.json$/i.test(name));
  return !observed;
}

function json(res, code, body) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

async function post(req, res, origin) {
  if (req.headers.origin !== origin) return json(res, 403, { status: 'denied' });
  if (req.headersDistinct['content-type']?.length !== 1 ||
      !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type'])) {
    return json(res, 415, { status: 'invalid' });
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > limit) {
      req.resume();
      return json(res, 413, { status: 'too_large' });
    }
    chunks.push(chunk);
  }
  let body;
  try {
    body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
    if (req.url === '/inventory') return json(res, 200, page('blue', body));
    approve('blue', body); // Validate before reserving the one submission.
  } catch {
    return json(res, 400, { status: 'invalid' });
  }
  if (!empty()) return json(res, 409, { status: 'unknown' });
  observed = true;
  const { status } = await save('blue', id, body);
  json(res, status === 'pending' ? 202 : 200, { status });
}

export async function handle(req, res) {
  const host = loopback + ':' + req.socket.localPort;
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Content-Security-Policy', [
    "default-src 'none'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
    "connect-src 'self'", "frame-ancestors 'none'", "base-uri 'none'", "form-action 'none'",
  ].join('; '));
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (req.headersDistinct.host?.length !== 1 || req.headers.host !== host) {
    return json(res, 403, { status: 'denied' });
  }
  try {
    if (req.method === 'POST' && (req.url === '/inventory' || req.url === '/export')) {
      return await post(req, res, 'http://' + host);
    }
    if (req.method === 'GET' && assets.has(req.url)) {
      const [name, type] = assets.get(req.url);
      const path = new URL(name, import.meta.url);
      if (!lstatSync(path, { throwIfNoEntry: false })?.isFile()) {
        return json(res, 404, { status: 'missing' });
      }
      res.setHeader('Content-Type', type + '; charset=utf-8');
      return res.end(readFileSync(path));
    }
    if (req.method === 'GET' && (req.url === '/export' || req.url === '/selection.csv')) {
      const result = empty() ? { status: 'empty' } : await check(() => 'blue', id);
      if (req.url === '/export') return json(res, 200, { status: result.status });
      if (result.status !== 'succeeded') return json(res, 409, { status: result.status });
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="selection.csv"',
      });
      return res.end(result.csv);
    }
    json(res, 404, { status: 'missing' });
  } catch {
    json(res, 409, { status: 'unknown' });
  }
}

if (import.meta.main) {
  const server = createServer(handle);
  server.listen(0, loopback, () => console.log('http://' + loopback + ':' + server.address().port + '/'));
}
