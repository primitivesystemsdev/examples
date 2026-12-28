import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { readWeekendInput } from "./weekend-input.mjs";

// The second weekend is Saturday, December 31 and Sunday, January 1.
const request = {
  owner: "owner-a", store: "store-1", sku: "sku-1", cutoff: "2023-01-02", weekends: 2,
  onHand: 630, caseSize: 12, seed: 788, trials: 1000,
};
const totals = [["2022-12-24", 42], ["2022-12-25", 0], ["2022-12-31", 55], ["2023-01-01", 47]];
const expected = {
  weeks: [{ saturday: 42, sunday: 0 }, { saturday: 55, sunday: 47 }],
  onHand: 630, caseSize: 12, seed: 788, trials: 1000,
};

function add(db, row) {
  const { owner, store, sku, day, units, complete } = { ...request, units: 9999, complete: 1, ...row };
  db.prepare("INSERT INTO weekend_sales VALUES (?, ?, ?, ?, ?, ?)").run(owner, store, sku, day, units, complete);
}

// Untyped columns let tests store malformed values. Rows go in newest first.
function openShop(t, { rows = totals, ownerType = "TEXT", options = {} } = {}) {
  const db = new DatabaseSync(":memory:", options);
  t.after(() => { if (db.isOpen) db.close(); });
  db.exec(`CREATE TABLE weekend_sales (owner ${ownerType}, store TEXT, sku TEXT, day, units, complete)`);
  for (const [day, units] of rows.toReversed()) add(db, { day, units });
  return db;
}

function assertPrivateFailure(db, pattern, input = request) {
  assert.throws(() => readWeekendInput(db, input), error => {
    assert.match(error.message, pattern);
    assert.doesNotMatch(error.message, /owner-|store-|sku-|202[23]|9007199254740993/i);
    assert.equal(error.cause, undefined);
    return true;
  });
}

test("returns only the selected weekends, oldest first, and keeps zero", t => {
  const db = openShop(t);
  // Before the window, a weekday, the cutoff and the next weekend are all out of scope.
  for (const day of ["2022-12-18", "2022-12-28", "2023-01-02", "2023-01-07"]) add(db, { day, complete: 0 });
  const output = readWeekendInput(db, request);
  assert.deepEqual(output, expected);
  assert.equal(JSON.stringify(output), JSON.stringify(expected));
});

test("keeps owners, stores and SKUs separate", t => {
  const db = openShop(t);
  for (const other of [{ owner: "owner-b" }, { store: "store-2" }, { sku: "sku-2" }]) {
    for (const [day] of totals) add(db, { ...other, day, units: 7 });
    assert.deepEqual(readWeekendInput(db, { ...request, ...other }).weeks,
      [{ saturday: 7, sunday: 7 }, { saturday: 7, sunday: 7 }]);
    add(db, { ...other, day: "2023-1-1" });
  }
  assert.deepEqual(readWeekendInput(db, request), expected);

  // Another owner's row must not fill a gap.
  db.exec("DELETE FROM weekend_sales WHERE owner = 'owner-a' AND store = 'store-1' AND sku = 'sku-1' AND day = '2022-12-31'");
  assertPrivateFailure(db, /exactly one row/);
});

test("rejects a loose dimension match", t => {
  const db = openShop(t, { ownerType: "TEXT COLLATE NOCASE" });
  assertPrivateFailure(db, /exactly match/, { ...request, owner: "OWNER-A" });
});

test("uses calendar days in any time zone, including leap day", t => {
  const original = process.env.TZ;
  t.after(() => {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  });
  const db = openShop(t, {
    rows: [["2020-02-22", 1], ["2020-02-23", 2], ["2020-02-29", 3], ["2020-03-01", 4]],
  });
  for (const zone of ["UTC", "America/Los_Angeles", "Pacific/Kiritimati"]) {
    process.env.TZ = zone;
    assert.deepEqual(readWeekendInput(db, { ...request, cutoff: "2020-03-02" }).weeks,
      [{ saturday: 1, sunday: 2 }, { saturday: 3, sunday: 4 }]);
  }
});

test("reads 52 weekends", t => {
  const rows = [];
  for (let week = 0; week < 52; week++) {
    // Saturday, January 1, 2022 is 52 weeks before Saturday, December 31.
    // Start one week later so the last weekend ends on January 1, 2023.
    rows.push([new Date(Date.UTC(2022, 0, 8 + week * 7)).toISOString().slice(0, 10), week]);
    rows.push([new Date(Date.UTC(2022, 0, 9 + week * 7)).toISOString().slice(0, 10), week + 100]);
  }
  const { weeks } = readWeekendInput(openShop(t, { rows }), { ...request, weekends: 52 });
  assert.equal(weeks.length, 52);
  assert.deepEqual(weeks[0], { saturday: 0, sunday: 100 });
  assert.deepEqual(weeks[51], { saturday: 51, sunday: 151 });
});

