import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

function run(...args) {
  const child = spawnSync(process.execPath, ["try-report.mjs", ...args], {
    cwd: import.meta.dirname, encoding: "utf8", timeout: 10000,
  });
  assert.ifError(child.error);
  assert.equal(child.signal, null);
  return child;
}

for (const change of [false, true]) {
  test(change ? "switch accounts after the hint" : "return as the original owner", () => {
    const { status, stdout, stderr } = run(...(change ? ["--switch-account"] : []));
    assert.equal(status, 0, stderr);
    assert.equal(stderr, "");
    assert.match(stdout, /confirmed pending/);
    assert.match(stdout, /hint changed to check/);
    assert.match(stdout, /Sent 1 POST to \/reports\./);
    if (change) {
      assert.match(stdout, /missing/);
      assert.doesNotMatch(stdout, /order-\d|cents|2599|2500/);
    } else {
      assert.match(stdout, /5 orders.*order-1002.*2599 cents.*order-1005.*2500 cents/);
    }
  });
}

test("reject unknown and extra inputs before starting the example", () => {
  for (const args of [["--live"], ["--switch-account", "other"]]) {
    const { status, stdout, stderr } = run(...args);
    assert.equal(status, 2);
    assert.equal(stdout, "");
    assert.match(stderr, /^Usage: /);
  }
});
