import assert from 'node:assert/strict';
import test from 'node:test';
import { inspect } from 'node:util';
import { createReader } from './read-csv.mjs';

const ID = 'Daily_export-42';
const SECRET = 'leaked-secret';
const RECEIPT = `/exports/${ID}`;
const part = (n) => `${RECEIPT}/parts/${n}`;
const HEADER = 'sensor,value\n';

async function digest(text) {
  return Buffer.from(await crypto.subtle.digest('SHA-256', Buffer.from(text))).toString('hex');
}

function csv(body, hash, type = 'text/csv; charset=utf-8') {
  return new Response(body, { headers: { 'content-type': type, 'x-part-sha256': hash } });
}

function jsonText(body) {
  return new Response(body, { headers: { 'content-type': 'application/json' } });
}

function timeout() {
  throw new DOMException(`${SECRET} ${ID}`, 'TimeoutError');
}

// Set server.intercept to replace a reply. It receives the path and its 1-based visit count.
async function setup(rows = 2500, edit = (parts) => parts) {
  const count = Math.max(1, Math.ceil(rows / 1000));
  const parts = edit(
    Array.from({ length: count }, (_, n) => {
      const size = Math.min(1000, rows - n * 1000);
      const lines = Array.from({ length: size }, (_, i) => `s${n * 1000 + i},1\n`);
      return (n === 0 ? HEADER : '') + lines.join('');
    }),
  );
  const text = parts.join('');
  const hashes = await Promise.all(parts.map((body) => digest(body)));
  const receipt = {
    id: ID,
    state: 'ready',
    rows,
    parts: count,
    bytes: Buffer.byteLength(text),
    sha256: await digest(text),
  };
  const calls = [];
  const server = { text, parts, hashes, receipt, calls, intercept: () => undefined };
  const reader = createReader(ID, async (path) => {
    calls.push(path);
    const visit = calls.filter((call) => call === path).length;
    const reply = await server.intercept(path, visit);
    if (reply) return reply;
    if (path === RECEIPT) return Response.json(receipt);
    const n = Number(path.split('/').at(-1));
    return csv(parts[n], hashes[n]);
  });
  return { reader, server };
}

async function assertFails(reader, code) {
  await assert.rejects(reader.read(), (error) => {
    assert.equal(error.message, `Export ${code}`);
    assert.equal(error.code, code);
    assert.equal(error.cause, undefined);
    assert.ok(!inspect(error).includes(SECRET));
    assert.ok(!inspect(error).includes(ID));
    return true;
  });
  if (code === 'rejected') assert.equal(reader.progress, 0);
}

async function assertReads(reader, server) {
  const blob = await reader.read();
  assert.ok(blob instanceof Blob);
  assert.equal(blob.type, 'text/csv');
  assert.equal(await blob.text(), server.text);
  assert.equal(reader.progress, 0);
}

test('reads ordered parts between two receipt checks', async () => {
  const { reader, server } = await setup();
  await assertReads(reader, server);
  assert.deepEqual(server.calls, [RECEIPT, part(0), part(1), part(2), RECEIPT]);
});

test('reads a header-only export', async () => {
  const { reader, server } = await setup(0);
  await assertReads(reader, server);
  assert.deepEqual(server.calls, [RECEIPT, part(0), RECEIPT]);
});

test('accepts newlines inside quoted fields', async () => {
  const { reader, server } = await setup(1, () => [`${HEADER}"north\n""roof""",1\n`]);
  await assertReads(reader, server);
});

test('explicit retry after a timeout does not repeat good parts', async () => {
  const { reader, server } = await setup();
  server.intercept = (path, visit) => {
    if (path === part(1) && visit === 1) timeout();
  };

  await assertFails(reader, 'interrupted');
  assert.equal(reader.progress, 1);
  assert.deepEqual(server.calls, [RECEIPT, part(0), part(1)]);

  server.calls.length = 0;
  server.intercept = () => undefined;
  await assertReads(reader, server);
  assert.deepEqual(server.calls, [RECEIPT, part(1), part(2), RECEIPT]);
});

test('a body that fails midway is discarded and can be retried', async () => {
  const { reader, server } = await setup();
  server.intercept = (path, visit) => {
    if (path !== part(1) || visit !== 1) return undefined;
    let sent = false;
    const body = new ReadableStream({
      pull(controller) {
        if (sent) controller.error(new TypeError(SECRET));
        else controller.enqueue(Buffer.from(server.parts[1].slice(0, 20)));
        sent = true;
      },
    });
    return csv(body, server.hashes[1]);
  };

  await assertFails(reader, 'interrupted');
  assert.equal(reader.progress, 1);
  await assertReads(reader, server);
  assert.equal(server.calls.filter((path) => path === part(0)).length, 1);
});

test('a failed final receipt check emits nothing and keeps all parts', async () => {
  const { reader, server } = await setup();
  server.intercept = (path, visit) => {
    if (path === RECEIPT && visit === 2) timeout();
  };

  await assertFails(reader, 'interrupted');
  assert.equal(reader.progress, 3);
  server.calls.length = 0;
  server.intercept = () => undefined;
  await assertReads(reader, server);
  assert.deepEqual(server.calls, [RECEIPT, RECEIPT]);
});

test('revocation before a retry clears the cache', async () => {
  const { reader, server } = await setup();
  server.intercept = (path, visit) => {
    if (path === part(1) && visit === 1) timeout();
    if (path === RECEIPT && visit === 2) return new Response(SECRET, { status: 404 });
  };

  await assertFails(reader, 'interrupted');
  await assertFails(reader, 'rejected');
  await assertReads(reader, server);
  assert.equal(server.calls.filter((path) => path === part(0)).length, 2);
});

