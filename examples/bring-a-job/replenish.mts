type Input = {
  weeks: { saturday: number; sunday: number }[];
  onHand: number;
  caseSize: number;
  seed: number;
  trials: number;
};

function record(value: unknown, keys: string[]) {
  const prototype = value && typeof value === "object" ? Object.getPrototypeOf(value) : undefined;
  if (prototype !== Object.prototype && prototype !== null) {
    throw new Error(`Use a plain object with ${keys.join(", ")}.`);
  }
  const row = value as Record<string, unknown>;
  if (Reflect.ownKeys(row).length !== keys.length || !keys.every(key => Object.hasOwn(row, key))) {
    throw new Error(`Use exactly these fields: ${keys.join(", ")}.`);
  }
  return row;
}

function whole(value: unknown, name: string, min: number, max: number) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min || value > max) {
    throw new Error(`Use a whole number from ${min} to ${max} for ${name}.`);
  }
  return value;
}

function check(input: unknown): Input {
  const { weeks, onHand, caseSize, seed, trials } =
    record(input, ["weeks", "onHand", "caseSize", "seed", "trials"]);
  if (!Array.isArray(weeks) || weeks.length < 2 || weeks.length > 52) throw new Error("Use a list of 2 to 52 weeks.");
  return {
    // Array.from also visits holes in a sparse list, so they are rejected.
    weeks: Array.from(weeks, week => {
      const { saturday, sunday } = record(week, ["saturday", "sunday"]);
      return { saturday: whole(saturday, "saturday", 0, 10000), sunday: whole(sunday, "sunday", 0, 10000) };
    }),
    onHand: whole(onHand, "onHand", 0, 160000),
    caseSize: whole(caseSize, "caseSize", 1, 500),
    seed: whole(seed, "seed", 1, 1000000000),
    trials: whole(trials, "trials", 1, 1000000),
  };
}

// Synthetic sampling for comparing a fixed snapshot offline, not purchasing advice.
// Assumptions: each observed week is equally likely, the next eight weekends are independent,
// past sales stand in for demand, and no stock arrives or sells outside these sixteen days.
// A sold-out day understates demand. Trends, holidays and unseen peaks are not modeled.
export function planWeekends(input: unknown) {
  const { weeks, onHand, caseSize, seed, trials } = check(input);

  // Adding each week's own Saturday and Sunday first keeps the pair together.
  const weekends = weeks.map(({ saturday, sunday }) => saturday + sunday);
  // Count trials by demand. This needs at most 160,001 entries, however many trials run.
  const counts = new Uint32Array(8 * Math.max(...weekends) + 1);

  // Same number stream as forecast.ts.
  let state = seed;
  function drawWeekend() {
    state = (state * 48271) % 2147483647;
    return weekends[Math.floor((state * weekends.length) / 2147483647)];
  }
  for (let trial = 0; trial < trials; trial++) {
    let units = 0;
    for (let w = 0; w < 8; w++) units += drawWeekend();
    counts[units]++;
  }

  // Demand equal to stock is covered. Only larger demand runs short.
  function countShort(stock: number) {
    let short = 0;
    for (let demand = stock + 1; demand < counts.length; demand++) short += counts[demand];
    return short;
  }

  // Nearest rank: the smallest simulated demand that covers at least 95% of trials.
  const rank = Math.ceil((trials * 95) / 100);
  let unitsAt95 = 0;
  let covered = counts[0];
  while (covered < rank) covered += counts[++unitsAt95];

  const extraCases = Math.ceil(Math.max(0, unitsAt95 - onHand) / caseSize);
  return {
    trials,
    shortBefore: countShort(onHand),
    unitsAt95,
    extraCases,
    shortAfter: countShort(onHand + extraCases * caseSize),
  };
}
