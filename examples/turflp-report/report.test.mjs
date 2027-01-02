import assert from "node:assert/strict";
import test from "node:test";
import { buildReport, checkedReport } from "./report.mts";
import { makeSample } from "./sample.mjs";

const survey = makeSample();
const expected = { products: [0, 2, 3], respondents: 401, reach: 95, frequency: 96, warnings: [] };

test("the 8,020-cell sample has one best triple by reach", () => {
  const { reach, size } = survey;
  assert.equal(size, 3);
  assert.equal(reach.length, 401);
  assert.ok(reach.every(row => row.length === 20));
  assert.ok(Buffer.byteLength(JSON.stringify(survey) + "\n") <= 256 * 1024);
  let best = -1;
  let winners = [];
  for (let a = 0; a < 18; a++) {
    for (let b = a + 1; b < 19; b++) {
      for (let c = b + 1; c < 20; c++) {
        const people = reach.filter(row => row[a] || row[b] || row[c]).length;
        if (people > best) {
          best = people;
          winners = [];
        }
        if (people === best) winners.push([a, b, c]);
      }
    }
  }
  assert.equal(best, expected.reach);
  assert.deepEqual(winners, [expected.products]);
});

test("rejects malformed matrices, invalid sizes and unsupported options", async () => {
  for (const reach of [null, [], [[]], [[1], [1, 0]], [[null]], [[2]], [["1"]]]) {
    await assert.rejects(buildReport({ reach, size: 1 }), /matrix/);
  }
  for (const size of [0, 21, 1.5, "1"]) {
    await assert.rejects(buildReport({ ...survey, size }), /whole number/);
  }
  await assert.rejects(buildReport({ ...survey, fixed: [3] }), /only reach and size/);
});

test("keeps solver warnings and counts a person with two hits only once", () => {
  const warnings = ["Search stopped early.", "Review this portfolio."];
  const result = { ...expected, size: 3, warnings };
  assert.deepEqual(checkedReport(survey, result), { ...expected, warnings });
});

test("rejects inconsistent selections, totals and warnings", () => {
  for (const invalid of [
    { products: [0, 0, 3] }, { products: [0, 2, 20] }, { products: [0, 2] },
    { size: 2 }, { respondents: 400 }, { reach: 96 }, { frequency: 95 },
    { warnings: undefined }, { warnings: [false] },
  ]) {
    assert.throws(() => checkedReport(survey, { ...expected, size: 3, ...invalid }));
  }
});

test("turflp returns the known answer without changing the input", async () => {
  const result = await buildReport(survey);
  assert.deepEqual(result, expected);
  assert.deepEqual(survey, makeSample());
  assert.ok(Buffer.byteLength(JSON.stringify(result)) <= 256 * 1024);
});
