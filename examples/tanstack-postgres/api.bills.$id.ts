// src/routes/api.bills.$id.ts
import { createFileRoute } from "@tanstack/react-router";
import { checkBills } from "../lib/bills.server";
import { billsAccess } from "../lib/bills-access.server";

// Keep unsupported methods out of Start's HTML fallback. The helper checks the method first.
const handle = ({ request }: { request: Request }) => checkBills(request, billsAccess);

export const Route = createFileRoute("/api/bills/$id")({
  server: { handlers: { GET: handle, ANY: handle } },
});
