// Minimize the time to finish all orders on two identical packing stations.
// Keep orders whole and identify them by their one-based input positions.
export function splitOrders(input: unknown) {
  if (!Array.isArray(input) || input.length < 2 || input.length > 400 ||
      input.some(n => !Number.isInteger(n) || n < 1 || n > 2000)) {
    throw new Error("Give 2–400 packing times of 1–2,000 whole minutes each.");
  }
  const times: number[] = input;
  const total = times.reduce((a, b) => a + b, 0);
  const half = Math.floor(total / 2);
  // Record the first order that completes each reachable sum. Descending
  // updates keep an order from being assigned more than once.
  const last = new Uint16Array(half + 1);
  for (const [i, time] of times.entries()) {
    for (let sum = half; sum >= time; sum--) {
      if (!last[sum] && (sum === time || last[sum - time])) last[sum] = i + 1;
    }
    if (last[half]) break;
  }

  let best = half;
  while (best && !last[best]) best--;
  const first = new Set<number>();
  for (let sum = best; sum > 0; sum -= times[last[sum] - 1]) first.add(last[sum]);
  const orders = times.map((_, i) => i + 1);
  return [
    { orders: orders.filter(id => first.has(id)), minutes: best },
    { orders: orders.filter(id => !first.has(id)), minutes: total - best }
  ];
}
