// Copy beside invoice-worker/ in a private demo folder, then generate invoice.d.ts.
import { spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import { lstatSync, readFileSync, writeFileSync } from "node:fs";
import createClient from "openapi-fetch";
import type { paths } from "./invoice.d.ts";

const useDraft = process.argv[2] === "--draft";
const command = useDraft ? "node demo-client.mts --draft" : "node demo-client.mts";
const [action, ...extra] = process.argv.slice(useDraft ? 3 : 2);
if (extra.length || (action !== undefined && action !== "submit" && action !== "finish" &&
    !(useDraft && action === "compare"))) {
  throw new Error("Use submit once, finish for a confirmed pending invoice, or no argument to check. Use compare only as --draft compare.");
}

// Keep the original input with its account. A real server authenticates all three
// routes. Discard outstanding checks and results when the session changes.
const owner = "local-demo";
const invoice = useDraft ? approvedOrder() : { id: "november", cents: [50, 75, 125] };

// One local order. Record approval before sending. Only the server can confirm acceptance.
function approvedOrder() {
  const id = "order-1";
  const saved = new URL("./order-1.json", import.meta.url);
  const submit = action === "submit";
  const { text, cents } = readAmounts(submit ? "draft.json" : "order-1.json");
  const record = JSON.stringify({ owner, id, cents });
  if (submit) {
    try {
      writeFileSync(saved, record, { flag: "wx", mode: 0o600, flush: true });
    } catch {
      throw new Error("Could not create order-1.json. Keep any existing file and check before retrying.");
    }
  } else {
    if (text !== record) throw new Error("Check the original account and order-1.json. Do not resubmit.");
    console.log(`Checking order-1 from the original approval.${action === "compare" ? "" : " Current draft ignored."}`);
  }
  return { id, cents };
}

function readAmounts(name: "draft.json" | "order-1.json"): { text: string; cents: number[] } {
  const draft = name === "draft.json";
  const input = new URL(`./${name}`, import.meta.url);
  const file = lstatSync(input, { throwIfNoEntry: false });
  if (!file?.isFile() || file.size > 16_384) throw new Error("Check the original input files. Do not resubmit.");
  const text = readFileSync(input, "utf8");
  let cents: unknown;
  try {
    const data = JSON.parse(text);
    cents = draft ? data : data?.cents;
  } catch {
    throw new Error("Expected a complete JSON file. Keep the original order.");
  }
  if (!Array.isArray(cents) || !cents.length || cents.length > 1000 ||
      !cents.every(n => Number.isSafeInteger(n) && n >= 0 && n <= 100_000_000)) {
    throw new Error("Expected 1–1000 amounts in whole cents.");
  }
  if (draft && text.replace(/[ \t\r\n]/g, "") !== JSON.stringify(cents)) throw new Error("Use plain integers.");
  return { text, cents };
}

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

// The original is confirmed. Compare the draft locally and stop before any result read.
if (action === "compare") {
  let draft: number[];
  try {
    draft = readAmounts("draft.json").cents;
  } catch {
    throw new Error(`Original confirmed. Could not compare a missing or invalid draft.json. Do not resubmit. Check the original with ${command}.`);
  }
  if (JSON.stringify(draft) !== JSON.stringify(invoice.cents)) {
    throw new Error(`Mismatch. Original confirmed, but the draft amounts or their order differ. Do not resubmit. Check the original with ${command}.`);
  }
  console.log("Match. The draft has the same amounts in the same order as the confirmed original. Do not resubmit.");
} else {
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
        throw new Error(`Pickup unconfirmed. Check with ${command} before retrying.`);
      }
      console.log(`Check the result with ${command}.`);
    } else {
      console.log(`Pending. If no worker is active, run ${command} finish.`);
    }
  } else if (response.status === 200 && data?.status === "succeeded") {
    console.log(`${data.result.count} amounts, ${data.result.total} cents`);
  } else {
    throw new Error("The saved result is unavailable. Keep the same invoice ID.");
  }
}
