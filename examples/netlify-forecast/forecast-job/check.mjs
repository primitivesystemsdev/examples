// Compare both reserves against the same 1,000 synthetic years of demand.
import assert from "node:assert/strict";
import job from "../jobs/stock-year.ts";
import manifest from "../jobs/stock-year.json" with { type: "json" };

for (const key of ["name", "timeoutSeconds", "maxAttempts"]) {
  assert.equal(job[key], manifest[key], key);
}

const seed = 41;
const years = 1000;
async function count(reserve, expected) {
  const sample = { seed, reserve, years };
  const input = job.input.parse(sample);
  const result = await job.run(input, { signal: AbortSignal.timeout(5000) });
  assert.deepEqual(result, { seed, reserve, years, stockouts: expected });
  return result.stockouts;
}

assert.throws(() => job.input.parse({ seed, reserve: -1, years }));
const at100 = await count(100, 379);
const at150 = await count(150, 199);
console.log(JSON.stringify({ seed, years, at100, at150, fewerYearsShort: at100 - at150 }));
