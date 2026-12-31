import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { hash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { getInvoiceWorkerForANodeAPI as createClient, type InvoiceRequest } from "./invoice.ts";

type Client = ReturnType<typeof createClient>;

// Use only when you intend to create a job.
async function saveAndRead(api: Client, invoice: InvoiceRequest) {
  const { id } = invoice;
  const saved = await api.submitInvoice(invoice);
  if (saved.status === 409) throw new Error("409 conflict. Stop and check the saved request.");
  const path = `/invoices/${id}`;
  if (saved.status !== 202 || saved.data?.statusUrl !== path || saved.headers.get("location") !== path) {
    throw new Error(`POST ${saved.status}. Save unconfirmed.`);
  }
  return read(api, id);
}

// Use the original input after a lost reply. A GET by ID alone can't verify it.
async function confirmAndRead(api: Client, invoice: InvoiceRequest) {
  const { id } = invoice;
  const path = `/invoices/${id}`;
  const found = await api.confirmInvoice(invoice);
  if (found.status === 409) throw new Error("409 conflict. Stop and check the saved request.");
  if (found.status !== 200 || found.data?.statusUrl !== path || found.headers.get("location") !== path ||
      (found.data.status !== "pending" && found.data.status !== "succeeded")) {
    throw new Error(`Confirmation ${found.status}. Save unconfirmed.`);
  }
  if (found.data.status === "pending") return { status: found.data.status };
  const job = await read(api, id);
  // Returning pending here would let the caller start a worker for a finished job.
  if (job.status === "pending") {
    throw new Error("Confirmation succeeded but GET is pending. Stop. Do not run pickup or resubmit.");
  }
  return job;
}

async function read(api: Client, id: string) {
  const job = await api.getInvoice(id);
  if (job.status === 202 && job.data.status === "pending") return job.data;
  if (job.status === 200 && job.data.status === "succeeded") return job.data;
  throw new Error(`GET ${job.status}. Result unavailable.`);
}

// Run the exercise in a fresh private queue, including on repeat invocations.
const root = mkdtempSync(join(tmpdir(), "orval-invoice-"));
try {
  const repo = process.argv[2];
  assert(process.argv.length === 3 && repo && (repo === "--local" || !repo.startsWith("-")),
    "Pass --local or the root of the examples checkout used to generate invoice.ts.");
  // Local mode uses only the package installed beside this file.
  const local = repo === "--local";
  const cli = local
    ? join(import.meta.dirname, "node_modules/.bin/primitive-first-worker")
    : resolve(repo, "examples/first-worker.mjs");
  const options = { env: {}, timeout: 30_000, encoding: "utf8" } as const;
  execFileSync(process.execPath, [cli, "--init", "--example"], { ...options, cwd: root });
  const cwd = join(root, "invoice-worker");
  if (local) {
    // Compare Orval's input with this worker's contract before saving any job.
    const emitted = readFileSync(join(cwd, "openapi.json"));
    const input = readFileSync(join(import.meta.dirname, "openapi.json"));
    assert(emitted.equals(input), "openapi.json differs from the installed package. No job was saved.");
  }
  const route = pathToFileURL(join(cwd, "route.mjs"));
  const { handleInvoiceRequest } = await import(route.href);

  // Only this test handler assigns owners directly. Real servers authenticate every call.
  const calls: string[] = [];
  function client(owner: string, fault?: "lost-reply" | "false-success") {
    return createClient(async (url, init) => {
      const request = new Request(`https://invoices.invalid${url}`, init);
      calls.push(`${request.method} ${url}`);
      const response: Response = await handleInvoiceRequest(request, owner);
      if (fault === "lost-reply") {
        assert.equal(response.status, 202);
        throw new TypeError("Lost POST reply");
      }
      if (fault === "false-success" && request.url.endsWith("/requests/confirm")) {
        // Keep the real status and headers. Change only the reported job status.
        const body = await response.json();
        assert.equal(body.status, "pending");
        return Response.json({ ...body, status: "succeeded" }, response);
      }
      return response;
    });
  }

  // Only the operator of this private demo runs a worker. Match route.mjs exactly.
  async function finish(owner: string, invoice: InvoiceRequest, api = client(owner)) {
    const found = await confirmAndRead(api, invoice);
    if (found.status !== "pending") return found;

    const key = hash("sha256", JSON.stringify([owner, invoice.id]));
    const output = execFileSync(process.execPath, ["first-job/worker.mjs", "work-checked", key], {
      ...options, cwd, input: JSON.stringify(invoice.cents),
    });
    const receipt = JSON.parse(output);
    assert.equal(receipt.id, key);
    assert.equal(receipt.status, "succeeded");
    return confirmAndRead(api, invoice);
  }

  const invoice = { id: "november", cents: [50, 75, 125] };
  const check = "POST /invoices/requests/confirm";
  const get = "GET /invoices/november";

  // The oldest request has the same ID and amounts but belongs to Carol.
  assert.deepEqual(await saveAndRead(client("carol"), invoice), { status: "pending" });
  assert.deepEqual(calls, ["POST /invoices", get]);
  calls.length = 0;

  await assert.rejects(saveAndRead(client("alice", "lost-reply"), invoice), /Lost POST reply/);
  await assert.rejects(finish("alice", { ...invoice, cents: [125, 75, 50] }), /409 conflict/);
  await assert.rejects(finish("bob", invoice), /Confirmation 503/);
  assert.deepEqual(calls, ["POST /invoices", check, check]);
  calls.length = 0;

  assert.deepEqual(await finish("alice", invoice), {
    status: "succeeded", result: { count: 3, total: 250 },
  });
  assert.deepEqual(calls, [check, check, get]);
  calls.length = 0;

  // Bob wants a new invoice under his own account.
  const bobInvoice = { ...invoice, cents: [7] };
  assert.deepEqual(await saveAndRead(client("bob"), bobInvoice), { status: "pending" });
  assert.deepEqual(await finish("bob", bobInvoice), { status: "succeeded", result: { count: 1, total: 7 } });
  assert.deepEqual(calls, ["POST /invoices", get, check, check, get]);
  calls.length = 0;

  // Carol's job is really pending, so a mistaken pickup would change the summary below.
  await assert.rejects(finish("carol", invoice, client("carol", "false-success")),
    /Confirmation succeeded but GET is pending/);
  assert.deepEqual(calls, [check, get]);

  assert.deepEqual(await confirmAndRead(client("carol"), invoice), { status: "pending" });
  const summary = execFileSync(process.execPath, ["first-job/worker.mjs", "summary"], { ...options, cwd });
  assert.deepEqual(JSON.parse(summary), { pending: 1, completed: 2 });
  console.log("Lost reply recovered. Conflict stopped before GET. Alice 250 cents, Bob 7 cents. Carol still pending.");
} finally {
  rmSync(root, { recursive: true, force: true });
}
