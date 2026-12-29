import assert from "node:assert/strict";
import { test } from "node:test";
import { buildExport } from "../first-export/worker.mjs";
import { smallBalances } from "./small-balances.mts";

test("a CSV can fit in 64 KiB while its JSON answer is too large to stage", () => {
  const month = "2026-11";
  const [header, ...rows] = buildExport(month).csv.trimEnd().split("\n");
  assert.equal(rows.length, 100_000);
  for (const [maxCents, count, csvBytes, jsonBytes] of [
    [26, 2710, 61049, 63762],
    [27, 2810, 63338, 66151],
  ]) {
    // The synthetic fixture has four unquoted fields per line.
    const selected = rows.filter(row => Number(row.split(",")[3]) <= maxCents);
    const csv = smallBalances({ month, maxCents });
    assert.equal(selected.length, count);
    assert.equal(csv, [header, ...selected].join("\n") + "\n");
    assert.equal(Buffer.byteLength(csv), csvBytes);
    assert.equal(Buffer.byteLength(JSON.stringify(csv)), jsonBytes);
  }
  assert.throws(() => smallBalances({ month, maxCents: 26.5 }), /whole number/);
  assert.throws(() => smallBalances({ month: "2026-13", maxCents: 26 }), /YYYY-MM/);
});
