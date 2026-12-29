import { Elysia } from "elysia";
import { handleInvoiceRequest } from "./invoice-worker/route.mjs";

type SessionOwner = (request: Request) => string | undefined | Promise<string | undefined>;

export function invoiceRoutes(ownerFor: SessionOwner) {
  const handle = async ({ request }: { request: Request }) =>
    handleInvoiceRequest(request, await ownerFor(request));

  // Let the generated handler limit the bytes and reject duplicate JSON keys.
  return new Elysia()
    .post("/invoices", handle, { parse: "none" })
    .post("/invoices/requests/confirm", handle, { parse: "none" })
    .get("/invoices/:id", handle);
}
