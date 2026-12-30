import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("the restart command follows the displayed forecast through selection and reset", async t => {
  const html = readFileSync(new URL("./index.template.html", import.meta.url), "utf8");
  assert.match(html, /\/stock-restart-v3\/restock-worker-v3\.zip"/);
  assert.match(html, /\/releases\/tag\/stock-restart-v3"/);
  const keep = html.match(/<code>([^<]*)<span id="keep-stock">(\d+)<\/span>([^<]*)<\/code>/);
  assert.ok(keep, "missing quantity in the saved forecast command");
  assert.equal(keep[2], "300");
  const restart = html.match(/<code>([^<]*)<span id="restart-stock">(\d+)<\/span>([^<]*)<\/code>/);
  assert.ok(restart, "missing quantity in the restart command");
  const [, prefix, initial, suffix] = restart;
  assert.equal(initial, "300");

  // Use the template for defaults and Node's event dispatch for the actual viewer.
  // Chart geometry has its own tests. Here the SVG only needs to accept writes.
  const nodes = new Map();
  const byId = id => nodes.get(id);
  const document = { getElementById: byId, createElementNS: () => ({ setAttribute() {} }) };
  for (const [, id] of html.matchAll(/\bid="([^"]+)"/g)) {
    nodes.set(id, Object.assign(new EventTarget(), {
      id, ownerDocument: document, setAttribute() {}, replaceChildren() {},
    }));
  }
  for (const [, id, text] of html.matchAll(/<code id="(command|save)">([^<]+)<\/code>/g)) {
    byId(id).textContent = text;
  }
  byId("stock").value = html.match(/id="stock"[^>]*value="(\d+)"/)[1];
  byId("target").value = html.match(/<option value="(\d+)" selected/)[1];
  byId("restart-stock").textContent = initial;
  assert.ok(!("document" in globalThis));
  globalThis.document = document;
  t.after(() => { delete globalThis.document; });
  await import("./viewer.mjs");

  function check(stock, stockouts, totalShortfall) {
    assert.equal(byId("stock").value, String(stock));
    assert.equal(byId("amount").textContent, `${stock} units`);
    assert.equal(prefix + byId("restart-stock").textContent + suffix,
      `node --experimental-strip-types tests/mocks/check-restart.mjs --stock ${stock}`);
    assert.equal(keep[1] + byId("keep-stock").textContent + keep[3],
      `node tests/mocks/keep-forecast.mjs ${stock} "$HOME/epic-forecast"`);
    assert.ok(byId("command").textContent.includes(`forecast({stock:${stock}})`));
    assert.deepEqual(JSON.parse(byId("result").textContent), { trials: 100_000, stockouts, totalShortfall });
  }

  check(300, 49_415, 1_319_085);
  byId("stock").value = "320";
  byId("stock").dispatchEvent(new Event("input"));
  check(320, 26_785, 553_509);
  byId("stock").value = "0";
  byId("stock").dispatchEvent(new Event("input"));
  check(0, 100_000, 29_997_163);
  assert.equal(Number(byId("minimum").textContent), 354);
  byId("use").dispatchEvent(new Event("click"));
  check(354, 4_965, 71_602);
  byId("stock").value = "600";
  byId("stock").dispatchEvent(new Event("input"));
  check(600, 0, 0);
  byId("reset").dispatchEvent(new Event("click"));
  check(300, 49_415, 1_319_085);
});
