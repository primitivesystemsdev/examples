// Rehearse the synthetic approval in a private directory, never in an existing worker.
import { spawnSync } from "node:child_process";
import {
  copyFileSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, sep } from "node:path";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const key = "bf7385b4635e49938898853697a583d2"; // The approval in visit.mts.
const finished = "200 succeeded, 6.23% stockout risk";
let scratch;
let attemptedSave = false;
let step = "Use node rehearse.mjs without arguments.";

// Choose the nearest installation, including linked packages. Never switch versions on failure.
function installed(name, version, entry) {
  step = `Check the local installation of ${name}@${version}.`;
  for (let dir = here; ; dir = dirname(dir)) {
    const root = join(dir, "node_modules", name);
    if (lstatSync(root, { throwIfNoEntry: false })) {
      const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
      if (pkg.name !== name || pkg.version !== version) throw new Error();
      return realpathSync(join(root, entry));
    }
    if (dir === dirname(dir)) throw new Error();
  }
}

// Start a fresh process for each step. Never inherit application keys or print child diagnostics.
function run(label, args, expected, input = "") {
  step = `${label} failed. Stop and inspect the rehearsal.`;
  const child = spawnSync(process.execPath, args, {
    cwd: scratch, encoding: "utf8", input, timeout: 90_000, env: { TMPDIR: scratch },
    stdio: ["pipe", expected === undefined ? "ignore" : "pipe", "ignore"],
  });
  if (child.error || child.status !== 0 ||
      (expected !== undefined && child.stdout.trim() !== expected)) throw new Error();
  console.log(`${label}: ${expected ?? "done"}`);
}

try {
  if (process.argv.length !== 2) throw new Error();
  const hono = installed("hono", "5.0.5", "dist/index.js");
  const worker = installed("@primitivesystemsdev/first-worker", "0.49.0", "examples/first-worker.mjs");
  step = "Use a writable temporary directory outside this example.";
  const parent = realpathSync(tmpdir());
  if (parent === here || parent.startsWith(here + sep)) throw new Error();
  scratch = mkdtempSync(join(parent, "hono-forecast-"));
  console.log(`Temporary rehearsal: ${scratch}`);
  step = "Check visit.mts, routes.mts and watch.mjs beside rehearse.mjs.";
  for (const file of ["visit.mts", "routes.mts", "watch.mjs"]) {
    if (!lstatSync(join(here, file)).isFile()) throw new Error();
    copyFileSync(join(here, file), join(scratch, file));
  }
  // Point the copies at Hono's actual ESM entry without linking the original tree into scratch.
  const shim = join(scratch, "node_modules/hono");
  mkdirSync(shim, { recursive: true });
  writeFileSync(join(shim, "package.json"), '{"name":"hono","type":"module","exports":"./index.mjs"}\n');
  writeFileSync(join(shim, "index.mjs"), `export { Hono } from ${JSON.stringify(pathToFileURL(hono).href)};\n`);

  run("Generate", [worker, "--init", "--forecast"]);
  const sample = readFileSync(join(scratch, "forecast-worker/sample.json"));
  attemptedSave = true;
  run("Save, reply discarded", ["visit.mts", "save"]);
  run("Read after lost save reply", ["visit.mts", "read"], "202 pending");
  run("Pickup, reply discarded",
    ["forecast-worker/first-job/worker.mjs", "work-checked", key, "--timeout-ms", "60000"], undefined, sample);
  run("Read after lost pickup reply", ["visit.mts", "read"], finished);
  run("Read again", ["visit.mts", "read"], finished);

  attemptedSave = false;
  step = "Could not remove the temporary rehearsal.";
  rmSync(scratch, { recursive: true });
  console.log("Rehearsal passed. One save, one pickup. Scratch directory removed.");
} catch {
  console.error(step);
  if (scratch) console.error(`Check the temporary directory: ${scratch}`);
  if (attemptedSave) console.error("Run node visit.mts read there first. Do not save again.");
  process.exitCode = 1;
}
