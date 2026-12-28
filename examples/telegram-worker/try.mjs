import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { simulate } from "./staff.mjs";

const args = process.argv.slice(2);
if (args.length !== 1 || !/^[2-5]$/.test(args[0])) {
  console.error("Usage: node try.mjs <counters> (2, 3, 4 or 5)");
  process.exit(2);
}
const cli = join(import.meta.dirname, "node_modules/.bin/primitive-first-worker");
if (!existsSync(cli)) {
  console.error("Install the locked packages first. See the Telegram worker README.");
  process.exit(2);
}

// Keep the trial away from the bot's queue. Each call starts a new Node process.
process.umask(0o077);
const cwd = mkdtempSync(join(tmpdir(), "staff-report-"));
try {
  for (const file of ["staff.mjs", "report.mjs"]) {
    copyFileSync(join(import.meta.dirname, file), join(cwd, file));
  }
  const node = (...args) => execFileSync(process.execPath, args, {
    cwd, env: {}, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], timeout: 35_000,
  });
  node(cli, "--init", "--from", "./staff.mjs#simulate");
  const work = () => JSON.parse(node("first-job/worker.mjs", "work-next"));

  // Same function as /staff, with a synthetic bot and customer.
  const counters = Number(args[0]);
  const client = () => JSON.parse(node("--input-type=module", "--eval", `
    import { report } from "./report.mjs";
    console.log(JSON.stringify(await report(7, 101, Number(process.argv[1]))));
  `, args[0]));

  assert.deepEqual(client(), { status: "pending" });
  console.log(`Queued /staff ${counters}. The requesting process has exited.`);
  assert.equal(work().status, "succeeded");
  console.log("The worker finished the report and stopped.");

  const first = client();
  assert.equal(first.status, "ready");
  assert.equal(first.csv.trimEnd().split("\r\n").length, 7);
  assert.deepEqual(first, { status: "ready", ...simulate(counters) });
  console.log(first.caption);
  console.log(first.csv.trimEnd());

  assert.deepEqual(work(), { status: "idle" });
  assert.deepEqual(client(), first);
  assert.deepEqual(work(), { status: "idle" });
  console.log("Same download after restart. No second job pending.");
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
