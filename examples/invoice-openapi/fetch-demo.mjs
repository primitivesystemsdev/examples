// From the repository root: node examples/invoice-openapi/fetch-demo.mjs
// Synthetic data and a fresh local queue only. No server or network.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { hash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { checkInvoice } from "./client-receipt.mjs";

const root = mkdtempSync(join(tmpdir(), "invoice-fetch-"));
const app = join(root, "invoice-worker");
const run = (cwd, args, input) => execFileSync(process.execPath, args,
  { cwd, env: {}, input, encoding: "utf8", timeout: 30_000 });
const owner = "demo-owner"; // In an app, authenticate each request on the server.
const id = "november";

try {
  run(root, [fileURLToPath(new URL("../first-worker.mjs", import.meta.url)), "--init", "--example"]);

  // Submit once in a process that exits without handing back a receipt.
  const helper = new URL("./client-receipt.mjs", import.meta.url);
  run(app, ["--input-type=module", "-", owner, id, helper.href], `
    import assert from "node:assert/strict";
    import { readFileSync } from "node:fs";
    import { handleInvoiceRequest } from "./route.mjs";
    const [owner, id, helper] = process.argv.slice(2);
    const { captureReceipt } = await import(helper);
    const cents = JSON.parse(readFileSync("sample.json", "utf8"));
    const reply = await handleInvoiceRequest(new Request("https://app.example/invoices", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, cents }),
    }), owner);
    assert.equal(reply.status, 202);
    assert.equal(reply.headers.get("location"), "/invoices/" + id);
    const incomplete = reply.clone(); // Some clients expose the body without Location.
    incomplete.headers.delete("location");
    await assert.rejects(captureReceipt(incomplete, id), /Location/);
    // Discard the original 202 as well.
  `);
  console.log("Local demo: saved once. A 202 without Location was rejected. No receipt survived.");

  // Recover the exact original input, never the latest editable draft.
  const invoice = { id, cents: JSON.parse(readFileSync(join(app, "sample.json"), "utf8")) };
  const { handleInvoiceRequest } = await import(pathToFileURL(join(app, "route.mjs")));
  const calls = [];
  const fetch = (path, init) => {
    calls.push(init.method + " " + path);
    return handleInvoiceRequest(new Request("https://app.example" + path, init), owner);
  };
  const confirm = "POST /invoices/requests/confirm";
  const reordered = { id, cents: [...invoice.cents].reverse() };
  await assert.rejects(checkInvoice({ id, invoice: reordered, fetch }), /409/);
  assert.deepEqual(calls.splice(0), [confirm]);

  const pending = await checkInvoice({ id, invoice, fetch });
  assert.equal(pending.status, "pending");
  assert.deepEqual(calls.splice(0), [confirm]);
  console.log("After restart: reordered cents conflicted (409). Original invoice confirmed pending.");

  // Separate worker step for this disposable example, bound to the same owner and amounts.
  const key = hash("sha256", JSON.stringify([owner, id]));
  const worker = "first-job/worker.mjs";
  const pickup = run(app, [worker, "work-checked", key], JSON.stringify(invoice.cents));
  assert.equal(JSON.parse(pickup).status, "succeeded");
  // Even with a valid receipt, the total alone would hide a change in order.
  await assert.rejects(checkInvoice({ id, invoice: reordered, receipt: pending.receipt, fetch }), /409/);
  assert.deepEqual(calls.splice(0), [confirm]);
  const done = await checkInvoice({ id, invoice, receipt: pending.receipt, fetch });
  assert.deepEqual(calls, [confirm, "GET /invoices/" + id]);
  assert.equal(done.status, "succeeded");
  assert.deepEqual([done.count, done.total], [3, 250]);
  assert.deepEqual(JSON.parse(run(app, [worker, "summary"])), { pending: 0, completed: 1 });
  console.log("One pickup: 3 amounts, 250 cents. One completed job, none pending.");
} finally {
  rmSync(root, { recursive: true, force: true });
}
