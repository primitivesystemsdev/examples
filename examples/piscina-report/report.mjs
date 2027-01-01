import { Piscina } from "piscina";

// Each task fixes the first parcel and tries every order of the rest.
// Parcels with equal weights still have distinct positions on the conveyor.
export default function countOrders({ weights, capacity, boxLimit, first }) {
  const used = weights.map((_, index) => index === first);
  let orders = 0;
  let overLimit = 0;

  function pack(count, boxes, load) {
    if (count === weights.length) {
      orders++;
      if (boxes > boxLimit) overLimit++;
      return;
    }
    for (let i = 0; i < weights.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      const next = load + weights[i];
      if (next > capacity) pack(count + 1, boxes + 1, weights[i]);
      else pack(count + 1, boxes, next);
      used[i] = false;
    }
  }

  pack(1, 1, weights[first]);
  return { orders, overLimit };
}

// Only the process picking up the saved request creates a pool.
export async function packingReport({ weights, capacity, boxLimit }) {
  if (!Array.isArray(weights) || weights.length < 2 || weights.length > 11 ||
      !Number.isInteger(capacity) || capacity < 1 || capacity > 1_000_000 ||
      !Number.isInteger(boxLimit) || boxLimit < 1 || boxLimit > weights.length ||
      !weights.every(weight => Number.isInteger(weight) && weight > 0 && weight <= capacity)) {
    throw new RangeError("Check the 2–11 parcel weights, capacity (1–1000000) and box limit.");
  }

  const pool = new Piscina({ filename: import.meta.url, minThreads: 1, maxThreads: 2 });
  try {
    const parts = await Promise.all(weights.map((_, first) =>
      pool.run({ weights, capacity, boxLimit, first })
    ));
    return parts.reduce((total, part) => ({
      orders: total.orders + part.orders,
      overLimit: total.overLimit + part.overLimit,
    }));
  } finally {
    await pool.destroy();
  }
}
