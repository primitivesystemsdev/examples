// Shared by the SvelteKit server and the standalone Node worker.
/** @param {string} snapshot */
export function snapshotDemand(snapshot) {
  if (snapshot !== 'mixed' && snapshot !== 'sparse') throw Error('Unknown demand snapshot');
  let seed = 817;
  return Array.from({ length: 256 * 192 }, (_, i) => {
    if (snapshot === 'sparse') return i < 240 * 192 ? 0 : 15;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed >>> 28;
  });
}

// Share the result check and return only the total.
/** @param {{ units: number }} result */
export function stockSummary({ units }) {
  if (!Number.isInteger(units) || units < 0 || units > 256 * 7 * 15) throw Error('Invalid stock total');
  return { units };
}

// For each item, cover at least 95% of its observed seven-day windows.
/** @param {{ snapshot: string }} input */
export function weeklyStock({ snapshot }) {
  const demand = snapshotDemand(snapshot);
  let units = 0;
  for (let start = 0; start < demand.length; start += 192) {
    const weeks = [];
    let sum = 0;
    for (let day = start; day < start + 192; day++) {
      sum += demand[day];
      if (day >= start + 7) sum -= demand[day - 7];
      if (day >= start + 6) weeks.push(sum);
    }
    weeks.sort((a, b) => a - b);
    units += weeks[Math.ceil(0.95 * weeks.length) - 1];
  }
  return stockSummary({ units });
}
