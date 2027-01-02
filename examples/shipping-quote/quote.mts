type Box = { capacityGrams: number; priceCents: number };
type Order = { grams: number[]; boxes: Box[] };
type Quote = { totalCents: number; ends: number[] };

const maxItems = 20_000;
const maxItemGrams = 20_000;
const maxBoxes = 8;
const maxBoxValue = 1_000_000;

function hasExactKeys(value: unknown, names: string[]): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  return keys.length === names.length && names.every(name => keys.includes(name));
}

function isPositiveInteger(value: unknown, max: number): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 1 && (value as number) <= max;
}

// Error messages state the rule and never repeat input values.
function readOrder(input: unknown): Order {
  if (!hasExactKeys(input, ["grams", "boxes"])) {
    throw new Error("Input must be an object with only grams and boxes.");
  }
  const { grams, boxes } = input;
  if (!Array.isArray(grams) || grams.length < 1 || grams.length > maxItems) {
    throw new Error("grams must be an array of 1 to 20000 item weights.");
  }
  if (!Array.isArray(boxes) || boxes.length < 1 || boxes.length > maxBoxes) {
    throw new Error("boxes must be an array of 1 to 8 boxes.");
  }

  const checkedBoxes: Box[] = [];
  let largestCapacity = 0;
  for (const box of boxes) {
    if (!hasExactKeys(box, ["capacityGrams", "priceCents"])) {
      throw new Error("Each box must have only capacityGrams and priceCents.");
    }
    const { capacityGrams, priceCents } = box;
    if (!isPositiveInteger(capacityGrams, maxBoxValue) || !isPositiveInteger(priceCents, maxBoxValue)) {
      throw new Error("Box capacities and prices must be integers from 1 to 1000000.");
    }
    checkedBoxes.push({ capacityGrams, priceCents });
    largestCapacity = Math.max(largestCapacity, capacityGrams);
  }

  let heaviestItem = 0;
  for (const weight of grams) {
    if (!isPositiveInteger(weight, maxItemGrams)) {
      throw new Error("Item weights must be integers from 1 to 20000.");
    }
    heaviestItem = Math.max(heaviestItem, weight);
  }
  // If every item fits some box alone, the whole order can be shipped.
  if (heaviestItem > largestCapacity) {
    throw new Error("At least one item does not fit in any box.");
  }
  return { grams, boxes: checkedBoxes };
}

/** Finds the cheapest way to ship items in order. Each end is the 1-based last item in a box. */
export function quote(input: unknown): Quote {
  const { grams, boxes } = readOrder(input);
  const itemCount = grams.length;

  // Index i describes the best plan for the first i items. Index 0 is an empty order.
  // previousEnd[i] is where the plan's last box starts, as a count of items already shipped.
  const cost = new Float64Array(itemCount + 1);
  const boxCount = new Uint32Array(itemCount + 1);
  const previousEnd = new Uint32Array(itemCount + 1);

  // Each box type keeps the longest run of items that ends at the current item and fits.
  const windows = boxes.map(box => ({ ...box, start: 0, load: 0 }));

  // Filling one box greedily can force a costly box later, so compare every box type
  // as the last box for every prefix.
  //
  // For one box type, only its earliest fitting start matters. Removing the last item
  // from a plan never raises its cost or box count, so a shorter prefix is never worse.
  // The earliest start therefore gives the best cost, box count and boundary together.
  //
  // Starts only move forward. Each item enters and leaves each window at most once,
  // which gives O(items * boxes) time and O(items + boxes) extra memory.
  for (let end = 1; end <= itemCount; end++) {
    let bestCost = Infinity;
    let bestCount = Infinity;
    let bestStart = Infinity;

    for (const window of windows) {
      window.load += grams[end - 1];
      while (window.load > window.capacityGrams) {
        window.load -= grams[window.start];
        window.start++;
      }
      const { start, priceCents } = window;
      if (start === end) continue; // The current item does not fit this box type.

      // Compare cost, then box count, then the earliest previous boundary.
      const nextCost = cost[start] + priceCents;
      const nextCount = boxCount[start] + 1;
      const difference = nextCost - bestCost || nextCount - bestCount || start - bestStart;
      if (difference < 0) {
        bestCost = nextCost;
        bestCount = nextCount;
        bestStart = start;
      }
    }

    cost[end] = bestCost;
    boxCount[end] = bestCount;
    previousEnd[end] = bestStart;
  }

  // Walk back from the full order, then restore shipping order.
  const ends: number[] = [];
  for (let end = itemCount; end > 0; end = previousEnd[end]) ends.push(end);
  return { totalCents: cost[itemCount], ends: ends.reverse() };
}
