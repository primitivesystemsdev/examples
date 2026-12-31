import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ReportThread } from "./report-runtime.mjs";

test("only a fresh approval offers a send button", () => {
  const render = report => renderToStaticMarkup(createElement(ReportThread, {
    report, save: () => assert.fail("rendering must never submit"),
  }));
  assert.match(render(null), /<button/);
  for (const status of ["sending", "unknown", "pending"]) {
    assert.doesNotMatch(render({ status }), /<button/);
  }
});

test("only a pending or unknown report offers a check, and rendering never runs it", () => {
  const render = report => renderToStaticMarkup(createElement(ReportThread, {
    report,
    save: () => assert.fail("rendering must never submit"),
    onCheck: () => assert.fail("rendering must never read"),
  }));
  for (const status of ["pending", "unknown"]) {
    assert.match(render({ status }), /<button type="button">Check saved request<\/button>$/);
  }
  const succeeded = { status: "succeeded", result: { stockouts: 623, trials: 10000 } };
  for (const report of [null, { status: "sending" }, succeeded]) {
    assert.doesNotMatch(render(report), /Check saved request/);
  }
});

test("a fresh assistant-ui thread recovers one report after a lost response", t => {
  // Keep dependency resolution local. Never touch a developer's live forecast-worker.
  const cwd = mkdtempSync(join(import.meta.dirname, ".test-report-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const file of ["demo.mjs", "report-runtime.mjs"]) {
    copyFileSync(join(import.meta.dirname, file), join(cwd, file));
  }

  const run = (...args) => execFileSync(process.execPath, args, {
    cwd, encoding: "utf8", stdio: "pipe", timeout: 15000,
  });
  const cli = import.meta.resolve("@primitivesystemsdev/first-worker/examples/first-worker.mjs");
  run(fileURLToPath(cli), "--init", "--forecast");
  const check = () => JSON.parse(run("demo.mjs", "check"));
  const send = () => JSON.parse(run("demo.mjs", "send"));
  const work = (...args) => JSON.parse(run("forecast-worker/first-job/worker.mjs", ...args));
  const queue = join(cwd, "forecast-worker/first-job/requests.sqlite");
  const sample = join(cwd, "forecast-worker/sample.json");

  assert.throws(check, /Could not confirm/);
  assert.equal(existsSync(queue), false);
  assert.deepEqual(send(), { posts: 1, reply: "discarded" });
  const stage = () => run("demo.mjs", "stage");
  const compare = () => JSON.parse(run("demo.mjs", "compare"));
  const review = join(cwd, "forecast-worker/review");
  const pending = readFileSync(queue);
  assert.throws(stage, /Check restock-1/);
  assert.equal(existsSync(review), false);
  assert.throws(send, /Already attempted/);
  const first = check();
  assert.equal(first.status, "pending");
  assert.match(first.html, /Forecast saved/);
  assert.deepEqual(work("summary"), { pending: 1, completed: 0 });
  assert.deepEqual(readFileSync(queue), pending);

  const done = work("work-checked", "restock-1", "--input-file", sample);
  assert.equal(done.status, "succeeded");
  const saved = readFileSync(queue);
  const restored = check();
  assert.equal(restored.status, "succeeded");
  assert.equal(restored.html, '<ol><li data-role="user">Will 350 units last the month?</li>' +
    '<li data-role="assistant">Demand exceeded stock in 623 of 10,000 simulated months.</li></ol>');
  assert.deepEqual(check(), restored);
  assert.deepEqual(work("summary"), { pending: 0, completed: 1 });

  stage();
  assert.throws(stage, /Check restock-1/); // Preserve an existing review.
  assert.deepEqual(compare(), {
    mode: "local", matchesSavedResult: true, job: "measure", localId: "restock-1",
    answer: { trials: 10000, stockouts: 623, totalShortfall: 9774 },
  });
  const proof = join(review, "comparison.json");
  const original = readFileSync(proof);
  writeFileSync(proof, JSON.stringify({ ...JSON.parse(original), resultSha256: "0".repeat(64) }));
  assert.throws(compare, /No comparison ran/);
  writeFileSync(proof, original);

  writeFileSync(sample, readFileSync(sample, "utf8").replace("350", "351"));
  assert.throws(check, /Restore the original/);
  assert.throws(compare, /Restore the original/);
  assert.deepEqual(readFileSync(queue), saved);
});
