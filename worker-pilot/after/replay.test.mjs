import assert from "node:assert/strict";
import { test } from "node:test";
import { replay } from "./replay.mjs";

const stages = ["normal", "restart", "lost"];
const accounts = ["same", "different"];
const cases = stages.flatMap(stage => accounts.map(account => [stage, account]));
const confirm = "POST /reports/requests/confirm";

for (const [stage, account] of cases) {
  test(`${stage} with the ${account} account`, () => {
    const result = replay(stage, account);
    const { receipt, callback, worker, next } = result;
    assert.match(receipt, stage === "lost" ? /never got/ : /202 Accepted/);
    assert.equal(callback.status, stage === "normal" ? "ran" : "lost");
    assert.equal(worker.status, account === "same" ? "ready" : "hidden");
    assert.match(callback.steps[0], /after\(\)/);
    assert.match(worker.steps[0], /saves.*Postgres/);
    assert.match(callback.steps[1], {
      normal: /callback runs/,
      restart: /gets 202.*stops before/,
      lost: /stops before sending 202/,
    }[stage]);
    assert.match(worker.steps[1], stage === "lost" ? /before sending 202/ : /gets 202/);
    assert.match(worker.steps[2], account === "same" ? /five orders and two discrepancies/ : /404/);
    assert.equal(next.includes("Switch back"), account === "different");
    assert.deepEqual(JSON.parse(JSON.stringify(result)), result);
    for (const path of [callback, worker]) {
      assert.equal(path.steps.length, 3);
      for (const step of path.steps) assert.ok(step.length <= 90);
    }
  });
}

test("a different account sees no sample details in any field", () => {
  for (const stage of stages) {
    const text = JSON.stringify(replay(stage, "different"));
    assert.doesNotMatch(text, /\b(five|two|orders?|discrepanc\w*|cents|november|alice|bob)\b/i);
    // Status codes are the only numbers allowed, so counts, months and IDs cannot slip in.
    for (const number of text.match(/\d+/g) ?? []) assert.ok(["202", "404"].includes(number), number);
  }
});

test("switching accounts changes only the confirmation, never the job", () => {
  for (const stage of stages) {
    const same = replay(stage, "same");
    const different = replay(stage, "different");
    assert.equal(different.receipt, same.receipt);
    assert.deepEqual(different.callback, same.callback);
    assert.deepEqual(different.worker.steps.slice(0, 2), same.worker.steps.slice(0, 2));
  }
});

test("the callback column never invents a lookup, a result or a 404", () => {
  for (const [stage, account] of cases) {
    const { callback } = replay(stage, account);
    assert.equal(callback.status, stage === "normal" ? "ran" : "lost");
    assert.doesNotMatch(callback.steps.join("\n"), /404|\b(?:POST|GET)\b|confirm|five|discrepanc|Postgres/i);
    assert.match(callback.steps[2], /no saved request/);
  }
});

test("recovery only confirms and never submits again", () => {
  for (const [stage, account] of cases) {
    const replayed = replay(stage, account);
    const requests = JSON.stringify(replayed).match(/\b(?:GET|POST|PUT|PATCH|DELETE) [^\s"]+/g);
    assert.deepEqual(requests, [confirm]);
    assert.match(replayed.next, /with the original ID and month\. Don’t submit a new job\.$/);
  }
});

test("each call returns a fresh object", () => {
  for (const [stage, account] of cases) {
    const first = replay(stage, account);
    const copy = structuredClone(first);
    first.receipt = first.next = "changed";
    for (const column of [first.callback, first.worker]) {
      column.status = "changed";
      column.steps.fill("changed");
    }
    assert.deepEqual(replay(stage, account), copy);
  }
});

test("bad input is rejected", () => {
  const bad = [undefined, null, "", 0, true, {}, "Normal", "same ", "toString", "__proto__"];
  for (const value of [...bad, ["normal"], new String("normal"), "same"]) {
    assert.throws(() => replay(value, "same"), { name: "TypeError", message: /^stage must be/ });
  }
  for (const value of [...bad, ["same"], new String("same"), "normal"]) {
    assert.throws(() => replay("normal", value), { name: "TypeError", message: /^account must be/ });
  }
  assert.throws(() => replay(), TypeError);
});
