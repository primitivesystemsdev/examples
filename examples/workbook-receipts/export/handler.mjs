import { hash } from "node:crypto";
import { createJobHandler } from "./first-job/route.mjs";

const validId = id => typeof id === "string" && /^[a-z0-9-]{1,24}$/.test(id);
const privateHeaders = { "cache-control": "private, no-store" };

export function createOrdersHandler({ origin, signedInCustomer, approvedSnapshot }) {
  return async function handle(request) {
    // Keep the bytes local to this request until the route rechecks read access.
    let workbook;
    const job = createJobHandler({
      async lookup(request, action) {
        if (action === "save" && request.headers.get("origin") !== origin) return null;
        const customer = await signedInCustomer(request);
        if (!validId(customer)) return null;

        const saved = await approvedSnapshot(customer);
        if (!saved || saved.customer !== customer || !validId(saved.revision)) return null;
        if (request.url !== origin + "/exports/" + saved.revision + "/orders.xlsx") return null;

        // Pin the exact bytes approved for this revision, including the final newline.
        if (!(saved.input instanceof Uint8Array) || saved.input.length > 256 * 1024) {
          throw new Error("Invalid input.");
        }
        const input = Buffer.from(saved.input);
        if (hash("sha256", input) !== saved.sha256) throw new Error("Check the snapshot.");
        return { key: `orders.${customer}.${saved.revision}`, input };
      },
      selectResult(value) {
        // A sanity check for our trusted writer, never a validator for uploads.
        if (typeof value !== "string" || value.length > 240 * 1024) throw new Error("Invalid size.");
        const bytes = Buffer.from(value, "base64");
        if (bytes.toString("base64") !== value || bytes.readUInt32BE(0) !== 0x504b0304) {
          throw new Error("Expected a workbook.");
        }
        workbook = bytes;
        return null;
      },
    });

    const reply = await job(request);
    if (reply.status !== 200) return reply;
    if (request.method === "POST") {
      return Response.json({ status: "succeeded" }, { headers: privateHeaders });
    }
    return new Response(workbook, {
      headers: {
        ...privateHeaders,
        "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "content-disposition": 'attachment; filename="orders.xlsx"',
        "content-length": String(workbook.length),
        "x-content-type-options": "nosniff",
      },
    });
  };
}
