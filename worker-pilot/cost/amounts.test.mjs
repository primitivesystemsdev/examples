import assert from "node:assert/strict";
import test from "node:test";
import { dollars, parseCount } from "./amounts.mjs";

const max = Number.MAX_SAFE_INTEGER;

test("parseCount accepts plain digits with surrounding whitespace", () => {
  for (const [raw, expected] of [
    ["0", 0],
    ["000", 0],
    ["007", 7],
    ["300", 300],
    [" \t42\n", 42],
    [String(max), max],
    [`000${max}`, max],
  ])
    assert.equal(parseCount(raw), expected);
});

test("parseCount rejects other types and number formats", () => {
  const types = [undefined, null, true, 4, 4n, NaN, [], ["4"], {}, new String("4"), Symbol("4")];
  const formats = [
    "", " \n", "+4", "-4", "-0", "4.0", "4.", ".5", "1,000", "1_000", "1 000",
    "1e3", "0x10", "4n", "NaN", "Infinity", "٤", "４",
  ];
  for (const bad of [...types, ...formats])
    assert.throws(() => parseCount(bad), { name: "RangeError", message: /digits only/ });
});

test("parseCount rejects unsafe integers", () => {
  for (const bad of ["9007199254740992", "9007199254740993", "9".repeat(400)])
    assert.throws(() => parseCount(bad), { name: "RangeError", message: /too large/ });
});

test("dollars renders exact amounts with 2 to 6 fractional digits", () => {
  for (const [microUsd, expected] of [
    [0, "$0.00"],
    [1, "$0.000001"],
    [10, "$0.00001"],
    [6_000, "$0.006"],
    [10_000, "$0.01"],
    [999_999, "$0.999999"],
    [1_000_000, "$1.00"],
    [1_800_000, "$1.80"],
    [999_000_000, "$999.00"],
    [1_000_000_000, "$1,000.00"],
    [1_234_567_890_000, "$1,234,567.89"],
    [max, "$9,007,199,254.740991"],
  ])
    assert.equal(dollars(microUsd), expected);
});

test("dollars rejects anything but a nonnegative safe integer", () => {
  for (const bad of [undefined, null, true, "4", 4n, [], {}, -1, 1.5, NaN, Infinity, max + 1])
    assert.throws(() => dollars(bad), { name: "RangeError", message: /micro-USD/ });
});
