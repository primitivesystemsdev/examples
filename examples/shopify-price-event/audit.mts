// A hypothetical promotion model. Apply each chosen reduction to the remaining
// amount. Compare exact products without rounding intermediate prices.
const percentOffers = [5n, 10n, 15n, 20n];

// Ten offers of 2.5% and ten of 5%, in basis points. Equal values are still
// separate offers, so subsets are counted by index. The fixed length bounds
// the work at 2 ** 20 subsets and the recursion depth at 20.
const basisPointOffers = [
  250n, 250n, 250n, 250n, 250n, 250n, 250n, 250n, 250n, 250n,
  500n, 500n, 500n, 500n, 500n, 500n, 500n, 500n, 500n, 500n,
];

type Prices = { price: string; compareAtPrice: string | null };

function units(value: string) {
  if (typeof value !== "string" || !/^(?:0|[1-9]\d{0,11})(?:\.\d{1,4})?$/.test(value)) throw new Error("Invalid price.");
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole + fraction.padEnd(4, "0"));
}

// Each offer is a whole number of parts out of scale.
function count(input: Prices, offers: readonly bigint[], scale: bigint) {
  const now = units(input.price);
  const list = input.compareAtPrice === null ? now : units(input.compareAtPrice);
  const reference = list > now ? list : now;
  let combinations = 0;
  let belowHalf = 0;

  // Explore both choices for each offer without materializing all subsets.
  function visit(index: number, numerator: bigint, denominator: bigint) {
    if (index === offers.length) {
      combinations++;
      if (2n * numerator < reference * denominator) belowHalf++;
      return;
    }
    visit(index + 1, numerator, denominator);
    visit(index + 1, numerator * (scale - offers[index]!), denominator * scale);
  }
  visit(0, now, 1n);
  return { combinations, belowHalf };
}

export function audit(input: Prices) {
  return count(input, percentOffers, 100n);
}

export function auditTwentyOffers(input: Prices) {
  return count(input, basisPointOffers, 10_000n);
}
