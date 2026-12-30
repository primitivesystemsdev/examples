// This is a simulation. It replays synthetic FastAPI responses from memory, with no server or network.
//
// onChange receives one of these strings.
//   receipt-read                      The saved receipt was returned.
//   part-0-read, part-1-read          That saved part was returned.
//   part-1-interrupted-source-now-25  The first part 1 reply was lost and live readings became 25.
//   access-denied                     A read was refused after revoke().

const receipt = Object.freeze({
  id: 'daily-1',
  state: 'ready',
  rows: 1001,
  parts: 2,
  bytes: 33960,
  sha256: 'd2d66487d28764aded74abf800280f06dface21b2a25b96d82d92d0da7969eb3',
});

const row = (id) => `${id},2026-03-08T04:05:06.000000Z,9\n`;
const firstRows = Array.from({ length: 1000 }, (_, index) => row(index + 1)).join('');

const part = (number, body, sha256) => ({
  event: `part-${number}-read`,
  body,
  headers: {
    'content-type': 'text/csv; charset=utf-8',
    'content-disposition': `attachment; filename="readings-${number}.csv"`,
    'x-part-sha256': sha256,
  },
});

const PART_1 = '/exports/daily-1/parts/1';
const saved = new Map([
  ['/exports/daily-1', { event: 'receipt-read', body: JSON.stringify(receipt) }],
  ['/exports/daily-1/parts/0', part(0, `reading_id,observed_at,level_mm\n${firstRows}`,
    'ea03c43e1ae312e16eee15b6ab827eacc820d2ba1c81982a54ed6b0181e76599')],
  [PART_1, part(1, row(1001),
    'ce60ad3328bacad2b07aeebb1d23d396aecc99122f178c1c48b53d1cb6bfe2b8')],
]);

// Every body is ASCII, so its string length is its byte length.
function reply(status, body, headers) {
  return new Response(body, {
    status,
    headers: {
      'cache-control': 'no-store',
      'content-length': String(body.length),
      'content-type': 'application/json',
      ...headers,
    },
  });
}

const notFound = () => reply(404, '{"detail":"Not Found"}');

export function makeExportDemo(onChange = () => {}) {
  let interrupted = false;
  let revoked = false;

  return {
    receipt,

    async request(path, options = {}) {
      options.signal?.throwIfAborted();
      const method = String(options.method ?? 'GET').toUpperCase();
      const item = saved.get(path);
      if (method !== 'GET' || !item) return notFound();

      if (revoked) {
        onChange('access-denied');
        return notFound();
      }
      if (path === PART_1 && !interrupted) {
        interrupted = true;
        onChange('part-1-interrupted-source-now-25');
        throw new TypeError('Simulated dropped reply');
      }
      onChange(item.event);
      return reply(200, item.body, item.headers);
    },

    revoke() {
      revoked = true;
    },
  };
}
