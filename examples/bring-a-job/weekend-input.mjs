// Turn one product's approved weekend totals into input for the weekend planner.
// Expects weekend_sales(owner, store, sku, day, units, complete), one row per day.
import { DatabaseSync } from "node:sqlite";

const DAY_MS = 86_400_000;

// A malformed date can't be placed in time. Select it too, so the row check fails.
const SELECT_TOTALS = `
  SELECT owner, store, sku, day, units, complete
  FROM weekend_sales
  WHERE owner = ? AND store = ? AND sku = ?
    AND (day IN (SELECT value FROM json_each(?)) OR day IS NULL OR date(day) IS NOT day)
  ORDER BY day
  LIMIT ?`;

// Errors name the field and its limits, never the value.
function requireWhole(name, value, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be a whole number from ${min} to ${max}.`);
  }
}

// UTC is only for calendar arithmetic. It keeps clock changes from moving a day.
const isoDay = ms => new Date(ms).toISOString().slice(0, 10);

function weekendDays(cutoff, weekends) {
  const canonical = typeof cutoff === "string" && /^[1-9]\d{3}-\d{2}-\d{2}$/.test(cutoff);
  const monday = canonical ? Date.parse(cutoff) : NaN;
  if (Number.isNaN(monday) || isoDay(monday) !== cutoff || new Date(monday).getUTCDay() !== 1) {
    throw new Error("cutoff must be a Monday written as YYYY-MM-DD.");
  }
  const days = [];
  for (let weeksAgo = weekends; weeksAgo >= 1; weeksAgo--) {
    const weekStart = monday - weeksAgo * 7 * DAY_MS;
    days.push(isoDay(weekStart + 5 * DAY_MS), isoDay(weekStart + 6 * DAY_MS));
  }
  return days;
}

function readRows(db, owner, store, sku, days) {
  try {
    const query = db.prepare(SELECT_TOTALS);
    // Override any database-wide result format.
    query.setReadBigInts(false);
    query.setReturnArrays(false);
    // One extra row is enough to detect a duplicate or malformed date.
    return query.all(owner, store, sku, JSON.stringify(days), days.length + 1);
  } catch {
    // SQLite errors can contain stored values, so don't attach the cause.
    throw new Error("Could not read weekend_sales.");
  }
}

export function readWeekendInput(db, {
  owner, store, sku, cutoff, weekends, onHand, caseSize, seed, trials,
}) {
  for (const [name, value] of Object.entries({ owner, store, sku })) {
    if (typeof value !== "string" || value === "") throw new Error(`${name} must be a non-empty string.`);
  }
  requireWhole("weekends", weekends, 2, 52);
  requireWhole("onHand", onHand, 0, 160_000);
  requireWhole("caseSize", caseSize, 1, 500);
  requireWhole("seed", seed, 1, 1_000_000_000);
  requireWhole("trials", trials, 1, 1_000_000);

  const days = weekendDays(cutoff, weekends);
  const rows = readRows(db, owner, store, sku, days);
  if (rows.length !== days.length || rows.some((row, i) => row.day !== days[i])) {
    throw new Error("Expected exactly one row with a YYYY-MM-DD date for each weekend day.");
  }
  for (const row of rows) {
    // Column collation or type can make SQL match a different value.
    if (row.owner !== owner || row.store !== store || row.sku !== sku) {
      throw new Error("A row does not exactly match the requested owner, store and sku.");
    }
    if (row.complete !== 1) throw new Error("Every weekend day must be marked complete.");
    requireWhole("units", row.units, 0, 10_000);
  }

  const weeks = [];
  for (let i = 0; i < rows.length; i += 2) {
    weeks.push({ saturday: rows[i].units, sunday: rows[i + 1].units });
  }
  return { weeks, onHand, caseSize, seed, trials };
}

// Fake rows in memory. This never opens a database file.
function demo() {
  const pairs = [[42, 35], [38, 31], [55, 47], [29, 24], [61, 52], [44, 30], [36, 39], [48, 41]];
  const product = { owner: "demo-owner", store: "demo-store", sku: "demo-sku" };
  const cutoff = "2026-03-02";
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(`CREATE TABLE weekend_sales (
      owner TEXT, store TEXT, sku TEXT, day TEXT, units INTEGER, complete INTEGER)`);
    const insert = db.prepare("INSERT INTO weekend_sales VALUES (?, ?, ?, ?, ?, 1)");
    const units = pairs.flat();
    weekendDays(cutoff, pairs.length).forEach((day, i) => {
      insert.run(product.owner, product.store, product.sku, day, units[i]);
    });
    return readWeekendInput(db, {
      ...product, cutoff, weekends: pairs.length, onHand: 630, caseSize: 12, seed: 788, trials: 100_000,
    });
  } finally {
    db.close();
  }
}

if (import.meta.main) {
  if (process.argv.length === 2) {
    console.log(JSON.stringify(demo()));
  } else {
    console.error("Run the demo without arguments.");
    process.exitCode = 1;
  }
}
