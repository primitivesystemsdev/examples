// Real Drizzle queries with scripted pg replies. No database, network or credentials.
import assert from "node:assert/strict";
import test from "node:test";
import { drizzle } from "drizzle-orm/node-postgres";
import { checkIndex, indexPage, requestIndex } from "./index.mts";

const key = { owner: "alice", batch: "0d498590-a15a-427e-9521-76d724b5fc36" };
const { batch, owner } = key;
const ok = id => ({ success: true, id: String(id) });

function fixture(count, requested = true) {
  let after = 0, done = false;
  const db = () => drizzle({
    async query({ text }, values) {
      if (text.startsWith('select "batch", "owner"')) {
        assert.match(text, /where .*"owner" = \$1 and .*"batch" = \$2/);
        const found = values[0] === owner && values[1] === batch;
        return { rows: found ? [[batch, owner, requested, after, done]] : [] };
      }
      if (text.includes('set "requested"')) {
        assert.match(text, /where .*"owner" = \$2 and .*"batch" = \$3.*"requested" = \$4/);
        assert.deepEqual(values, [true, owner, batch, false]);
        if (requested) return { rows: [] };
        requested = true;
        return { rows: [[batch]] };
      }
      if (text.includes('from "catalog_books"')) {
        assert.match(text, /where .*"batch" = \$1 and .*"id" > \$2.*order by .*"id" limit \$3/);
        assert.deepEqual(values, [batch, after, 100]);
        return { rows: Array.from({ length: Math.min(100, count - after) }, (_, n) => {
          const id = after + n + 1;
          return [batch, id, { title: "Book " + id }];
        }) };
      }
      assert.match(text, /set "after_id" = \$1, "done" = \$2 where .*"owner" = \$3 and .*"batch" = \$4.*"after_id" = \$5.*"done" = \$6/);
      assert.deepEqual(values.slice(2, 4), [owner, batch]);
      if (after !== values[4] || done !== values[5]) return { rows: [] };
      [after, done] = values;
      return { rows: [[batch]] };
    },
  });
  return db;
}

test("lose the approval reply, restart, then replay only the unconfirmed page", async () => {
  const db = fixture(102, false);
  assert.equal((await indexPage(db(), key, assert.fail)).status, "ready");
  await requestIndex(db(), key); // Drop the response.
  assert.equal((await checkIndex(db(), key)).status, "pending");
  assert.equal((await indexPage(db(), { ...key, owner: "bob" }, assert.fail)).status, "missing");
  await assert.rejects(requestIndex(db(), key), /original/);

  const indexed = new Map();
  const pages = [];
  async function send(name, docs, options, control) {
    assert.equal(name, "books_" + batch);
    assert.deepEqual(options, { action: "upsert", return_id: true, dirty_values: "reject" });
    assert.ok(control.abortSignal instanceof AbortSignal);
    pages.push(docs);
    for (const doc of docs) indexed.set(doc.id, doc);
    if (pages.length === 2) throw new Error("Lost import reply");
    return docs.map(doc => ok(doc.id));
  }
  assert.equal((await indexPage(db(), key, send)).after, 100);
  await assert.rejects(indexPage(db(), key, send), /Lost import/);
  assert.deepEqual(await checkIndex(db(), key), { status: "pending", batch, after: 100 });
  await indexPage(db(), key, send);
  assert.deepEqual(pages.map(page => page.length), [100, 2, 2]);
  assert.deepEqual(pages[1], pages[2]);
  assert.equal(indexed.size, 102);
  assert.deepEqual(await indexPage(db(), key, assert.fail), { status: "indexed", batch, after: 102 });
});

test("never advance on missing, rejected or mismatched results", async () => {
  const db = fixture(2);
  for (const result of [[ok(1)], [ok(1), { success: false }], [ok(2), ok(1)]]) {
    await assert.rejects(indexPage(db(), key, async () => result), /Incomplete import/);
    assert.equal((await checkIndex(db(), key)).after, 0);
  }
});

test("a late page cannot rewind a completed batch", async () => {
  const db = fixture(100);
  const send = async (_, docs) => docs.map(doc => ok(doc.id));
  await assert.rejects(indexPage(db(), key, async (name, docs) => {
    await indexPage(db(), key, send);
    assert.equal((await indexPage(db(), key, assert.fail)).status, "indexed");
    return send(name, docs);
  }), /checkpoint changed/);
  assert.deepEqual(await checkIndex(db(), key), { status: "indexed", batch, after: 100 });
});
