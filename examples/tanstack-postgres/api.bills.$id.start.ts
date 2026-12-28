// src/routes/api.bills.$id.start.ts
import { createFileRoute } from "@tanstack/react-router";
import { startBills } from "../lib/bills.server";
import { billsAccess } from "../lib/bills-access.server";

// Keep unsupported methods out of Start's HTML fallback. The helper checks the method first.
const handle = ({ request }: { request: Request }) => startBills(request, billsAccess);

export const Route = createFileRoute("/api/bills/$id/start")({
  server: { handlers: { POST: handle, ANY: handle } },
});
