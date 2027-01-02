import assert from "node:assert/strict";
import { readPage } from "./read-page.mjs";

const orders = new Map();
for (const page of [1, 2]) {
  const request = new Request(`https://example.invalid/orders?snapshot=orders-2026-01-01&page=${page}`);
  const response = await readPage(request);
  assert.equal(response.status, 200);
  const { rows } = await response.json();
  assert.equal(rows.length, 2);
  for (const { order_id, cents } of rows) {
    if (orders.has(order_id)) assert.equal(orders.get(order_id), cents);
    orders.set(order_id, cents);
  }
}
assert.deepEqual([...orders], [["a", 150], ["b", 250], ["c", 600]]);
console.log("Two checked pages, three orders, 1000 cents.");
