// Run from the trusted, extracted demo. This reads the saved shop and runs only the local TypeScript job.
import assert from "node:assert/strict";
import { lstatSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { parseJobInput } from "../../examples/check-job-input.mjs";
import inventory from "../../jobs/inventory.ts";

function finishedAnswer(revision, stock) {
  assert(lstatSync("shop").isDirectory());
  for (const file of ["shop/revision", "shop/stock.sqlite"]) {
    const info = lstatSync(file);
    assert(info.isFile() && info.nlink === 1);
  }
  assert.equal(readFileSync("shop/revision", "utf8"), revision);

  // Match the shop's saved answer to the worker's copy for this same request.
  const db = new DatabaseSync("shop/stock.sqlite", { readOnly: true });
  try {
    const row = db.prepare(`
      SELECT f.answer
      FROM stock AS s JOIN forecasts AS f USING (owner, item, revision)
      JOIN demo AS d ON d.key = f.request_key AND d.run = f.run
                    AND d.stock = f.units AND d.answer = f.answer
      WHERE s.owner = 1 AND s.item = 1 AND s.revision = ? AND f.units = ?
        AND f.sent IS NOT NULL AND f.terminal = 'succeeded'
    `).get(revision, stock);
    assert.equal(typeof row?.answer, "string");
    return parseJobInput(Buffer.from(row.answer));
  } finally {
    db.close();
  }
}

let message = "Use compare.mjs APPROVED_REVISION STOCK from the original shop folder.";
try {
  const [revision, units, ...extra] = process.argv.slice(2);
  assert(!extra.length && /^[0-9a-f]{32}$/.test(revision) && /^(0|[1-9][0-9]{0,3}|10000)$/.test(units));
  const input = inventory.input.parse({ seed: 41, stock: Number(units), trials: 100000 });
  message = "No verified answer. Check the original shop, approved revision, stock and completed forecast.";
  const saved = finishedAnswer(revision, input.stock);
  message = "No match. Check the saved result and the TypeScript calculation before uploading anything.";
  const result = await inventory.run(input, {
    signal: new AbortController().signal, progress: async n => assert.equal(n, 100),
  });
  assert.deepEqual(result, saved);
  console.log(JSON.stringify({ mode: "local", matchesSavedResult: true, revision, input, result }));
} catch {
  console.error(message);
  process.exitCode = 1;
}
