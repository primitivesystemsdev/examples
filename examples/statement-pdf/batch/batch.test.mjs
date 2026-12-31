import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { snapshot } from "../fixture.mjs";
import { render } from "../jobs/statements.ts";
import { readStatement, runBatch } from "./batch.mjs";

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "batch-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const statements = ["AC-00001", "AC-00002", "AC-00003"].map((account) => ({
    ...snapshot, account, sites: [{ ...snapshot.sites[0] }],
  }));
  const approved = { owner: "north", revision: "nov-r1", statements };
  return { folder: join(dir, "reports"), approved, load: () => approved };
}

test("recover the prefix, render only the rest and read each approved file", async (t) => {
  const { folder, approved, load } = fixture(t);
  await runBatch(folder, load, "start", 1); // discard reply
  await assert.rejects(runBatch(folder, load, "start"), { code: "EEXIST" });
  assert.equal(await readStatement(folder, load, "AC-00002"), null);
  assert.equal((await runBatch(folder, load, "check")).remaining, 2);
  assert.deepEqual(await runBatch(folder, load, "resume"),
    { total: 3, reused: 1, written: 2, remaining: 0 });
  assert.equal((await runBatch(folder, load, "resume")).written, 0);
  for (const input of approved.statements) {
    const expected = await render(input, new AbortController().signal);
    assert.deepEqual(await readStatement(folder, load, input.account), Buffer.from(expected));
  }
});

test("bind the owner, revision, order and unrendered inputs, and recheck before writing or reading", async (t) => {
  const { folder, approved, load } = fixture(t);
  await runBatch(folder, load, "start", 1);
  const changed = structuredClone(approved);
  changed.statements[2].sites[0].picked++;
  for (const other of [null, { ...approved, owner: "south" }, { ...approved, revision: "nov-r2" },
    { ...approved, statements: approved.statements.toReversed() }, changed]) {
    await assert.rejects(runBatch(folder, () => other, "resume"));
    await assert.rejects(readStatement(folder, () => other, "AC-00001"));
  }
  let grants = [approved, approved, null];
  await assert.rejects(runBatch(folder, () => grants.shift(), "resume"), /Approval changed/);
  grants = [approved, null];
  await assert.rejects(readStatement(folder, () => grants.shift(), "AC-00001"), /Approval changed/);
  assert.equal((await runBatch(folder, load, "check")).remaining, 2);
});

test("stop on conflicts or damage before rendering another file", async (t) => {
  const { folder, load } = fixture(t);
  await runBatch(folder, load, "start", 2);
  const names = readdirSync(folder).sort();
  const first = join(folder, names[0]);
  const other = join(folder, "unexpected.pdf");
  renameSync(first, other);
  await assert.rejects(runBatch(folder, load, "resume"));
  await assert.rejects(readStatement(folder, load, "AC-00003"));
  renameSync(other, first);
  writeFileSync(first, "%PDF-partial");
  await assert.rejects(runBatch(folder, load, "resume"));
  await assert.rejects(readStatement(folder, load, "AC-00001"));
  assert.deepEqual(readdirSync(folder).sort(), names);
  writeFileSync(join(folder, "batch.sha256"), "interrupted");
  await assert.rejects(runBatch(folder, load, "resume"), /Wrong batch/);
});