const change = set => `UPDATE weekend_sales SET ${set} WHERE day = '2022-12-31'`;
const badRows = [
  ["missing day", "DELETE FROM weekend_sales WHERE day = '2022-12-31'", /exactly one row/],
  ["duplicate", "INSERT INTO weekend_sales SELECT * FROM weekend_sales WHERE day = '2022-12-31'", /exactly one row/],
  ["duplicate hiding a gap", change("day = '2022-12-24'"), /exactly one row/],
  ["extra malformed date", "INSERT INTO weekend_sales VALUES ('owner-a', 'store-1', 'sku-1', '2023-1-1', 5, 1)", /exactly one row/],
  ...["'2022-12-31 '", "'2022-12-31T00:00:00'", "'2022-02-30'", "20221231", "NULL"]
    .map(value => [`day ${value}`, change(`day = ${value}`), /exactly one row/]),
  ...["-1", "10001", "1.5", "'42'", "NULL"]
    .map(value => [`units ${value}`, change(`units = ${value}`), /units must be/]),
  ["units too large for JavaScript", change("units = 9007199254740993"), /Could not read/],
  ...["0", "2", "'1'", "NULL"]
    .map(value => [`complete ${value}`, change(`complete = ${value}`), /marked complete/]),
];
for (const [name, sql, pattern] of badRows) {
  test(`rejects ${name}`, t => {
    const db = openShop(t);
    db.exec(sql);
    assertPrivateFailure(db, pattern);
  });
}

test("rejects invalid inputs before reading", () => {
  const invalid = {
    owner: ["", 1, undefined],
    store: ["", null],
    sku: ["", {}],
    cutoff: ["2023-01-01", "2023-01-03", "2023-1-2", "2023-02-30", "2023-01-02T00:00:00Z", "2023-01-02\n", ["2023-01-02"], undefined],
    weekends: [1, 53, 2.5, "2"],
    onHand: [-1, 160_001, 0.5, "0"],
    caseSize: [0, 501, 1.5],
    seed: [0, 1_000_000_001, NaN],
    trials: [0, 1_000_001, 1n],
  };
  for (const [name, values] of Object.entries(invalid)) {
    // A null database would give a different error if a read were attempted.
    for (const value of values) {
      assertPrivateFailure(null, new RegExp(`^${name} must be`), { ...request, [name]: value });
    }
  }
});

test("accepts the numeric limits", t => {
  const db = openShop(t);
  db.exec(change("units = 10000"));
  for (const limits of [
    { onHand: 0, caseSize: 1, seed: 1, trials: 1 },
    { onHand: 160_000, caseSize: 500, seed: 1_000_000_000, trials: 1_000_000 },
  ]) {
    assert.deepEqual(readWeekendInput(db, { ...request, ...limits }),
      { weeks: [{ saturday: 42, sunday: 0 }, { saturday: 10_000, sunday: 47 }], ...limits });
  }
});

test("prepares one bound query and changes nothing", t => {
  const db = openShop(t);
  const snapshot = () => [
    db.prepare("SELECT * FROM weekend_sales ORDER BY rowid").all(),
    db.prepare("SELECT total_changes() AS changes").get(),
  ];
  const before = snapshot();
  db.exec("PRAGMA query_only = ON");
  const queries = [];
  const recorder = { prepare(sql) { queries.push(sql); return db.prepare(sql); } };
  assert.deepEqual(readWeekendInput(recorder, request), expected);
  assert.equal(queries.length, 1);
  assert.doesNotMatch(queries[0], /owner-a|store-1|sku-1|202[23]/);
  assert.deepEqual(snapshot(), before);
});

test("handles database-wide result formats", t => {
  const db = openShop(t, { options: { readBigInts: true, returnArrays: true } });
  assert.deepEqual(readWeekendInput(db, request), expected);
});

test("hides database errors", t => {
  const db = openShop(t);
  db.close();
  assertPrivateFailure(db, /^Could not read weekend_sales\.$/);
});

test("demo prints only compact JSON and rejects arguments", () => {
  const file = fileURLToPath(new URL("./weekend-input.mjs", import.meta.url));
  const run = (...args) => spawnSync(process.execPath, [file, ...args], { encoding: "utf8" });
  const demo = run();
  assert.equal(demo.status, 0);
  assert.equal(demo.stdout, '{"weeks":[{"saturday":42,"sunday":35},{"saturday":38,"sunday":31},' +
    '{"saturday":55,"sunday":47},{"saturday":29,"sunday":24},{"saturday":61,"sunday":52},' +
    '{"saturday":44,"sunday":30},{"saturday":36,"sunday":39},{"saturday":48,"sunday":41}],' +
    '"onHand":630,"caseSize":12,"seed":788,"trials":100000}\n');
  const extra = run("shop.db");
  assert.equal(extra.status, 1);
  assert.equal(extra.stdout, "");
});
