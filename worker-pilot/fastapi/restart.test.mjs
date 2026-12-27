// Run: node --test worker-pilot/fastapi/restart.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { checkReuse, replayInvoice, replayStop } from "./restart.mjs";

// point, pickUp, callback [starts, commits], durable [starts, commits, pickedUp]
const cases = [
  ["accepted", false, [0, 0], [0, 0, false]],
  ["accepted", true, [0, 0], [1, 1, true]],
  ["running", false, [1, 0], [1, 0, false]],
  ["running", true, [1, 0], [2, 1, true]], // interrupted work repeats
  ["saved", false, [1, 1], [1, 1, false]],
  ["saved", true, [1, 1], [1, 1, false]], // no extra calculation
];

for (const [point, pickUp, callback, durable] of cases) {
  test(`${point}, pickUp ${pickUp}`, () => {
    const result = point === "saved";
    const expected = {
      point,
      callback: {
        known: { request: false, receipt: false, result },
        pickedUp: false,
        starts: callback[0],
        commits: callback[1],
      },
      durable: {
        known: { request: true, receipt: true, result },
        pickedUp: durable[2],
        starts: durable[0],
        commits: durable[1],
      },
    };
    const actual = replayStop(point, pickUp);
    assert.deepEqual(actual, expected);
    assert.deepEqual(JSON.parse(JSON.stringify(actual)), expected);
  });
}

test("pickup is off by default", () => {
  for (const point of ["accepted", "running", "saved"]) {
    assert.deepEqual(replayStop(point), replayStop(point, false));
  }
});

test("replays and the two apps share no state", () => {
  const first = replayStop("running", true);
  first.callback.known.request = true;
  first.durable.known.result = true;
  const next = replayStop("running", true);
  assert.equal(next.callback.known.request, false);
  assert.equal(next.durable.known.result, false);
});

test("rejects invalid inputs", () => {
  for (const point of [undefined, null, "", "Saved", "queued", 1, ["saved"]]) {
    assert.throws(() => replayStop(point), TypeError);
  }
  for (const pickUp of [null, 0, 1, "true", {}]) {
    assert.throws(() => replayStop("accepted", pickUp), TypeError);
  }
});

// Pinned gh fastapi-worker v1.4.0 recover output, including the other owner's receipt.
test("lost 202: recover only owner 1's march even though owner 2 queued first", () => {
  const expected = {
    id: "march", lostStatus: 202, owner: 1, before: "pending", after: "succeeded",
    minimumInvoices: 2, otherOwner: 2, otherBefore: "pending", otherAfter: "pending",
  };
  assert.deepEqual(replayInvoice("recover"), expected);
  assert.deepEqual(replayInvoice(), { ...expected, after: "pending", minimumInvoices: null });
  assert.deepEqual(replayInvoice("next"), {
    ...expected, after: "pending", minimumInvoices: null, otherAfter: "succeeded",
  });
  assert.deepEqual(replayInvoice("recover"), expected);
  assert.throws(() => replayInvoice("march"), TypeError);
});

// change, minimumInvoices, sameReport, sameInput, sameRevision, advice
for (const [change, answer, report, input, revision, advice] of [
  ["none", 2, true, true, true, "keep"],
  ["amounts", 2, true, false, true, "stop"],
  ["report", 2, false, true, true, "stop"],
  ["revision", null, true, true, false, "recheck"],
]) {
  test(`reuse after change ${change}: ${advice}`, () => {
    const { request, ...actual } = checkReuse(change);
    assert.deepEqual(actual, {
      minimumInvoices: answer, sameReport: report, sameInput: input, sameRevision: revision, advice,
    });
  });
}

test("different amounts can give the same answer", () => {
  const original = checkReuse();
  const changed = checkReuse("amounts");
  assert.deepEqual(original.request.input, { invoices: [50, 75], payment: 125 });
  assert.deepEqual(changed.request.input, { invoices: [55, 70], payment: 125 });
  for (const { request: { input }, minimumInvoices } of [original, changed]) {
    // No single invoice covers the payment. The pair does.
    assert.ok(!input.invoices.includes(input.payment));
    assert.equal(input.invoices[0] + input.invoices[1], input.payment);
    assert.equal(minimumInvoices, 2);
  }
  assert.notEqual(changed.advice, original.advice);
});

test("reuse checks reject unknown changes and share no state", () => {
  for (const change of [null, "", "march", "toString", ["amounts"]]) {
    assert.throws(() => checkReuse(change), TypeError);
  }
  checkReuse().request.input.invoices[0] = 55;
  assert.equal(checkReuse().request.input.invoices[0], 50);
});