test('a receipt changed before a retry is rejected', async () => {
  const { reader, server } = await setup();
  server.intercept = (path) => {
    if (path === part(1)) timeout();
  };

  await assertFails(reader, 'interrupted');
  server.receipt.sha256 = 'a'.repeat(64);
  await assertFails(reader, 'rejected');
  assert.deepEqual(server.calls, [RECEIPT, part(0), part(1), RECEIPT]);
});

const finalReceipts = {
  changed: (receipt) => Response.json({ ...receipt, sha256: 'a'.repeat(64) }),
  expired: (receipt) => Response.json({ ...receipt, state: 'expired' }),
  revoked: () => new Response(SECRET, { status: 404 }),
};

for (const [name, reply] of Object.entries(finalReceipts)) {
  test(`rejects a final receipt that is ${name}`, async () => {
    const { reader, server } = await setup();
    server.intercept = (path, visit) =>
      path === RECEIPT && visit === 2 ? reply(server.receipt) : undefined;
    await assertFails(reader, 'rejected');
  });
}

const badReceipts = {
  'pending state': (receipt) => Response.json({ ...receipt, state: 'pending' }),
  'expired state': (receipt) => Response.json({ ...receipt, state: 'expired' }),
  'too_large state': (receipt) => Response.json({ ...receipt, state: 'too_large' }),
  'status 202': (receipt) => Response.json(receipt, { status: 202 }),
  'status 404': () => new Response(SECRET, { status: 404 }),
  'another ID': (receipt) => Response.json({ ...receipt, id: SECRET }),
  'an extra field': (receipt) => Response.json({ ...receipt, note: SECRET }),
  'a missing field': ({ sha256, ...receipt }) => Response.json(receipt),
  'a wrong part count': (receipt) => Response.json({ ...receipt, parts: 2 }),
  'too many rows': (receipt) => Response.json({ ...receipt, rows: 200_001, parts: 201 }),
  'fractional rows': (receipt) => Response.json({ ...receipt, rows: 2500.5 }),
  'too many bytes': (receipt) => Response.json({ ...receipt, bytes: 3 * 65_536 + 1 }),
  'an uppercase digest': (receipt) => Response.json({ ...receipt, sha256: 'A'.repeat(64) }),
  'null JSON': () => Response.json(null),
  'invalid JSON': () => jsonText(SECRET),
  'an oversize body': (receipt) => jsonText(JSON.stringify(receipt) + ' '.repeat(1024)),
  'a wrong content type': (receipt) => new Response(JSON.stringify(receipt)),
};

for (const [name, reply] of Object.entries(badReceipts)) {
  test(`rejects a receipt with ${name}`, async () => {
    const { reader, server } = await setup();
    server.intercept = () => reply(server.receipt);
    await assertFails(reader, 'rejected');
    assert.deepEqual(server.calls, [RECEIPT]);
  });
}

const badParts = {
  'status 404': () => new Response(SECRET, { status: 404 }),
  'a wrong content type': (body, hash) => csv(body, hash, 'text/html'),
  'no digest': (body) => new Response(body, { headers: { 'content-type': 'text/csv' } }),
  'a wrong digest': (body) => csv(body, 'a'.repeat(64)),
  'truncated content': (body, hash) => csv(body.slice(0, -1), hash),
  'an empty body': async () => csv('', await digest('')),
  'an oversize body': async () => {
    const body = 'x'.repeat(65_537);
    return csv(body, await digest(body));
  },
};

for (const [name, reply] of Object.entries(badParts)) {
  test(`rejects a part with ${name}`, async () => {
    const { reader, server } = await setup();
    server.intercept = (path) =>
      path === part(1) ? reply(server.parts[1], server.hashes[1]) : undefined;
    await assertFails(reader, 'rejected');
    assert.deepEqual(server.calls, [RECEIPT, part(0), part(1)]);
  });
}

test('rejects a wrong whole-file digest', async () => {
  const { reader, server } = await setup();
  server.receipt.sha256 = 'a'.repeat(64);
  await assertFails(reader, 'rejected');
  assert.equal(server.calls.at(-1), part(2));
});

test('rejects a wrong whole-file byte count', async () => {
  const { reader, server } = await setup();
  server.receipt.bytes += 1;
  await assertFails(reader, 'rejected');
  assert.equal(server.calls.at(-1), part(2));
});

test('rejects a repeated header even when every digest matches', async () => {
  const { reader } = await setup(1500, ([first, second]) => [first, HEADER + second]);
  await assertFails(reader, 'rejected');
});

test('rejects a concurrent read without disturbing the first', async () => {
  const { reader, server } = await setup();
  const first = reader.read();
  await assertFails(reader, 'busy');
  assert.equal(await (await first).text(), server.text);
  assert.deepEqual(server.calls, [RECEIPT, part(0), part(1), part(2), RECEIPT]);
});

test('rejects invalid arguments', () => {
  const get = () => assert.fail('get must not be called');
  for (const id of ['', 'a'.repeat(65), '../x', 'a/b', 'é', 'abc\n', 42, ['abc'], undefined]) {
    assert.throws(() => createReader(id, get), { code: 'invalid', message: 'Export invalid' });
  }
  assert.throws(() => createReader(ID), { code: 'invalid', message: 'Export invalid' });
});
