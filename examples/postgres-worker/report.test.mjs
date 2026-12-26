// Offline: the fake pool applies the filters in JavaScript. It does not run the SQL.
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildClosedMonth, buildReport } from "./report.mts";

const input = { month: "2026-11" };
const key = (signal = new AbortController().signal) => ({ owner: "alice", id: "one", signal });
const order = (order_id, changes) => ({
  owner: "alice", order_id, ordered_on: "2026-11-15",
  total_cents: 100, charge_cents: [100], refunded_cents: 0, ...changes,
});
const many = (count, prefix, changes) => Array.from({ length: count },
  (_, i) => order(prefix + String(i).padStart(4, "0"), changes));
const byBytes = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b));

// There is no connect(), so opening a transaction would fail.
function fakePool(orders, afterRead = () => {}) {
  const cursors = [];
  return {
    cursors,
    async query(text, values) {
      const [owner, firstDay, after = null, limit = Infinity] = values;
      assert.match(text, /WHERE owner = \$1\s+AND ordered_on >= \$2::date\s+AND ordered_on < \(\$2::date \+ interval '1 month'\)::date/);
      if (values.length === 4) {
        assert.match(text, /AND \(\$3::text IS NULL OR order_id COLLATE "C" > \$3::text\)\s+ORDER BY order_id COLLATE "C"\s+LIMIT \$4$/);
      }
      cursors.push(after);
      const rows = orders
        .filter(o => o.owner === owner && o.ordered_on.slice(0, 7) === firstDay.slice(0, 7) &&
          (after === null || byBytes(o.order_id, after) > 0))
        .sort((a, b) => byBytes(a.order_id, b.order_id))
        .slice(0, limit);
      afterRead(cursors.length);
      return { rows };
    },
  };
}

test("pages match the live report, including empty and non-ASCII IDs", async () => {
  const wrong = { charge_cents: [999] };
  const orders = [
    order(""), ...many(998, "a-"), order("é", { charge_cents: [100, 100] }),
    // UTF-16 order would put the emoji first. "C" puts it last.
    order("\uff5e", { charge_cents: [150] }), ...many(1100, "😀-"),
    order("b-other-owner", { ...wrong, owner: "bob" }),
    order("b-october", { ...wrong, ordered_on: "2026-10-31" }),
    order("b-december", { ...wrong, ordered_on: "2026-12-01" }),
  ];
  Object.assign(orders.find(o => o.order_id === "a-0001"), { charge_cents: [60] });
  Object.assign(orders.find(o => o.order_id === "😀-0000"), { charge_cents: [100, 100], refunded_cents: 100 });
  Object.assign(orders.find(o => o.order_id === "😀-1099"), { charge_cents: [50, 50] });

  const paged = fakePool(orders);
  const result = await buildClosedMonth(paged, input, key());
  assert.deepEqual(result, {
    month: "2026-11", ordersChecked: 2101, overpaidCents: 150, underpaidCents: 40,
    exceptions: [
      { orderId: "a-0001", problem: "underpaid", differenceCents: -40 },
      { orderId: "é", problem: "possible_duplicate", differenceCents: 100 },
      { orderId: "\uff5e", problem: "overcharged", differenceCents: 50 },
    ],
  });
  assert.deepEqual(paged.cursors, [null, "é", "😀-0998"]);

  const live = fakePool(orders);
  assert.deepEqual(await buildReport(live, input, { owner: "alice", id: "one" }), result);
  assert.equal(live.cursors.length, 1);
});

test("an empty month and an exactly full page both finish", async () => {
  for (const [count, reads] of [[0, 1], [1000, 2]]) {
    const pool = fakePool(many(count, "a-"));
    assert.deepEqual(await buildClosedMonth(pool, input, key()), {
      month: "2026-11", ordersChecked: count, overpaidCents: 0, underpaidCents: 0, exceptions: [],
    });
    assert.equal(pool.cursors.length, reads);
  }
});

