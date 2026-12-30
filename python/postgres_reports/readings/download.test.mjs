import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { mountDownload } from './download.mjs';

const base = '/exports/day-1';
const chunks = [
  'reading_id,observed_at,level_mm\n' +
    Array.from({ length: 1000 }, (_, i) => `${i + 1},2026-03-08T00:00:00.000000Z,9\n`).join(''),
  '1001,2026-03-08T00:00:00.000000Z,9\n',
];
const csv = chunks.join('');
const hash = data => createHash('sha256').update(data).digest('hex');
const ready = {
  id: 'day-1', state: 'ready', rows: 1001, parts: 2, bytes: csv.length, sha256: hash(csv),
};

function page(receiptPath = base) {
  const urls = new Map();
  const timers = new Map();
  const nodes = [];
  const calls = [];
  const view = {
    URL: {
      createObjectURL(file) {
        const url = 'blob:fixture';
        assert.equal(urls.size, 0);
        urls.set(url, file);
        return url;
      },
      revokeObjectURL(url) { assert.ok(urls.delete(url)); },
    },
    setTimeout(fn, delay) { timers.set(fn, delay); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
  };
  const host = {
    append(...children) { nodes.push(...children); },
    ownerDocument: {
      defaultView: view,
      createElement(tag) {
        return {
          tag, hidden: false, disabled: false,
          setAttribute(name, value) { this[name] = value; },
          removeAttribute(name) { delete this[name]; },
          remove() { nodes.splice(nodes.indexOf(this), 1); },
          click() { assert.fail('Saving requires a user click'); },
        };
      },
    },
  };
  const server = { intercept: () => undefined };
  async function get(path, init) {
    calls.push({ path, ...init });
    const reply = await server.intercept(path);
    if (reply) return reply;
    if (path === receiptPath) return Response.json(ready);
    if (!path.startsWith(receiptPath + '/parts/')) return new Response(null, { status: 404 });
    const chunk = chunks[Number(path.split('/').at(-1))];
    return new Response(chunk, {
      headers: { 'content-type': 'text/csv', 'x-part-sha256': hash(chunk) },
    });
  }
  return { host, server, get, nodes, calls, urls, timers };
}

function assertDownloadRequests(calls) {
  for (const { path, signal, ...init } of calls) {
    assert.equal(signal.aborted, false);
    assert.deepEqual(init, {
      method: 'GET', mode: 'same-origin', credentials: 'same-origin',
      cache: 'no-store', redirect: 'manual',
    });
  }
}

test('wait for a ready receipt and a click, then offer the verified Blob as a native link', async () => {
  const { host, nodes, calls, urls, timers, get } = page();
  mountDownload(host, { id: ready.id, state: 'pending' }, get);
  assert.deepEqual(nodes, []);
  const dispose = mountDownload(host, ready, get);
  const [button, link, status] = nodes;
  assert.equal(button.type, 'button');
  assert.equal(link.hidden, true);
  assert.equal(status.role, 'status');
  assert.equal(calls.length, 0);
  assert.equal(urls.size, 0);

  const running = button.onclick();
  assert.equal(button.disabled, true);
  await button.onclick();
  await running;
  assert.deepEqual(calls.map(c => c.path), [base, base + '/parts/0', base + '/parts/1', base]);
  assertDownloadRequests(calls);
  assert.equal(link.tag, 'a');
  assert.equal(link.hidden, false);
  assert.equal(link.download, 'readings.csv');
  const file = urls.get(link.href);
  assert.equal(file.type, 'text/csv');
  assert.equal(await file.text(), csv);
  assert.deepEqual([...timers.values()], [60_000]);

  const [expire] = timers.keys();
  expire();
  assert.equal(link.href, undefined);
  assert.equal(urls.size, 0);
  assert.equal(button.disabled, false);
  await button.onclick();
  assert.equal(urls.size, 1);
  dispose();
  dispose();
  assert.equal(urls.size, 0);
  assert.equal(timers.size, 0);
  assert.equal(link.href, undefined);
  assert.deepEqual(nodes, []);
});

test('resume under an API prefix, keeping the verified first part', async () => {
  const url = '/api/v1/exports/day-1';
  const { host, nodes, calls, urls, server, get: appFetch } = page(url);
  server.intercept = path => {
    if (path.endsWith('/parts/1')) throw new Error('private detail');
  };
  const dispose = mountDownload(host, ready, (path, init) => appFetch('/api/v1' + path, init));
  const [button, link, status] = nodes;
  await button.onclick();
  assert.match(button.textContent, /Resume/);
  assert.match(status.textContent, /1 of 2/);
  assert.doesNotMatch(status.textContent, /private detail/);
  assert.equal(link.hidden, true);
  assert.equal(urls.size, 0);
  server.intercept = () => undefined;
  await button.onclick();
  assert.deepEqual(calls.map(c => c.path), [
    url, url + '/parts/0', url + '/parts/1', url, url + '/parts/1', url,
  ]);
  assertDownloadRequests(calls);
  assert.equal(await urls.get(link.href).text(), csv);
  dispose();
  assert.ok(calls.every(call => call.signal.aborted));
});

test('a replaced receipt, denied read or redirect cannot produce a save link', async () => {
  for (const reply of [undefined, new Response(null, { status: 404 }), new Response(null, { status: 302 })]) {
    const { host, nodes, urls, server, get } = page();
    server.intercept = () => reply;
    const selected = reply ? ready : { ...ready, sha256: hash('different saved bytes') };
    const dispose = mountDownload(host, selected, get);
    const [button, link, status] = nodes;
    await button.onclick();
    assert.equal(urls.size, 0);
    assert.equal(link.href, undefined);
    assert.equal(button.disabled, true);
    assert.match(status.textContent, /unavailable/);
    dispose();
  }
});

test('sign-out during the final receipt check discards late bytes even if fetch ignores abort', async () => {
  const { host, nodes, calls, urls, timers, server, get } = page();
  const reached = Promise.withResolvers();
  const late = Promise.withResolvers();
  server.intercept = path => {
    if (path === base && calls.length > 1) {
      reached.resolve();
      return late.promise;
    }
  };
  const dispose = mountDownload(host, ready, get);
  const running = nodes[0].onclick();
  await reached.promise;
  dispose();
  assert.equal(calls.at(-1).signal.aborted, true);
  late.resolve(Response.json(ready));
  await running;
  assert.deepEqual(nodes, []);
  assert.equal(urls.size + timers.size, 0);
});

test('switching reports in the same host revokes the old link and clears its timer', async () => {
  const { host, nodes, urls, timers, get } = page();
  const first = mountDownload(host, ready, get);
  const [button, link] = nodes;
  await button.onclick();
  assert.equal(urls.size, 1);
  const second = mountDownload(host, { ...ready, id: 'day-2' }, get);
  first();
  assert.equal(link.href, undefined);
  assert.equal(urls.size + timers.size, 0);
  assert.equal(nodes.length, 3);
  assert.equal(nodes[1].hidden, true);
  second();
});

test('do not read any parts if the selected ready receipt has changed', async () => {
  for (const changed of [{ rows: 1002 }, { bytes: ready.bytes + 1 }, { sha256: hash('not this file') }]) {
    const { host, get, calls, nodes, urls } = page();
    const selected = { ...ready, ...changed };
    const dispose = mountDownload(host, selected, get);
    Object.assign(selected, ready); // Changing the caller's object cannot replace the selection.
    await nodes[0].onclick();
    assert.deepEqual(calls.map(call => call.path), [base]);
    assert.equal(urls.size, 0);
    assert.equal(nodes[1].hidden, true);
    assert.match(nodes[2].textContent, /unavailable/);
    dispose();
  }
});

test('keep keyboard focus on the action as it changes', async () => {
  const { host, get, nodes, timers } = page();
  const dispose = mountDownload(host, ready, get);
  const [button, link] = nodes;
  for (const control of [button, link]) {
    control.focus = () => { host.ownerDocument.activeElement = control; };
  }
  button.focus();
  await button.onclick();
  assert.equal(host.ownerDocument.activeElement, link);
  [...timers.keys()][0]();
  assert.equal(host.ownerDocument.activeElement, button);
  await button.onclick();
  const other = {};
  host.ownerDocument.activeElement = other;
  [...timers.keys()][0]();
  assert.equal(host.ownerDocument.activeElement, other);
  dispose();
});
