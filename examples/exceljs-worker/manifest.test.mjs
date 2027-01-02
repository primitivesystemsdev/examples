import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { check, fill, publish } from "./manifest.mjs";

const request = { batch: "west-17", parcels: 20_001 };

test("open a new sheet only when there's another parcel", async () => {
  for (const parcels of [1, 10_000, 10_001, 20_000, 20_001]) {
    const sizes = [];
    let count = 0;
    let open = false;
    let done = false;
    await fill({
      addWorksheet(name) {
        assert.equal(open, false);
        assert.equal(name, "Load " + (sizes.length + 1));
        open = true;
        let rows = 0;
        return {
          getColumn: () => ({}),
          addRow(values) {
            assert.ok(open);
            if (!rows) assert.equal(values[0], "Parcel");
            else assert.equal(values[0], String(++count).padStart(18, "0"));
            return { commit() { rows++; } };
          },
          commit() { sizes.push(rows - 1); open = false; },
        };
      },
      async commit() {
        assert.equal(open, false);
        await new Promise(resolve => setImmediate(resolve));
        done = true;
      },
    }, parcels);
    assert.ok(done);
    assert.equal(count, parcels);
    assert.deepEqual(sizes, Array.from({ length: Math.ceil(parcels / 10_000) },
      (_, i) => Math.min(10_000, parcels - i * 10_000)));
  }
});

test("reuse the first complete file and refuse damaged or conflicting results", async t => {
  const root = await mkdtemp(join(import.meta.dirname, ".test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const never = () => assert.fail("unexpected write");
  await assert.rejects(publish({ ...request, batch: "../other" }, root, never), /Expected/);
  await assert.rejects(publish(request, root, async path => {
    await writeFile(path, "unfinished");
    throw new Error("writer stopped");
  }), /writer stopped/);
  assert.deepEqual(await readdir(root), []);

  // The second writer publishes first. The first must return that same receipt.
  let winner;
  const other = await publish(request, root, async path => {
    await writeFile(path, "other bytes");
    winner = await publish(request, root, file => writeFile(file, "winner"));
  });
  assert.deepEqual(other, winner);
  assert.deepEqual(await publish(request, root, never), winner);
  const file = join(root, request.batch, "parcels.xlsx");
  assert.equal(await readFile(file, "utf8"), "winner");
  await assert.rejects(publish({ ...request, parcels: 10 }, root, never), /changed/);
  await writeFile(file, "alter!");
  await assert.rejects(check(request, root), /changed/);
  await assert.rejects(publish(request, root, never), /changed/);
  assert.equal(await readFile(file, "utf8"), "alter!");
});
