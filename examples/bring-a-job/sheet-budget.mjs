// Time only the synchronous calls. Don't create a queue or load an app.
import { deepStrictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compareSheetQuotes } from "./sheet-quotes.mts";

function measure(file, budgetMs, orders, pieces, tooSmall, expected) {
  const input = JSON.parse(readFileSync(new URL(file, import.meta.url)));
  const ranked = expected.map(([offer, sheets, totalCents, wasteMm2]) =>
    ({ offer, sheets, totalCents, wasteMm2 }));
  const directMs = [];
  for (let i = 0; i < 3; i++) {
    const start = process.hrtime.bigint();
    const result = compareSheetQuotes(input);
    directMs.push(Number(process.hrtime.bigint() - start) / 1e6);
    deepStrictEqual(result, { kind: "synthetic-material-estimates", orders, pieces, ranked, tooSmall });
  }
  return { file, pieces, best: ranked[0], directMs, overBudgetCalls: directMs.filter(ms => ms > budgetMs).length };
}

if (import.meta.main) {
  const [flag, value, ...extra] = process.argv.slice(2);
  const budgetMs = Number(value);
  if (flag !== "--budget-ms" || !/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(budgetMs) || extra.length) {
    console.error("Usage: node sheet-budget.mjs --budget-ms N (positive whole milliseconds)");
    process.exitCode = 2;
  } else {
    // Known fixture answers in price order. Check every offer before reporting times.
    const samples = [
      measure("sheet-quotes.json", budgetMs, 2, 6, [4], [
        [2, 3, 4850, 594300], [1, 5, 5800, 1980000], [3, 2, 7400, 4333600],
      ]),
      measure("sheet-batch.json", budgetMs, 4, 5400, [8], [
        [3, 645, 3274750, 155696000], [7, 1178, 4016140, 975246250],
        [5, 1689, 4111600, 1063806050], [1, 3775, 4187500, 953660000],
        [4, 1957, 4443750, 1406000000], [2, 3025, 4713750, 468412500],
        [6, 1356, 5313400, 2140940000],
      ]),
    ];
    console.log(JSON.stringify({ node: process.version, budgetMs, samples }, null, 2));
  }
}
