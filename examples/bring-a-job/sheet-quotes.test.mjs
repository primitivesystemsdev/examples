import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { compareSheetQuotes } from "./sheet-quotes.mts";

const sample = JSON.parse(readFileSync(new URL("./sheet-quotes.json", import.meta.url)));

test("one delivery for both orders but no sharing offcuts", () => {
  const before = structuredClone(sample);
  assert.deepEqual(compareSheetQuotes(sample), {
    kind: "synthetic-material-estimates", orders: 2, pieces: 6,
    ranked: [
      { offer: 2, sheets: 3, totalCents: 4850, wasteMm2: 594300 },
      { offer: 1, sheets: 5, totalCents: 5800, wasteMm2: 1980000 },
      { offer: 3, sheets: 2, totalCents: 7400, wasteMm2: 4333600 },
    ],
    tooSmall: [4],
  });
  assert.deepEqual(sample, before);
  // Without a blade gap two 600 mm panels fit across the cheaper stock.
  assert.equal(compareSheetQuotes({ ...sample, kerf: 0 }).ranked[0].offer, 1);
});

test("only rotate with permission, preserve ties and decline impossible orders", () => {
  const parts = [{ order: 1, width: 610, height: 1210, quantity: 1 }];
  const batch = { ...sample, parts, offers: [sample.offers[1], sample.offers[1]] };
  assert.deepEqual(compareSheetQuotes(batch).tooSmall, [1, 2]);
  assert.deepEqual(compareSheetQuotes(batch).ranked, []);
  const result = compareSheetQuotes({ ...batch, allowRotation: true });
  assert.deepEqual(result.ranked.map(r => [r.offer, r.totalCents]), [[1, 1750], [2, 1750]]);
});

test("validate the entire batch before returning a ranking", () => {
  const [line, other] = sample.parts;
  const [offer] = sample.offers;
  for (const changes of [
    { kerf: 0.5 }, { allowRotation: "false" }, { offers: [offer] }, { parts: [] },
    { parts: [{ ...line, quantity: -1 }] },
    { parts: [{ ...line, quantity: 1500 }, other, line] },
    { offers: [offer, { ...offer, sheetCents: 2.5 }] },
    { offers: [offer, { ...offer, width: 1, deliveryCents: -1 }] },
  ]) {
    assert.throws(() => compareSheetQuotes({ ...sample, ...changes }));
  }
});

test("rank the larger shop batch without returning individual placements", () => {
  const batch = JSON.parse(readFileSync(new URL("./sheet-batch.json", import.meta.url)));
  const report = compareSheetQuotes(batch);
  assert.equal(report.orders, 4);
  assert.equal(report.pieces, 5400);
  assert.deepEqual(report.tooSmall, [8]);
  assert.equal(report.ranked.length, 7);
  assert.deepEqual(report.ranked[0], {
    offer: 3, sheets: 645, totalCents: 645 * 4950 + 82000, wasteMm2: 155696000,
  });
  assert.ok(Buffer.byteLength(JSON.stringify(report)) < 1024);
});
