import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { closeSync, mkdtempSync, openSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { runSizing } from "../../worker-pilot/size.mjs";

const script = join(import.meta.dirname, "replay-pair.mjs");
const marker = "PRIVATE-TRIAL-RESULT";
const trial = calculationMs => JSON.stringify({
  mode: "temporary", id: "try-1", before: "pending", after: "succeeded",
  result: { marker }, queue: { pending: 0, completed: 1 }, calculationMs,
}) + "\n";

async function summary(arrivals = "0,0", a = 69.1, b = 30, deadlineMs = 80) {
  const pair = await runSizing([String(deadlineMs), "2","--trial-arrivals", arrivals], [Buffer.from(trial(a) + trial(b))]);
  return JSON.stringify(pair) + "\n";
}

function run(input, args = [], fd) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [script, ...args], {
    encoding: "utf8", input, timeout: 4_000, env: {}, stdio: ["pipe", "pipe", "pipe", fd ?? "ignore"],
  });
  assert.doesNotMatch(stdout + stderr, /PRIVATE-TRIAL-RESULT|https?:|<script|\.mjs:\d/);
  return { status, stdout, stderr };
}

test("convert the original size summary to two numeric planner jobs in arrival order", async () => {
  for (const [a, b] of [[69.1, 30], [30, 69.1], [0, 0.01], [86400000, 86400000]]) {
    const data = await summary("0,0", a, b);
    const { status, stdout, stderr } = run(data, ["--mcp", "75"]);
    assert.equal(status, 0);
    assert.equal(stderr, "");
    assert.deepEqual(JSON.parse(stdout), {
      source: "timings", deadlineMs: 75, maxWorkers: 2,
      jobs: [a, b].map(ms => ({ arrivalMs: 0, runMs: Math.max(1, Math.ceil(ms)) })),
    });
  }
  assert.match(run(await summary()).stdout, /80 ms\. Two workers needed/);
});

