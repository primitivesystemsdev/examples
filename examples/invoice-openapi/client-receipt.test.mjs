// From the repository root, run node --test examples/invoice-openapi/client-receipt.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { captureReceipt, checkInvoice } from "./client-receipt.mjs";

const id = "november";
const invoice = { id, cents: [50, 75, 125] };
const path = `/invoices/${id}`;
const confirmPath = "/invoices/requests/confirm";

const reply = (status, body, headers) =>
  Response.json(body, { status, headers: { "cache-control": "no-store", ...headers } });
const accepted = () => reply(202, { statusUrl: path }, { location: path });
const confirmed = (status) => reply(200, { statusUrl: path, status }, { location: path });
const finished = (total) => reply(200, { status: "succeeded", result: { count: 3, total } });

// Serves each synthetic reply once. Any extra request fails the test.
function fakeFetch(...replies) {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push({ url, ...init });
    assert.ok(replies.length, `Unexpected request to ${url}`);
    return replies.shift();
  };
  return { fetch, calls, routes: () => calls.map(({ method, url }) => `${method} ${url}`) };
}

test("validate a saved 202, confirm the exact input and read the total once", async () => {
  const receipt = JSON.parse(JSON.stringify(await captureReceipt(accepted(), id)));
  assert.deepEqual(receipt, { status: 202, location: path, body: { statusUrl: path } });
  const { fetch, calls, routes } = fakeFetch(confirmed("succeeded"), finished(250));
  assert.deepEqual(await checkInvoice({ id, invoice, receipt, fetch }),
    { status: "succeeded", receipt: await captureReceipt(confirmed("succeeded"), id), count: 3, total: 250 });
  assert.deepEqual(routes(), [`POST ${confirmPath}`, `GET ${path}`]);
  for (const call of calls) {
    assert.equal(call.cache, "no-store");
    assert.equal(call.redirect, "error");
    assert.equal(call.mode, "same-origin");
  }
});

test("recover a lost 202 with one exact confirm, then one GET", async () => {
  const { fetch, calls, routes } = fakeFetch(confirmed("succeeded"), finished(250));
  const checked = await checkInvoice({ id, invoice, fetch });
  assert.equal(checked.total, 250);
  assert.equal(checked.receipt.location, path);
  assert.deepEqual(routes(), [`POST ${confirmPath}`, `GET ${path}`]);
  assert.equal(calls[0].body, JSON.stringify(invoice));
});

test("return a pending confirmation without polling", async () => {
  const { fetch, routes } = fakeFetch(confirmed("pending"));
  const checked = await checkInvoice({ id, invoice, fetch });
  assert.equal(checked.status, "pending");
  assert.equal(checked.receipt.location, path);
  assert.deepEqual(routes(), [`POST ${confirmPath}`]);
});

test("stop before the network when Location is missing or different", async () => {
  for (const location of [null, "/invoices/december", `https://other.example${path}`]) {
    const { fetch, calls } = fakeFetch();
    const receipt = { status: 202, location, body: { statusUrl: path } };
    await assert.rejects(checkInvoice({ id, invoice, receipt, fetch }), /must match/);
    assert.equal(calls.length, 0);
  }
});

test("reject a different total without reading again", async () => {
  const receipt = await captureReceipt(accepted(), id);
  const { fetch, routes } = fakeFetch(confirmed("succeeded"), finished(251));
  await assert.rejects(checkInvoice({ id, invoice, receipt, fetch }), /does not match the original/);
  assert.deepEqual(routes(), [`POST ${confirmPath}`, `GET ${path}`]);
});

test("a saved 202 cannot prove a reordered invoice, even with the same sum", async () => {
  const receipt = await captureReceipt(accepted(), id);
  const reordered = { id, cents: [...invoice.cents].reverse() };
  const { fetch, calls, routes } = fakeFetch(reply(409, { error: "id_conflict" }));
  await assert.rejects(checkInvoice({ id, invoice: reordered, receipt, fetch }), /409/);
  assert.equal(calls[0].body, JSON.stringify(reordered));
  assert.deepEqual(routes(), [`POST ${confirmPath}`]);
});

test("stop if a successful invoice goes back to pending", async () => {
  const receipt = await captureReceipt(confirmed("succeeded"), id);
  for (const replies of [[confirmed("pending")], [confirmed("succeeded"), reply(202, { status: "pending" })]]) {
    const { fetch, calls } = fakeFetch(...replies);
    await assert.rejects(checkInvoice({ id, invoice, receipt, fetch }), /Stale/);
    assert.equal(calls.length, replies.length);
  }
});

test("a missing confirmation header stops pickup", async () => {
  const { fetch, routes } = fakeFetch(reply(200, { statusUrl: path, status: "succeeded" }));
  await assert.rejects(checkInvoice({ id, invoice, fetch }), /Location/);
  assert.deepEqual(routes(), [`POST ${confirmPath}`]);
});