test("abort before the first read, between pages and after the final read", async () => {
  for (const stopAfter of [0, 1, 2]) {
    const controller = new AbortController();
    const reason = new Error("claim lost");
    const pool = fakePool(many(1500, "a-"), reads => {
      if (reads === stopAfter) controller.abort(reason);
    });
    if (stopAfter === 0) controller.abort(reason);
    await assert.rejects(buildClosedMonth(pool, input, key(controller.signal)), error => error === reason);
    assert.equal(pool.cursors.length, stopAfter);
  }
});

test("allow exactly 64 KiB, then fail instead of truncating", async () => {
  const build = id => buildClosedMonth(fakePool([order(id, { charge_cents: [50] })]), input, key());
  const size = result => Buffer.byteLength(JSON.stringify(result));
  const longest = 65536 - size(await build("x")) + 1;
  assert.equal(size(await build("x".repeat(longest))), 65536);
  await assert.rejects(build("x".repeat(longest + 1)), /over 64 KiB/);

  const pool = fakePool(many(3000, "a-", { charge_cents: [50] }));
  await assert.rejects(buildClosedMonth(pool, input, key()), /over 64 KiB/);
  assert.ok(pool.cursors.length < 3, "stop before reading the whole month");
});

test("both reports distinguish integer installments from bigint strings", async () => {
  for (const build of [buildReport, buildClosedMonth]) {
    const payment = { total_cents: 6000, charge_cents: [3000, 3000] };
    const accepted = await build(fakePool([
      order("a", payment), order("b", { total_cents: 0, charge_cents: [] }),
    ]), input, key());
    assert.deepEqual(accepted, {
      month: input.month, ordersChecked: 2, overpaidCents: 0, underpaidCents: 0, exceptions: [],
    });
    // pg returns these values for bigint[] with the default type parsers.
    const wrong = order("b", { ...payment, charge_cents: ["3000", "3000"] });
    await assert.rejects(build(fakePool([order("a"), wrong]), input, key()), /whole, non-negative cents/);
  }
});

test("a malformed driver row or unsafe sum rejects the entire report", async () => {
  const max = Number.MAX_SAFE_INTEGER;
  for (const build of [buildReport, buildClosedMonth]) {
    for (const [rows, message] of [
      [null, /array of orders/],
      [[null], /text order ID/],
      [[order(42)], /text order ID/],
      [[order("", { charge_cents: [50] })], /empty ID/],
      [[order("a", { charge_cents: null })], /array of charges/],
      [[order("a", { charge_cents: "100" })], /array of charges/],
      [[order("a", { charge_cents: [0] })], /positive charges/],
      [[order("a", { charge_cents: [[100]] })], /whole, non-negative cents/],
      [[order("a", { total_cents: "100" })], /whole, non-negative cents/],
      [[order("a", { refunded_cents: -1 })], /whole, non-negative cents/],
      [[order("a", { charge_cents: [max, 1] })], /order's amounts are too large/],
      [many(2, "a-", { total_cents: 0, charge_cents: [max] }), /month's total is too large/],
      [many(2, "a-", { total_cents: max, charge_cents: [] }), /month's total is too large/],
    ]) await assert.rejects(build({ query: async () => ({ rows }) }, input, key()), message);
  }
});

test("a bad charge on a later page cannot return the first page's totals", async () => {
  const first = many(1000, "a-");
  first[0].charge_cents = [99];
  const pool = fakePool([...first, order("b", { charge_cents: [null] })]);
  await assert.rejects(buildClosedMonth(pool, input, key()), /whole, non-negative cents/);
  assert.equal(pool.cursors.length, 2);
});

test("reject bad input and pages that repeat", async () => {
  const unused = fakePool([]);
  for (const bad of [null, {}, { month: "2026-13" }, { month: "2026-11", owner: "bob" }]) {
    await assert.rejects(buildClosedMonth(unused, bad, key()), /YYYY-MM/);
  }
  assert.equal(unused.cursors.length, 0);

  const page = many(1000, "a-");
  const stuck = { query: async () => ({ rows: page }) };
  await assert.rejects(buildClosedMonth(stuck, input, key()), /did not move forward/);
});
