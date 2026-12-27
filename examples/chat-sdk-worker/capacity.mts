// A stress test, not a probability estimate. Count each low/high pattern once.
export function capacity(plan: { arrivals: [number, number][]; perSlot: number }) {
  const valid = (n: number) => Number.isSafeInteger(n) && n >= 0 && n <= 100000;
  if (!valid(plan?.perSlot) || !Array.isArray(plan.arrivals) ||
      plan.arrivals.length < 1 || plan.arrivals.length > 22 ||
      !plan.arrivals.every(pair => Array.isArray(pair) && pair.length === 2 &&
        pair.every(valid) && pair[0] < pair[1])) throw Error("Invalid capacity plan.");

  const patterns = 2 ** plan.arrivals.length;
  let late = 0;
  for (let mask = 0; mask < patterns; mask++) {
    let waiting = 0;
    for (const [slot, counts] of plan.arrivals.entries()) {
      const incoming = counts[(mask >> slot) & 1];
      waiting = Math.max(0, waiting + incoming - plan.perSlot);
    }
    if (waiting > 0) late++;
  }
  return { late, patterns };
}
