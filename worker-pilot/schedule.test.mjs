// Run from the checkout root with node --test worker-pilot/schedule.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./schedule.mjs", import.meta.url));
const trace = "0,18000\n6000,18000\n12000,18000\n";
const run = (args, input) => spawnSync(process.execPath, [script, ...args], {
  input, encoding: "utf8", timeout: 10_000, maxBuffer: 2 * 1024 * 1024,
});
function schedule(deadline, slots, input = trace) {
  const { status, stdout, stderr } = run([String(deadline), String(slots)], input);
  assert.equal(status, 0, stderr);
  assert.equal(stderr, "");
  return stdout;
}

test("each arrival starts a new deadline and an exact finish is on time", () => {
  assert.equal(schedule(24000, 2), [
    "row,slot,arrivalMs,startMs,finishMs,dueMs,waitMs,runMs,totalMs,lateMs,outcome",
    "1,1,0,0,18000,24000,0,18000,18000,0,on_time",
    "2,2,6000,6000,24000,30000,0,18000,18000,0,on_time",
    "3,1,12000,18000,36000,36000,6000,18000,24000,0,on_time",
    "",
  ].join("\n"));
});

test("a third slot clears the wait but cannot shorten an 18-second run", () => {
  assert.ok(schedule(23999, 2).endsWith("3,1,12000,18000,36000,35999,6000,18000,24000,1,queue_delay\n"));
  assert.ok(schedule(23999, 3).endsWith("3,3,12000,12000,30000,35999,0,18000,18000,0,on_time\n"));
  assert.ok(schedule(17999, 2).endsWith("3,1,12000,18000,36000,29999,6000,18000,24000,6001,run_too_long\n"));
  assert.equal(schedule(17999, 3).match(/,1,run_too_long$/gm).length, 3);
});

test("reports the whole window in input order, including tied arrivals", () => {
  const lines = schedule(1, 1, "0,1\r\n".repeat(10000)).trimEnd().split("\n");
  assert.equal(lines.length, 10001);
  assert.equal(lines.at(-1), "10000,1,0,9999,10000,1,9999,1,10000,9999,queue_delay");
});

test("invalid arguments or a bad final row produce no partial CSV or private values", () => {
  for (const args of [[], ["1"], ["0", "1"], ["86400001", "1"], ["1", "65"],
    ["1", "01"], ["1e3", "1"], ["1", "1", "private"]]) {
    const { status, stdout, stderr } = run(args, trace);
    assert.equal(status, 1);
    assert.equal(stdout, "");
    assert.match(stderr, /^Usage:/);
    assert.doesNotMatch(stderr, /private/);
  }
  for (const bad of ["", trace + "private,42", trace + "0,1", "\uFEFF" + trace,
    Buffer.from([48, 44, 255]), "0,1\n".repeat(10001), "x".repeat(262145)]) {
    const { status, stdout, stderr } = run(["1", "1"], bad);
    assert.equal(status, 1);
    assert.equal(stdout, "");
    assert.doesNotMatch(stderr, /private/);
  }
});
