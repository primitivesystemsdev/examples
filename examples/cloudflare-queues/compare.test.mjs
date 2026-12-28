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

test("the CLI works outside the example directory and rejects invalid stock", () => {
  const { status, stdout, stderr } = cli("300");
  assert.equal(status, 0, stderr);
  assert.match(stdout, /4 simulated deliveries/);
  assert.match(stdout, /Identical JSON/);

  for (const args of [[], [""], ["-1"], ["1.5"], ["0x12c"], ["10001"], ["300", "301"]]) {
    const invalid = cli(...args);
    assert.equal(invalid.status, 1, JSON.stringify(args));
    assert.equal(invalid.stdout, "");
    assert.match(invalid.stderr, /Usage:/);
  }
});
