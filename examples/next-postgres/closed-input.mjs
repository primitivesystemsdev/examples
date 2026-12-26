// For a separate queue. Keep the original input.mjs as month.mjs beside this file.
import { isReportInput as validMonth } from "./month.mjs";

// Add a month only after freezing orders, payments and refunds for every owner.
// Keep old entries so clients can still confirm saved requests.
const frozenMonths = new Set([
  // "2026-11",
]);

export function isReportInput(input) {
  return validMonth(input) && frozenMonths.has(input.month);
}
