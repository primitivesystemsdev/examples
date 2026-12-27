type Report = {
  period: { previousFrom: string; from: string; to: string };
  orders: { day: string; cents: number; approved: boolean }[];
};

function validDay(day: string) {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(day);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
}

export function compareOrders({ period, orders }: Report) {
  const { previousFrom, from, to } = period;
  if (![previousFrom, from, to].every(validDay) || !(previousFrom < from && from < to)) {
    throw new Error("Use three increasing calendar dates.");
  }
  if (!Array.isArray(orders) || orders.length < 1 || orders.length > 1000) throw new Error("Expected 1–1,000 orders.");
  let cents = 0;
  let previousCents = 0;
  for (const order of orders) {
    if (!validDay(order.day) || typeof order.approved !== "boolean" ||
        !Number.isInteger(order.cents) || order.cents < 0 || order.cents > 1_000_000_000) {
      throw new Error("Check the order date, approval and whole cents.");
    }
    if (!order.approved || order.day < previousFrom || order.day >= to) continue;
    if (order.day < from) previousCents += order.cents;
    else cents += order.cents;
  }
  return { cents, previousCents, changeCents: cents - previousCents };
}
