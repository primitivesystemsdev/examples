// One synthetic invoice in one currency. A repeated event can describe the same charge.
type Event = { charge: string; state: 'settled' | 'pending'; cents: number };

export function check({ dueCents, events }: { dueCents: number; events: Event[] }) {
  if (!Number.isSafeInteger(dueCents) || dueCents < 0 || !Array.isArray(events)) {
    throw new Error('Review the invoice');
  }
  const settled = new Map<string, number>();
  for (const event of events) {
    if (typeof event.charge !== 'string' || !event.charge.trim()) {
      throw new Error('Review the charge ID');
    }
    if (event.state === 'pending') continue;
    if (event.state !== 'settled' || !Number.isSafeInteger(event.cents) || event.cents < 0) {
      throw new Error('Review the payment event');
    }
    const previous = settled.get(event.charge);
    if (previous !== undefined && previous !== event.cents) throw new Error('Review this charge');
    settled.set(event.charge, event.cents);
  }
  const paidCents = [...settled.values()].reduce((sum, cents) => sum + cents, 0);
  if (!Number.isSafeInteger(paidCents)) throw new Error('Review the total');
  return { settled: settled.size, paidCents, review: paidCents > dueCents };
}
