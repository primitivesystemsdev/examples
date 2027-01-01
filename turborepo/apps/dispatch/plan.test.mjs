import assert from "node:assert/strict";
import { test } from "node:test";
import { splitOrders } from "./plan.mts";

test("the sample finishes in fifteen minutes", () => {
  assert.deepEqual(splitOrders([8, 7, 6, 5, 4]), [
    { orders: [1, 2], minutes: 15 },
    { orders: [3, 4, 5], minutes: 15 }
  ]);
});

test("match exhaustive search and use each order once", () => {
  for (const times of [[9, 1], [4, 4, 4], [7, 6, 3, 3, 2], [13, 8, 9, 4, 3, 2]]) {
    const plan = splitOrders(times);
    const ids = plan.flatMap(station => station.orders);
    assert.deepEqual(ids.sort((a, b) => a - b), times.map((_, i) => i + 1));
    for (const { orders, minutes } of plan) {
      assert.equal(minutes, orders.reduce((sum, id) => sum + times[id - 1], 0));
    }
    const sums = times.reduce((all, t) => all.concat(all.map(sum => sum + t)), [0]);
    const total = sums.at(-1);
    const optimum = Math.min(...sums.map(sum => Math.max(sum, total - sum)));
    assert.equal(Math.max(...plan.map(station => station.minutes)), optimum);
  }
});

test("reject missing, fractional or excessive packing times", () => {
  for (const input of [null, [1], [1, 0], [1, 2.5], [1, 2001], Array(401).fill(1)]) {
    assert.throws(() => splitOrders(input));
  }
});
