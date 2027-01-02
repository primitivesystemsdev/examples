import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import ExcelJS from "exceljs";
import { check } from "./manifest.mjs";

const cwd = import.meta.dirname;
const input = readFileSync(join(cwd, "dispatch.json"));
const result = JSON.parse(execFileSync(process.execPath, [
  "first-job/worker.mjs", "result-checked", "west-17",
], { cwd, input, encoding: "utf8" }));
const request = JSON.parse(input);
assert.deepEqual(request, { batch: "west-17", parcels: 20_001 });
assert.deepEqual(result, await check(request));
assert.ok(result.bytes > 256 * 1024, "Expected a workbook larger than the JSON limit");

// Read the bounded fixture back independently. Never parse an uploaded file here.
const book = new ExcelJS.Workbook();
await book.xlsx.readFile(join(cwd, "west-17", "parcels.xlsx"));
assert.equal(book.worksheets.length, 3);
let parcel = 0;
for (const [i, sheet] of book.worksheets.entries()) {
  assert.equal(sheet.name, "Load " + (i + 1));
  assert.deepEqual(sheet.getRow(1).values.slice(1), ["Parcel", "Route", "Weight (g)"]);
  assert.equal(sheet.rowCount, [10_001, 10_001, 2][i]);
  for (let row = 2; row <= sheet.rowCount; row++) {
    parcel++;
    assert.deepEqual(sheet.getRow(row).values.slice(1), [
      String(parcel).padStart(18, "0"), "R" + (1 + (parcel - 1) % 29), 250 + (parcel - 1) % 750,
    ]);
  }
}
assert.equal(parcel, request.parcels);
console.log("Verified west-17/parcels.xlsx", result);
