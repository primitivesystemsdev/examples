// Same synthetic rows as first-export/worker.mjs. No database or file access.
export function smallBalances({ month, maxCents }: { month: string; maxCents: number }) {
  if (typeof month !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw new Error("Expected YYYY-MM.");
  }
  if (!Number.isInteger(maxCents) || maxCents < 0 || maxCents > 99) {
    throw new Error("Choose a whole number of cents from 0 to 99.");
  }
  const lines = ["account,month,row,total_cents"];
  for (let row = 0; row < 100_000; row++) {
    const cents = (17 * row) % 997;
    if (cents <= maxCents) lines.push(`alice,${month},${row},${cents}`);
  }
  return lines.join("\n") + "\n";
}
