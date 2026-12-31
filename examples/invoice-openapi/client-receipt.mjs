// Check one invoice with the original account's authenticated fetch.
// Relative requests stay on that origin. No submission, polling loop or worker.
const confirmPath = "/invoices/requests/confirm";
const safeId = /^[a-z0-9][a-z0-9-]{0,63}$/;
const fresh = { cache: "no-store", mode: "same-origin", redirect: "error" };

/** Read a 202 or confirmation. Pass response.clone() if a client also reads the body. */
export async function captureReceipt(response, id) {
  const { status } = response;
  must(typeof id === "string" && safeId.test(id), "Invalid expected ID.");
  must(status === 202 || status === 200, `Expected a 202 or 200 receipt, got ${status}.`);
  const receipt = { status, location: response.headers.get("location"), body: await readJson(response) };
  checkReceipt(receipt, id);
  return receipt;
}

/**
 * The ID and total alone cannot distinguish [50, 75] from [75, 50].
 * Confirm the original amounts in order, even if we have a saved receipt.
 * An uncertain reply is a reason to stop. Never repeat the original submission.
 */
export async function checkInvoice({ id, invoice, receipt, fetch }) {
  const cents = checkInput(id, invoice);
  if (receipt != null) checkReceipt(receipt, id);
  const done = receipt?.body?.status === "succeeded";
  const reply = await fetch(confirmPath, {
    ...fresh,
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id, cents }),
  });
  must(reply.status === 200, `confirmInvoice returned ${reply.status}. Do not resubmit.`);
  const confirmed = await captureReceipt(reply, id);
  if (confirmed.body.status === "pending") {
    must(!done, "Stale confirmation. This invoice already succeeded.");
    return { status: "pending", receipt: confirmed };
  }

  // Use the original ID. Neither response gets to redirect the check.
  const result = await fetch(`/invoices/${id}`, { ...fresh, method: "GET" });
  must(result.status !== 202, "Stale reply. This invoice already succeeded.");
  must(result.status === 200, `getInvoice returned ${result.status}.`);
  const job = await readJson(result);
  must(hasExactly(job, "status", "result") && job.status === "succeeded" &&
    hasExactly(job.result, "count", "total"), "Invalid result.");
  const { count, total } = job.result;
  must(count === cents.length && total === cents.reduce((sum, n) => sum + n, 0),
    "Count or total does not match the original invoice.");
  return { status: "succeeded", receipt: confirmed, count, total };
}

function checkInput(id, invoice) {
  must(typeof id === "string" && safeId.test(id), "Invalid expected ID.");
  must(hasExactly(invoice, "id", "cents") && invoice.id === id, "Invoice does not match the expected ID.");
  must(Array.isArray(invoice.cents), "Invalid cents.");
  const cents = Array.from(invoice.cents); // Later edits to the draft cannot change this check.
  must(cents.length >= 1 && cents.length <= 1_000 &&
    cents.every((n) => Number.isInteger(n) && !Object.is(n, -0) && n >= 0 && n <= 100_000_000), "Invalid cents.");
  return cents;
}

function checkReceipt(receipt, id) {
  must(hasExactly(receipt, "status", "location", "body"), "Invalid receipt.");
  const { status, location, body } = receipt;
  const accepted = status === 202 && hasExactly(body, "statusUrl");
  const confirmed = status === 200 && hasExactly(body, "statusUrl", "status") &&
    (body.status === "pending" || body.status === "succeeded");
  must(accepted || confirmed, "Invalid receipt.");
  const path = `/invoices/${id}`;
  must(location === path && body.statusUrl === path, "Location, statusUrl and expected ID must match.");
}

async function readJson(response) {
  must(!response.redirected, "Redirects are not allowed.");
  must(response.headers.get("cache-control") === "no-store", "Expected Cache-Control: no-store.");
  must(/^application\/json\s*(;|$)/i.test(response.headers.get("content-type") ?? ""), "Expected JSON.");
  // JSON.parse can round a number, so accept only plainly written ones.
  return JSON.parse(await response.text(), (_key, value, { source }) => {
    must(typeof value !== "number" || String(value) === source, "Inexact number.");
    return value;
  });
}

function hasExactly(value, ...keys) {
  return value !== null && typeof value === "object" && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key));
}

function must(ok, message) {
  if (!ok) throw new Error(message);
}
