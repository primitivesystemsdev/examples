// This calculation only sees the approved snapshot. It has no access to the session or Permit.
export function stockReport(rows: { sku: string; stock: number; reserved: number }[]) {
  const short = rows.filter((row) => row.stock < row.reserved);
  return { count: short.length, items: short.map((row) => row.sku) };
}
