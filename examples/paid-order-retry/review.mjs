// Replace this small check with a slower, repeatable report.
export function review({ orderId, methods }) {
  const tenders = [...new Set(methods)].sort();
  return { orderId, tenders, mixed: tenders.length > 1 };
}
