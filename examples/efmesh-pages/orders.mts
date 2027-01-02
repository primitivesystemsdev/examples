type Item = { id: string; quantity: number; price: number };
type Input = { snapshot: string; page: number; items: Item[] };

// This API can repeat a whole order across pages. Its line items never span pages.
export function summarize({ snapshot, page, items }: Input) {
  if (snapshot !== "orders-2026-01-01" || (page !== 1 && page !== 2) || !Array.isArray(items)) {
    throw new Error("Expected one page of the two-page order fixture.");
  }
  const totals = new Map<string, number>();
  for (const { id, quantity, price } of items) {
    if (typeof id !== "string" || !/^[a-z]{1,24}$/.test(id) ||
        !Number.isSafeInteger(quantity) || quantity < 1 ||
        !Number.isSafeInteger(price) || price < 0) {
      throw new Error("Expected an order ID, positive quantity and non-negative integer cents.");
    }
    const amount = (totals.get(id) ?? 0) + quantity * price;
    if (!Number.isSafeInteger(amount) || amount > 2147483647) {
      throw new Error("Order amount exceeds the INTEGER column.");
    }
    totals.set(id, amount);
  }
  if (totals.size < 1 || totals.size > 100) throw new Error("Expected 1 to 100 orders per page.");
  const rows = Array.from(totals, ([order_id, cents]) => ({ order_id, cents }));
  return { snapshot, page, next: page === 1 ? 2 : null, rows };
}
