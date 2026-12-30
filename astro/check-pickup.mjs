// Exercise the real pickup code and file, with a synthetic queue and no browser.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { finishReview } from "./finish-review.mjs";
import job from "./jobs/link-review.ts";
import { input, notes } from "./src/lib/notes.mjs";
import { pickupCode } from "./src/lib/report.mjs";

const measure = process.argv[2] === "--measure";
if (process.argv.length !== (measure ? 3 : 2)) {
  throw new Error("Usage: node check-pickup.mjs [--measure]");
}
let sample;
const root = mkdtempSync(join(tmpdir(), "link-review-"));
try {
  const target = "sqlite/test/edition";
  const version = "edition";
  const id = "run_" + "a".repeat(32);
  const other = "run_" + "b".repeat(32);
  const code = pickupCode(target, id);
  const file = join(root, ".link-review-receipts", code);
  const row = { job: job.name, versionId: version, id, status: "queued" };
  let reads = 0;
  const jobs = { target, version, client: { runs: { async get(requested) {
    reads++;
    assert.equal(requested, id);
    return row;
  } } } };
  const check = () => finishReview([code, "--check"], jobs, assert.fail, root);
  await assert.rejects(check, /private pickup receipt/);
  await assert.rejects(finishReview([code, "--chek"], jobs, assert.fail, root), /Copy the command/);
  assert.equal(reads, 0);

  let launches = 0;
  function run(args, bytes) {
    if (args[0] === "pending") return args.length === 1
      ? { ids: [other], more: true }
      : { ids: [id], more: false };
    assert.deepEqual(args, ["work-checked", id]);
    assert.deepEqual(JSON.parse(bytes), { input, sourceDigest: version });
    assert.equal(readFileSync(file, "utf8"), id);
    if (process.platform !== "win32") assert.equal(statSync(file).mode & 0o077, 0);
    launches++;
    throw new Error("Worker reply lost");
  }
  await assert.rejects(finishReview([code], jobs, run, root), /Worker reply lost/);
  assert.match(await check(), /pending/);
  row.status = "succeeded";
  const signal = new AbortController().signal;
  const start = performance.now();
  row.output = await job.run(input, { signal });
  const calculationMs = performance.now() - start;
  const { pair } = JSON.parse(await check());
  const { best } = row.output;
  if (best === null) {
    assert.equal(pair, null);
  } else {
    assert.ok(pair.left === notes[best.a].title && pair.right === notes[best.b].title);
    assert.equal(pair.tags.length, best.shared);
  }
  assert.equal(launches, 1);
  assert.equal(reads, 2);
  sample = {
    pages: notes.length,
    possiblePairs: notes.length * (notes.length - 1) / 2,
    calculationMs,
    sharedTopics: best?.shared ?? null,
    simulatedPickups: launches,
  };

  row.output = { count: notes.length, best: null };
  assert.deepEqual(JSON.parse(await check()), { pair: null });
  row.output = { count: notes.length, best: { a: 0, b: notes.length, shared: 3 } };
  await assert.rejects(check, /saved result/);
  writeFileSync(file, other);
  await assert.rejects(check, /original edition/);
  await assert.rejects(finishReview([code], jobs, run, root), /private pickup receipt/);
  assert.equal(launches, 1);
  assert.equal(reads, 4);
} finally {
  rmSync(root, { recursive: true, force: true });
}
console.log(measure ? JSON.stringify(sample) :
  "Read the saved result after a lost worker reply without a session or another pickup.");
