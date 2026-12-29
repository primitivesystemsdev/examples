import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compare } from "./compare.mjs";
import worker from "./worker.mjs";

const script = fileURLToPath(new URL("./compare.mjs", import.meta.url));
const cli = (...args) =>
  spawnSync(process.execPath, [script, ...args], { cwd: tmpdir(), encoding: "utf8", timeout: 10_000 });

test("the saved JSON matches a single forecast with no outbound requests", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => { throw new Error("network"); });
  for (const [stock, stockouts, totalShortfall] of [
    [0, 100000, 29997163], [300, 49415, 1319085],
    [353, 5287, 76889], [354, 4965, 71602],
    [600, 0, 0], [10000, 0, 0],
  ]) {
    const expected = { stock, trials: 100000, stockouts, totalShortfall };
    const { matches, deliveries, queued, direct } = await compare(stock);
    assert.equal(deliveries, 4);
    assert.equal(matches, true);
    assert.deepEqual(queued, expected);
    assert.equal(JSON.stringify(queued), JSON.stringify(direct));
  }
  assert.equal(fetch.mock.callCount(), 0);
});

test("a changed total in the saved row is a mismatch", async () => {
  const altered = {
    async queue(batch, env) {
      await worker.queue(batch, env);
      await env.DB.prepare("UPDATE reports SET shortfall=shortfall+1 WHERE phase='done'").run();
    },
  };
  assert.equal((await compare(300, altered)).matches, false);
});

test("a retry or missing continuation cannot count as success", async () => {
  const retry = { async queue({ messages }) { messages[0].retry(); } };
  const drop = { async queue({ messages }) { messages[0].ack(); } };
  await assert.rejects(compare(300, retry), /acknowledgement/);
  await assert.rejects(compare(300, drop), /without a finished report/);
});

test("a continuation and a retry drain without writing the finished report twice", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => { throw new Error("network"); });
  const result = await compare(354, worker, { lostReply: true });
  assert.deepEqual(result.checkpoints, [25000, 50000, 75000, 100000, 100000]);
  assert.equal(result.deliveries, 5);
  assert.equal(result.writes, 1);
  assert.equal(result.queued.stockouts, 4965);
  assert.deepEqual(result.queued, result.direct);
  assert.equal(fetch.mock.callCount(), 0);
});

test("identical JSON cannot hide a repeated publication or a missing retry", async () => {
  const rewrite = {
    async queue(batch, env) {
      await worker.queue(batch, env);
      await env.DB.prepare("UPDATE reports SET phase='done' WHERE phase='done'").run();
    },
  };
  const skipRetry = {
    async queue({ messages: [msg] }, env) {
      await worker.queue({ messages: [{ ...msg, retry: msg.ack }] }, env);
    },
  };
  await assert.rejects(compare(300, rewrite, { lostReply: true }), /exactly one write/);
  await assert.rejects(compare(300, skipRetry, { lostReply: true }), /Expected one retry/);
});

test("the CLI works outside the example directory and rejects invalid stock", () => {
  const { status, stdout, stderr } = cli("300");
  assert.equal(status, 0, stderr);
  assert.match(stdout, /4 simulated deliveries/);
  assert.match(stdout, /Identical JSON/);

  const lost = cli("300", "--lost-reply");
  assert.equal(lost.status, 0, lost.stderr);
  assert.match(lost.stdout, /25000 -> 50000 -> 75000 -> 100000 -> 100000\. Finished report writes: 1\./);
  assert.match(lost.stdout, /5 simulated deliveries/);
  assert.match(lost.stdout, /Identical JSON/);

  for (const args of [
    [], [""], ["-1"], ["1.5"], ["0x12c"], ["10001"], ["300", "301"],
    ["--lost-reply"], ["300", "--lost"], ["300", "--lost-reply", "x"],
  ]) {
    const invalid = cli(...args);
    assert.equal(invalid.status, 1, JSON.stringify(args));
    assert.equal(invalid.stdout, "");
    assert.match(invalid.stderr, /Usage:/);
  }
});
