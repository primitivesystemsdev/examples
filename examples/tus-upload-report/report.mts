// Each row is one item's sales over 1 to 16 weeks. Keep the worker free of I/O.
export function salesRows(input: unknown): number[][] {
  if (!Array.isArray(input) || input.length < 1 || input.length > 2000 ||
      !input.every(row => Array.isArray(row) && row.length > 0 && row.length <= 16 &&
        row.every(n => Number.isInteger(n) && n >= 0 && n <= 500))) {
    throw new Error("Expected 1–2000 rows of 1–16 weekly counts from 0 to 500.");
  }
  return input;
}

// Count equally likely eight-week sequences by total instead of enumerating them.
// Every count and 9 * 16 ** 8 fit exactly in a JavaScript number.
function p90(weeks: number[]): number {
  const peak = Math.max(...weeks);
  let counts = new Float64Array([1]);
  for (let week = 0; week < 8; week++) {
    const next = new Float64Array(counts.length + peak);
    for (let total = 0; total < counts.length; total++) {
      if (!counts[total]) continue;
      for (const units of weeks) next[total + units] += counts[total];
    }
    counts = next;
  }
  let remaining = Math.ceil(9 * weeks.length ** 8 / 10);
  for (let total = 0; total < counts.length; total++) {
    remaining -= counts[total];
    if (remaining <= 0) return total;
  }
  throw new Error("Incomplete distribution.");
}

export function buildReport(input: unknown) {
  return salesRows(input).map(p90);
}
