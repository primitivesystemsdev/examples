import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { summarize } from "./orders.mts";
import { readPage } from "./read-page.mjs";

const input = (page) => JSON.parse(readFileSync(new URL(`page-${page}.json`, import.meta.url), "utf8"));

test("adjacent pages repeat one complete order", () => {
  const first = summarize(input(1));
  const last = summarize(input(2));
  assert.deepEqual(first, {
    snapshot: "orders-2026-01-01", page: 1, next: 2,
    rows: [{ order_id: "a", cents: 150 }, { order_id: "b", cents: 250 }],
  });
  assert.deepEqual(last, {
    snapshot: first.snapshot, page: 2, next: null,
    rows: [first.rows[1], { order_id: "c", cents: 600 }],
  });
});

test("refuse fractional cents and overflow before writing Parquet", () => {
  const invalid = input(1);
  invalid.items[0].price = 0.01;
  assert.throws(() => summarize(invalid), /integer cents/);
  invalid.items[0].price = 2147483647;
  assert.throws(() => summarize(invalid), /INTEGER/);
});

test("reject an unrelated snapshot before starting a reader", async () => {
  const request = new Request("https://example.invalid/orders?snapshot=other&page=1");
  assert.equal((await readPage(request)).status, 404);
});
