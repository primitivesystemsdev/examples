import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { packingReport } from "./report.mjs";

const cli = resolve(process.argv[2] ?? "node_modules/.bin/primitive-first-worker");
const small = { weights: [5, 5, 6], capacity: 10, boxLimit: 2 };
// Only the two orders with the six in the middle need a third box.
assert.deepEqual(await packingReport(small), { orders: 6, overLimit: 2 });
await assert.rejects(packingReport({ ...small, weights: Array(12).fill(1) }), RangeError);

const cwd = mkdtempSync(join(import.meta.dirname, "check-"));
function run(...args) {
  return execFileSync(process.execPath, args, { cwd, encoding: "utf8" });
}
function worker(...args) {
  return JSON.parse(run("first-job/worker.mjs", ...args));
}

try {
  for (const file of ["report.mjs", "sample.json"]) {
    copyFileSync(join(import.meta.dirname, file), join(cwd, file));
  }
  run(cli, "--init", "--from", "./report.mjs#packingReport");
  const job = ["packing-1", "--input-file", "sample.json"];
  run("first-job/worker.mjs", "request", ...job); // Discard the reply.
  assert.equal(worker("confirm", ...job).status, "pending");
  const bytes = readFileSync(join(cwd, "sample.json"), "utf8");
  writeFileSync(join(cwd, "changed.json"), bytes + "\n");
  assert.equal(worker("confirm", "packing-1", "--input-file", "changed.json").status, "conflict");

  run("first-job/worker.mjs", "work-checked", "packing-1",
    "--timeout-ms", "120000", "--input-file", "sample.json");
  assert.equal(worker("confirm", ...job).status, "succeeded");
  // Five exact pairs can be arranged in 2^5 * 5! * 5! ways.
  assert.deepEqual(worker("result-checked", ...job), {
    orders: 3_628_800,
    overLimit: 3_628_800 - 32 * 120 * 120,
  });
  assert.deepEqual(worker("summary"), { pending: 0, completed: 1 });
  console.log("Recovered one packing report after losing both replies.");
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
