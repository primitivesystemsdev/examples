// Copy beside invoice-worker/ in a private demo folder, then generate invoice.d.ts.
import { spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import createClient from "openapi-fetch";
import type { paths } from "./invoice.d.ts";

const [, , action, ...extra] = process.argv;
if (extra.length || (action !== undefined && action !== "submit" && action !== "finish")) {
  throw new Error("Use submit once, finish for a confirmed pending invoice, or no argument to check.");
}

// Keep the original input with its account. A real server authenticates all three
// routes. Discard outstanding checks and results when the session changes.
const owner = "local-demo";
const invoice = { id: "november", cents: [50, 75, 125] };
const route = "./invoice-worker/route.mjs";
const { handleInvoiceRequest } = await import(route);
const lostReply = new Error("Simulated loss after the server saved the invoice.");
const api = createClient<paths>({
  baseUrl: "https://invoices.invalid",
  fetch: async (request) => {
    const reply: Response = await handleInvoiceRequest(request, owner);
    // Drop only the submission reply. GET can also return 202.
    if (request.method === "POST" && reply.status === 202) throw lostReply;
    return reply;
  },
});

if (action === "submit") {
  try {
    const sent = await api.POST("/invoices", { body: invoice });
    if (sent.response.status !== 503 || sent.error?.error !== "save_unknown") {
      throw new Error(`POST ${sent.response.status}. Stop before reading.`);
    }
  } catch (error) {
    if (error !== lostReply) throw error;
    console.log(lostReply.message);
  }
}

// A restart begins here. Never infer acceptance from a GET by ID alone.
const check = await api.POST("/invoices/requests/confirm", { body: invoice });
if (check.response.status === 409) throw new Error("409 conflict. Do not read the older result.");
const location = check.response.headers.get("location");
if (
  check.response.status !== 200 ||
  location !== `/invoices/${invoice.id}` ||
  check.data?.statusUrl !== location ||
  (check.data.status !== "pending" && check.data.status !== "succeeded")
) {
  throw new Error("Save unconfirmed. Check the original account, input and queue. Do not resubmit.");
}

const { data, response } = await api.GET("/invoices/{id}", {
  params: { path: { id: location.slice("/invoices/".length) } },
});
if (response.status === 202 && data?.status === "pending" && check.data.status === "pending") {
  if (action === "finish") {
    // Local demo only. Match route.mjs exactly, including the account and compact input bytes.
    const key = hash("sha256", JSON.stringify([owner, invoice.id]));
    const worker = spawnSync(process.execPath, ["first-job/worker.mjs", "work-checked", key], {
      cwd: new URL("./invoice-worker/", import.meta.url),
      input: JSON.stringify(invoice.cents),
      env: {},
      timeout: 30_000,
    });
    if (worker.status !== 0) {
      throw new Error("Pickup unconfirmed. Check with node demo-client.mts before retrying.");
    }
    console.log("Check the result with node demo-client.mts.");
  } else {
    console.log("Pending. If no worker is active, run node demo-client.mts finish.");
  }
} else if (response.status === 200 && data?.status === "succeeded") {
  console.log(`${data.result.count} amounts, ${data.result.total} cents`);
} else {
  throw new Error("The saved result is unavailable. Keep the same invoice ID.");
}
