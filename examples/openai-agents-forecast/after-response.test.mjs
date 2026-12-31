import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { queueForecast, recoverForecast } from "./after-response.mjs";

const response = { object: "response", id: "resp_week1", status: "completed" };
const event = {
  object: "event", id: "evt_1", created_at: 1800000000,
  type: "response.completed", data: { id: response.id },
};
const owner = "shop-1";
const key = "forecast-week-1";
const input = Buffer.from('{ "seed": 2026, "stock": 350, "trials": 10000 }\n');
const approval = { owner, responseId: response.id, approved: true, key, input };

// A fresh app process handles each delivery. The only shared state lives on disk.
if (process.argv[2] === "--deliver") {
  const worker = await import(pathToFileURL(join(process.cwd(), "first-job/client.mjs")));
  const stored = JSON.parse(readFileSync("approved.json", "utf8"));
  const call = process.argv[3] === "recover" ? recoverForecast : queueForecast;
  const reply = await call({
    owner, worker, response: stored.response,
    event: process.argv[3] === "webhook" ? event : undefined,
    async loadApproval(who, id) {
      const grant = stored.approval;
      if (who !== grant.owner || id !== grant.responseId) return null;
      return { ...grant, input: Buffer.from(grant.input) };
    },
  });
  console.log(JSON.stringify(reply));
} else {
  test("only an approved completion for this owner can save a job", async () => {
    const attempt = async (change) => (await queueForecast({
      owner, event, response, loadApproval: async () => approval, ...change,
    })).outcome; // No worker is available. An accidental save fails the test.
    for (const status of ["queued", "in_progress", "incomplete", "failed", "cancelled"]) {
      const expected = ["queued", "in_progress"].includes(status) ? "wait" : "stopped";
      assert.equal(await attempt({ response: { ...response, status } }), expected);
    }
    assert.equal(await attempt({ event: { ...event, data: { id: "resp_other" } } }), "unmatched");
    assert.equal(await attempt({ event: { ...event, type: "response.failed" } }), "unmatched");
    assert.equal(await attempt({ owner: "shop-2" }), "denied");
    assert.equal(await attempt({ loadApproval: async () => null }), "denied");
    assert.equal(await attempt({ loadApproval: async () => ({ ...approval, approved: false }) }), "denied");
    assert.equal(await attempt({ loadApproval: async () => ({ ...approval, responseId: "resp_other" }) }), "denied");
  });

  test("recovery only reads the approved job and returns the worker's reply", async () => {
    const reads = [];
    const reply = { ok: false, outcome: "unknown" };
    // This worker cannot save. An attempted save throws.
    const worker = {
      async readJobStatusChecked(...args) {
        reads.push(args);
        return reply;
      },
    };
    const recover = (change) => recoverForecast({
      owner, response, worker, loadApproval: async () => approval, ...change,
    });
    for (const [change, outcome] of [
      [{ response: { ...response, status: "in_progress" } }, "wait"],
      [{ response: { ...response, status: "failed" } }, "stopped"],
      [{ response: { ...response, object: "other" } }, "unmatched"],
      [{ owner: "shop-2" }, "denied"],
      [{ loadApproval: async () => null }, "denied"],
      [{ loadApproval: async () => ({ ...approval, approved: false }) }, "denied"],
    ]) assert.deepEqual(await recover(change), { ok: false, outcome });
    assert.equal(reads.length, 0);

    assert.equal(await recover(), reply);
    assert.equal(reads.length, 1);
    assert.equal(reads[0].length, 2);
    assert.equal(reads[0][0], key);
    assert.equal(reads[0][1], input);
  });

  test("a lost reply, a poll and a repeated webhook leave one recoverable forecast", async (t) => {
    const dir = mkdtempSync(join(tmpdir(), "response-forecast-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const app = join(dir, "forecast-worker");
    execFileSync(process.execPath, [join(import.meta.dirname, "../first-worker.mjs"), "--init", "--forecast"],
      { cwd: dir, env: {} });
    assert.deepEqual(readFileSync(join(app, "sample.json")), input);
    writeFileSync(join(app, "approved.json"), JSON.stringify({
      response, approval: { ...approval, input: input.toString() },
    }), { flag: "wx", mode: 0o600 });

    const options = { cwd: app, env: {}, timeout: 15000 };
    const run = (args, bytes) => JSON.parse(execFileSync(process.execPath, args, { ...options, input: bytes }));
    const deliver = (source) => run([import.meta.filename, "--deliver", source]);
    const summary = () => run(["first-job/worker.mjs", "summary"]);
    const worker = await import(pathToFileURL(join(app, "first-job/client.mjs")));
    const confirm = () => worker.readJobStatusChecked(key, input);
    assert.equal(existsSync(join(app, "first-job/requests.sqlite")), false);
    // The app exits. Discard stdout entirely, then check without saving again.
    execFileSync(process.execPath, [import.meta.filename, "--deliver", "webhook"],
      { ...options, stdio: ["ignore", "ignore", "pipe"] });
    const pending = await confirm();
    assert.deepEqual(pending, { ok: true, receipt: { id: key, status: "pending" } });
    assert.deepEqual(deliver("recover"), pending);
    assert.deepEqual(summary(), { pending: 1, completed: 0 });
    assert.deepEqual(deliver("poll"), pending);
    assert.deepEqual(deliver("webhook"), pending);
    assert.deepEqual(summary(), { pending: 1, completed: 0 });

    const changed = Buffer.from(input.toString().trim());
    assert.deepEqual(await queueForecast({
      response, owner, worker, loadApproval: async () => ({ ...approval, input: changed }),
    }), { ok: false, outcome: "conflict" });
    const mismatch = await recoverForecast({
      response, owner, worker, loadApproval: async () => ({ ...approval, input: changed }),
    });
    assert.equal(mismatch.ok, false);
    assert.deepEqual(mismatch, await worker.readJobStatusChecked(key, changed));
    assert.deepEqual(summary(), { pending: 1, completed: 0 });
    run(["first-job/worker.mjs", "work-checked", key, "--timeout-ms", "10000"], input);
    const done = await confirm();
    assert.equal(done.ok, true);
    assert.equal(done.receipt.status, "succeeded");
    assert.deepEqual(deliver("recover"), done);
    assert.deepEqual(deliver("webhook"), done);
    const result = await worker.readJobResult(done.receipt);
    assert.deepEqual(result, {
      ok: true, value: { trials: 10000, stockouts: 623, totalShortfall: 9774 },
    });
    const counts = summary();
    assert.deepEqual(counts, { pending: 0, completed: 1 });
    t.diagnostic(JSON.stringify({ recovered: pending.receipt.status, ...counts, stockouts: result.value.stockouts }));
  });
}
