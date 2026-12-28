import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { planWeekends } from "./replenish.mts";

const sample = fileURLToPath(new URL("./weekend-input.mjs", import.meta.url));
const example = JSON.parse(execFileSync(process.execPath, [sample], { encoding: "utf8" }));
const week = (saturday, sunday) => ({ saturday, sunday });

// A slower check that keeps and sorts every simulated demand.
function expected({ weeks, onHand, caseSize, seed, trials }) {
  let state = seed;
  const draw = () => {
    state = (state * 48271) % 2147483647;
    const { saturday, sunday } = weeks[Math.floor((state * weeks.length) / 2147483647)];
    return saturday + sunday;
  };
  const demands = Array.from({ length: trials }, () => Array.from({ length: 8 }, draw).reduce((sum, units) => sum + units, 0)).sort((a, b) => a - b);
  // Leave out at most 5% of trials, rounded down.
  const unitsAt95 = demands[trials - 1 - Math.floor(trials / 20)];
  let extraCases = 0;
  while (onHand + extraCases * caseSize < unitsAt95) extraCases++;
  const short = stock => demands.filter(demand => demand > stock).length;
  return { trials, shortBefore: short(onHand), unitsAt95, extraCases, shortAfter: short(onHand + extraCases * caseSize) };
}

test("plans the example snapshot", () => {
  const before = structuredClone(example);
  const result = planWeekends(example);
  assert.equal(example.weeks.length, 8);
  assert.deepEqual(result, {
    trials: 100000, shortBefore: 65703, unitsAt95: 737, extraCases: 9, shortAfter: 4763,
  });
  assert.equal(planWeekends({ ...example, onHand: 726 }).shortBefore, 7489);
  assert.deepEqual(result, expected(example));
  assert.deepEqual(Object.keys(result), ["trials", "shortBefore", "unitsAt95", "extraCases", "shortAfter"]);
  assert.deepEqual(planWeekends(example), result);
  assert.deepEqual(example, before);
});

test("adds the fewest cases that cover 95% of trials", () => {
  for (const trials of [1, 19, 20, 21, 39, 40, 99, 100, 101]) {
    for (let seed = 1; seed <= 30; seed++) {
      const input = { ...example, onHand: 90, caseSize: 7, seed, trials };
      const result = planWeekends(input);
      assert.deepEqual(result, expected(input));
      assert.ok(result.shortAfter * 100 <= trials * 5);
      if (result.extraCases) {
        const oneFewer = planWeekends({ ...input, onHand: 90 + (result.extraCases - 1) * 7 });
        assert.ok(oneFewer.shortBefore * 100 > trials * 5);
      }
    }
  }
});

test("keeps each Saturday with its own Sunday", () => {
  // Every real pair sells 10. Mixing days across weeks could give 0 or 20.
  const input = { weeks: [week(10, 0), week(0, 10)], onHand: 79, caseSize: 1, seed: 7, trials: 1000 };
  assert.deepEqual(planWeekends(input), { trials: 1000, shortBefore: 1000, unitsAt95: 80, extraCases: 1, shortAfter: 0 });
});

test("draws eight weeks with replacement and uses nearest rank", () => {
  // Seed 1 draws four, six, six and five busy weekends out of eight.
  const input = { weeks: [week(0, 0), week(10, 10)], onHand: 0, caseSize: 40, seed: 1, trials: 4 };
  assert.deepEqual(planWeekends(input), { trials: 4, shortBefore: 4, unitsAt95: 120, extraCases: 3, shortAfter: 0 });
  assert.equal(planWeekends({ ...input, onHand: 80 }).shortBefore, 3);
  assert.equal(planWeekends({ ...input, onHand: 100 }).shortBefore, 2);
});

test("leaves rare peaks above the 95th percentile", () => {
  const weeks = [...Array.from({ length: 7 }, () => week(0, 0)), week(10, 10)];
  const input = { weeks, onHand: 0, caseSize: 20, seed: 42, trials: 100000 };
  const result = planWeekends(input);
  assert.equal(result.unitsAt95, 60);
  assert.equal(result.extraCases, 3);
  assert.ok(result.shortAfter > 0);
  assert.deepEqual(result, expected(input));
});

test("treats demand equal to stock as covered and rounds up cases", () => {
  const input = { weeks: [week(6, 4), week(6, 4)], onHand: 80, caseSize: 12, seed: 1, trials: 20 };
  const covered = { trials: 20, shortBefore: 0, unitsAt95: 80, extraCases: 0, shortAfter: 0 };
  assert.deepEqual(planWeekends(input), covered);
  assert.deepEqual(planWeekends({ ...input, onHand: 85 }), covered);
  assert.deepEqual(planWeekends({ ...input, onHand: 68 }), { ...covered, shortBefore: 20, extraCases: 1 });
  assert.deepEqual(planWeekends({ ...input, onHand: 67 }), { ...covered, shortBefore: 20, extraCases: 2 });
});

test("handles zero sales and the largest input", () => {
  assert.deepEqual(planWeekends({ weeks: [week(0, 0), week(0, 0)], onHand: 0, caseSize: 1, seed: 1, trials: 1 }),
    { trials: 1, shortBefore: 0, unitsAt95: 0, extraCases: 0, shortAfter: 0 });
  const weeks = Array.from({ length: 52 }, () => week(10000, 10000));
  assert.deepEqual(planWeekends({ weeks, onHand: 0, caseSize: 500, seed: 1000000000, trials: 1000000 }),
    { trials: 1000000, shortBefore: 1000000, unitsAt95: 160000, extraCases: 320, shortAfter: 0 });
});

test("rejects invalid input", () => {
  const { seed, ...missing } = example;
  const invalid = [
    null, undefined, 1, "{}", [], new Date(0), missing, { ...example, note: "extra" }, { ...example, [Symbol("extra")]: 1 },
    ...[null, {}, [], [week(1, 1)], Array(2), Array.from({ length: 53 }, () => week(1, 1))]
      .map(weeks => ({ ...example, weeks })),
    ...[null, [1, 1], { saturday: 1 }, { ...week(1, 1), friday: 1 }, week(-1, 1), week(1, 10001), week(1.5, 1), week("1", 1)]
      .map(bad => ({ ...example, weeks: [week(1, 1), bad] })),
  ];
  for (const [key, min, max] of [["onHand", 0, 160000], ["caseSize", 1, 500], ["seed", 1, 1000000000], ["trials", 1, 1000000]]) {
    for (const bad of [min - 1, max + 1, min + 0.5, NaN, Infinity, 2 ** 53, String(max), null]) {
      invalid.push({ ...example, [key]: bad });
    }
  }
  for (const input of invalid) assert.throws(() => planWeekends(input), /^Error: Use /);
});
