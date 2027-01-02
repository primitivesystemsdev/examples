import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import { copyFileSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { replay } from "./replay.mjs";

function directory(t) {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), "staged-cases-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("a fresh worker distinguishes parsing, calculation and answer failures", async t => {
  const entry = join(directory(t), "check.mts");
  writeFileSync(entry, `
    let calls = 0;
    export default {
      name: "test", timeoutSeconds: 30, maxAttempts: 1,
      input: { parse(input: { n: number }) {
        if (input.n > 1000) throw Error("hidden");
        if (input.n === 0) input.n = 1;
        return input;
      } },
      run({ n }: { n: number }) {
        if (++calls > 1 || n < 0) throw Error("hidden");
        if (n === 2) return null;
        if (n === 3) return { artifactId: "hidden" };
        if (n === 4) return "x".repeat(65535);
        if (n === 5) return { n: NaN };
        if (n === 6) console.log("hidden");
        return { n };
      },
    };
  `);
  const check = (n, expected = { n }) => replay({ entry, name: "test", timeoutSeconds: 30, input: { n }, expected }, 5000);
  assert.equal(await check(1000), "matched");
  assert.equal(await check(1001), "parser");
  assert.equal(await check(0), "parser");
  assert.equal(await check(-1), "calculation");
  for (const n of [2, 3, 4, 5]) assert.equal(await check(n), "inline");
  assert.equal(await check(6), "worker");
  assert.equal(await check(1, { n: 2 }), "different");
  assert.equal(await check(1), "matched");
});

test("one real First Worker stage handles the tie and refuses 1,001 items without another save", t => {
  const cwd = directory(t);
  const here = import.meta.dirname;
  const first = join(here, "../first-worker.mjs");
  const checker = join(here, "check.mjs");
  const file = name => join(cwd, name);
  const read = name => readFileSync(file(name));
  for (const name of ["quote.mts", "order.json", "expected.json"]) {
    copyFileSync(join(here, "../shipping-quote", name), file(name));
  }
  for (const name of ["tie.json", "tie-expected.json"]) copyFileSync(join(here, name), file(name));
  const sample = read("order.json");
  function call(args, input = "", success = true) {
    const p = spawnSync(process.execPath, args, { cwd, env: { TMPDIR: cwd }, input, encoding: "utf8", timeout: 15000 });
    assert.equal(p.status, success ? 0 : 1, p.stderr);
    if (success) return p.stdout;
    assert.equal(p.stdout, "");
    return p.stderr;
  }
  const worker = "first-job/worker.mjs";
  const id = "parcel-4";
  call([first, "--init", "--from", "./quote.mts#quote"]);
  call([worker, "request", id], sample); // Drop the reply and reopen the same queue.
  assert.equal(JSON.parse(call([worker, "confirm", id], sample)).status, "pending");
  call([worker, "work-checked", id], sample);
  const queue = read("first-job/requests.sqlite");
  const stage = [id, "measure", "review", "--timeout-seconds", "120"];
  call([first, "--stage-job", ...stage], sample);
  call([first, "--check-stage", ...stage], sample);
  assert.deepEqual(JSON.parse(call([first, "--compare-job", "review", "--timeout-seconds", "120"], sample)),
    { mode: "local", matchesSavedResult: true, job: "measure" });
  const args = [checker, "--run-trusted", "review", "order.json", "expected.json", "tie.json", "tie-expected.json"];
  const proof = read("review/comparison.json");
  const result = JSON.parse(call(args));
  assert.equal(result.savedAnswerMatches, true);
  assert.equal(result.additionalMatches, 1);
  assert.equal(result.comparisonSha256, hash("sha256", proof));
  assert.match(call([...args, "order.json", "expected.json"], "", false), /Case 3.*repeats/);
  writeFileSync(file("wrong.json"), '{"totalCents":6,"ends":[2,3]}');
  assert.match(call([...args.slice(0, -1), "wrong.json"], "", false), /Case 2.*differs/);
  const limit = [...args, "batch.json", "one-box.json"];
  for (const count of [1000, 1001]) {
    writeFileSync(file("batch.json"), JSON.stringify({ grams: Array(count).fill(1), boxes: [{ capacityGrams: 2000, priceCents: 2 }] }));
    writeFileSync(file("one-box.json"), JSON.stringify({ totalCents: 2, ends: [count] }));
    if (count === 1000) assert.equal(JSON.parse(call(limit)).additionalMatches, 2);
    else assert.match(call(limit, "", false), /Case 3.*parser/);
  }
  const saved = call([worker, "result-checked", id], sample);
  const { rehearsal } = JSON.parse(call([first, "--check-answer", "review", "order.json", "--rehearse"], saved));
  assert.deepEqual(rehearsal, { simulationOnly: true, receiptSaved: { simulatedRuns: 1, reopened: "unverified" },
    replyLost: { simulatedRuns: 1, reopened: "unknown" } });
  assert.deepEqual(read("first-job/requests.sqlite"), queue);
  assert.deepEqual(read("review/comparison.json"), proof);
  writeFileSync(file("order.json"), Buffer.concat([sample, Buffer.from("\n")]));
  assert.match(call(args, "", false), /Case 1.*exact original/);
  writeFileSync(file("review/jobs/measure.ts"), "throw Error('hidden')");
  assert.match(call(args, "", false), /--check-stage/);
});
