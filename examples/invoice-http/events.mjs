// Mount this beside server.mjs and invoice-worker/. See EVENTS.md for the page.
// A pending EventSource reconnects, so check the session again on every request.
import { handleInvoice } from "./server.mjs";
import { handleInvoiceRequest } from "./invoice-worker/route.mjs";

const eventsPath = /^(\/invoices\/[a-z0-9][a-z0-9-]{0,63})\/events$/;
const retryMs = 5_000;

function send(res, status, headers, body) {
  if (res.destroyed) return;
  res.writeHead(status, { ...headers, "cache-control": "no-store" }).end(body);
}

/** Pass a verified account ID from server-side auth, freshly checked for each request. */
export async function handleInvoiceWithEvents(req, res, owner) {
  const path = eventsPath.exec(req.url)?.[1];
  // Leave the existing API alone. In particular, "events" is a valid invoice ID.
  if (!path) return handleInvoice(req, res, owner);
  req.resume(); // Discard any body. Never start work on this route.
  if (res.destroyed) return;
  if (req.method !== "GET") return send(res, 405, { allow: "GET" });

  let data;
  let refusal = 503;
  try {
    const reply = await handleInvoiceRequest(new Request(`http://localhost${path}`), owner);
    const { status } = await reply.json();
    if (reply.status === 202 && status === "pending") data = "pending";
    else if (reply.status === 200 && status === "succeeded") data = "ready";
    else if (reply.status === 401) refusal = 401;
  } catch {
    // Treat a failed or unreadable reply as unknown.
  }
  // These 401 and 503 replies end the subscription. The page can still check the original GET.
  if (!data) return send(res, refusal);
  send(res, 200, { "content-type": "text/event-stream" }, `retry: ${retryMs}\ndata: ${data}\n\n`);
}
