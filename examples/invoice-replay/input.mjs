// Recreate the input of a finished HTTP demo for bring-a-job/stage.mjs.
// Run from the trusted generated invoice-worker directory. This never submits or runs a job.
import { spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";

const demos = new Map([
  // From invoice-openapi/demo-client.mts
  ["november", { cents: [50, 75, 125], answer: { count: 3, total: 250 } }],
  // From python-invoice-client/invoice.py
  ["max-batch", {
    cents: Array(1_000).fill(100_000_000),
    answer: { count: 1_000, total: 100_000_000_000 },
  }],
]);

let step = "Use node input.mjs november NEW_FILE or node input.mjs max-batch NEW_FILE.";
try {
  const [name, output, ...extra] = process.argv.slice(2);
  const demo = demos.get(name);
  if (!demo || !output || extra.length) throw new Error();

  // Match route.mjs exactly, including the account and compact input bytes.
  const key = hash("sha256", JSON.stringify(["local-demo", name]));
  const input = JSON.stringify(demo.cents);

  step = "Saved answer not verified. Use the original invoice-worker directory and check that this demo finished.";
  const read = spawnSync(process.execPath, ["first-job/worker.mjs", "result-checked", key],
    { env: {}, input, encoding: "utf8", timeout: 10_000, maxBuffer: 16_384 });
  if (read.status !== 0 || !isDeepStrictEqual(JSON.parse(read.stdout), demo.answer)) throw new Error();

  step = "Sample not saved. Choose an unused file path in your private scratch directory.";
  writeFileSync(output, input, { flag: "wx", mode: 0o600 });
  console.log(key);
} catch {
  // Print only the fixed step, never worker output or a path.
  console.error(step);
  process.exitCode = 1;
}
