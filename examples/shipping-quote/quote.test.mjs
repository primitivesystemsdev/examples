import { deepStrictEqual, throws } from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { quote } from "./quote.mts";

const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url), "utf8"));
const order = read("./order.json");

test("two 600 g boxes cost less than starting with the largest box", () => {
  deepStrictEqual(quote(order), read("./expected.json"));
});

test("ties favor fewer boxes, then the earliest last cut", () => {
  const small = { capacityGrams: 1, priceCents: 2 };
  const large = { capacityGrams: 2, priceCents: 4 };
  deepStrictEqual(quote({ grams: [1, 1, 1], boxes: [small, large] }),
    { totalCents: 6, ends: [1, 3] });
});

test("a missing fit, a fractional price and an unrecognized field stop the quote", () => {
  throws(() => quote({ ...order, grams: [1001] }), /fit/);
  throws(() => quote({ ...order, boxes: [{ capacityGrams: 600, priceCents: 2.1 }] }), /integers/);
  throws(() => quote({ ...order, currency: "USD" }), /only grams and boxes/);
});

test("a full batch of 20,000 items still uses two items per box", () => {
  const grams = Array.from({ length: 20_000 }, (_, i) => i % 2 ? 200 : 400);
  const ends = Array.from({ length: 10_000 }, (_, i) => 2 * (i + 1));
  deepStrictEqual(quote({ ...order, grams }), { totalCents: 890_000, ends });
});