test("try several deadlines without rerunning the work", async t => {
  const dir = mkdtempSync(join(tmpdir(), "pair-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "pair.json");
  writeFileSync(file, await summary());
  const fd = openSync(file, "r");
  try {
    const { status, stdout, stderr } = run("100\n99\n70\n69\n\n", ["--ask"], fd);
    assert.equal(status, 0);
    assert.equal(stderr, "");
    assert.match(stdout, /100 ms\. One worker fits/);
    assert.match(stdout, /99 ms\. Two workers needed/);
    assert.match(stdout, /70 ms\. Two workers needed/);
    assert.match(stdout, /69 ms\. Run time alone is too long/);
  } finally {
    closeSync(fd);
  }
});

test("find the smallest gap that lets one worker finish both on time", async () => {
  const max = 86400000;
  for (const [a, b, ms, gap] of [
    [90000, 45000, 100000, 35000], [45000, 90000, 100000, 35000],
    [69.1, 30, 101, 0], [69.1, 30, 100, 0], [69.1, 30, 99, 1],
    [69.1, 30, 70, 30], [30, 69.1, 70, 30],
    [0, 0.01, 2, 0], [0, 0.01, 1, 1], [max, 1, max, 1], [max, max, max, max],
  ]) {
    const { status, stdout, stderr } = run(await summary("0,0", a, b), ["--spacing", String(ms)]);
    assert.equal(status, 0);
    assert.equal(stderr, "");
    assert.ok(stdout.includes(`\nMinimum gap ${gap} ms`), stdout);
    const wait = Math.max(1, Math.ceil(a)) - gap;
    const runMs = Math.max(1, Math.ceil(b));
    assert.ok(stdout.includes(`waits ${wait} ms and runs for ${runMs} ms. Total time from arrival ${wait + runMs} ms.`), stdout);
    assert.ok(wait >= 0 && wait + runMs <= ms);
    assert.match(stdout, /estimate covers two reports/);
    // Check the expected gaps through the separate trial-arrivals path too.
    assert.equal(JSON.parse(await summary(`0,${gap}`, a, b, ms)).firstOnTimeSlots, 1);
    if (gap) assert.equal(JSON.parse(await summary(`0,${gap - 1}`, a, b, ms)).firstOnTimeSlots, 2);
  }
  // Without an argument, use the deadline in the summary.
  const { status, stdout } = run(await summary(), ["--spacing"]);
  assert.equal(status, 0);
  assert.match(stdout, /Minimum gap 20 ms/);
});

test("name each report that is too slow alone", async () => {
  for (const [a, b, ms, answer] of [
    [69.1, 30, 69, "The first report needs"], [30, 69.1, 69, "The second report needs"],
    [69.1, 30, 29, "Both reports need"], [90000, 45000, 89999, "The first report needs"],
    [86400000, 86400000, 86399999, "Both reports need"],
  ]) {
    const { status, stdout, stderr } = run(await summary("0,0", a, b), ["--spacing", String(ms)]);
    assert.equal(status, 0);
    assert.equal(stderr, "");
    assert.ok(stdout.includes(`No gap works. ${answer} a shorter calculation even with a dedicated worker.`), stdout);
    assert.doesNotMatch(stdout, /Minimum gap/);
  }
});

test("reject invalid spacing arguments and summaries", async () => {
  const good = await summary();
  for (const args of [
    ["--spacing", "0"], ["--spacing", "01"], ["--spacing", "-1"], ["--spacing", "1.5"], ["--spacing", "1e3"],
    ["--spacing", "86400001"], ["--spacing", ""], ["--spacing", marker], ["--spacing", "100", "100"],
    ["100", "--spacing"], ["--spacing", "--spacing"], ["--spacing", "--mcp"], ["--mcp", "--spacing"],
    ["--spacing", "--ask"], ["--ask", "--spacing"], ["--mcp", "--spacing", "100"], ["--spacing", "100", "--mcp"],
  ]) {
    const { status, stdout, stderr } = run(good, args);
    assert.equal(status, 1);
    assert.equal(stdout, "");
    assert.equal(stderr, "Use node replay-pair.mjs --spacing [DEADLINE_MS] < pair.json without --mcp or --ask\n");
  }
  for (const bad of [await summary("0,10"), trial(70) + trial(30), good.trim(), good + good, marker.repeat(50), ""]) {
    const { status, stdout, stderr } = run(bad, ["--spacing", "100"]);
    assert.equal(status, 1);
    assert.equal(stdout, "");
    assert.equal(stderr, "Use only the unchanged output of --size MS 2 --trial-arrivals 0,0. Keep raw trial results private.\n");
  }
});

test("the largest summaries fit the 512-byte input cap", async () => {
  for (const [a, b, ms] of [
    [86400000, 86400000, 86399999], [86400000, 86399999, 86399998],
    [86399999, 86400000, 86399998], [86400000, 86400000, 86400000],
  ]) {
    const data = await summary("0,0", a, b, ms);
    assert.ok(Buffer.byteLength(data) <= 512, `${Buffer.byteLength(data)} bytes`);
    assert.equal(run(data, ["--spacing"]).status, 0);
  }
});

test("reject staggered arrivals, private records, altered summaries and unrelated content", async () => {
  const good = await summary();
  for (const bad of [
    await summary("0,10"), await summary("1,1"), trial(70) + trial(30),
    good.replace('"count":2', '"count":2,"count":2'), good.replace('"late":1', '"late":0'),
    good.replace("{", '{"result":"' + marker + '",'), good.trim(), good + good,
    "<script>" + marker, "https://example.invalid/" + marker, marker.repeat(50), "",
  ]) {
    const { status, stdout, stderr } = run(bad, ["--mcp"]);
    assert.equal(status, 1);
    assert.equal(stdout, "");
    assert.match(stderr, /^Use only the unchanged output/);
  }
  for (const arg of ["0", "1e3", "86400001", marker]) {
    const { status, stdout } = run(good, [arg]);
    assert.equal(status, 1);
    assert.equal(stdout, "");
  }
});
