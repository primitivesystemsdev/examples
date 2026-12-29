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

async function summary(arrivals = "0,0", a = 69.1, b = 30) {
  const pair = await runSizing(["80", "2", "--trial-arrivals", arrivals], [Buffer.from(trial(a) + trial(b))]);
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
