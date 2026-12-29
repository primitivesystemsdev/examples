// Exercise the real pickup code and file, with a synthetic queue and no browser.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { finishReview } from "./finish-review.mjs";
import job from "./jobs/link-review.ts";
import { input } from "./src/lib/notes.mjs";
import { pickupCode } from "./src/lib/report.mjs";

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
  row.output = await job.run(input, { signal: new AbortController().signal });
  const result = JSON.parse(await check());
  assert.equal(result.pair.left, "Night portraits");
  assert.equal(result.pair.right, "A steady portrait");
  assert.equal(launches, 1);
  assert.equal(reads, 2);

  row.output = { count: 6, best: null };
  assert.deepEqual(JSON.parse(await check()), { pair: null });
  row.output = { count: 6, best: { a: 0, b: 1, shared: 3 } };
  await assert.rejects(check, /saved result/);
  writeFileSync(file, other);
  await assert.rejects(check, /original edition/);
  await assert.rejects(finishReview([code], jobs, run, root), /private pickup receipt/);
  assert.equal(launches, 1);
  assert.equal(reads, 4);
} finally {
  rmSync(root, { recursive: true, force: true });
}
console.log("Read the saved pair after a lost worker reply without a session or another pickup.");
