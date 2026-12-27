import { hash } from 'node:crypto';
import { parseJobInput } from './first-job/check-job-input.mjs';
import { readJobResult, readJobStatusChecked, requestJobChecked } from './first-job/client.mjs';

// One trusted subscription per private queue. Verify the sender, timestamp,
// subscription and delivery identity before calling this with the original Buffer.
export function paidInput(body) {
  const { event, data } = parseJobInput(body);
  const { orderId, payments } = data ?? {};
  if (event !== 'order.paid' || typeof orderId !== 'string' || !/^[\w-]{1,64}$/.test(orderId) ||
      !Array.isArray(payments) || !payments.length || payments.length > 32) {
    throw new TypeError('Expected a paid order');
  }
  const methods = payments.map(payment => {
    const method = payment?.method;
    if (typeof method !== 'string' || !/^[A-Z][A-Z_]{0,31}$/.test(method)) throw new TypeError('Invalid method');
    return method;
  });
  // Bind the exact bytes even if the report ignores the field that changed.
  return Buffer.from(JSON.stringify({ orderId, methods, bodySha256: hash('sha256', body) }));
}

// Only this path can enqueue. Return a status to the sender, never the report.
export async function acknowledge(id, body) {
  const saved = await requestJobChecked(id, paidInput(body), { timeoutMs: 3000 });
  if (saved.ok) return 202;
  return saved.outcome === 'conflict' ? 409 : 503;
}

// For an authorized operator with the original delivery. No save on a missing reply.
export async function check(id, body) {
  const found = await readJobStatusChecked(id, paidInput(body));
  if (!found.ok) return { status: found.outcome };
  const { status } = found.receipt;
  if (status === 'pending') return { status };
  const result = await readJobResult(found.receipt);
  return result.ok ? { status, report: result.value } : { status: 'unknown' };
}
