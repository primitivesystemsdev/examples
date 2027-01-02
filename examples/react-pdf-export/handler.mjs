import { createJobHandler } from "./first-job/route.mjs";
import { unpack } from "./packet.mjs";

// loadApproved(request, action) supplies { key, input } or null. Authenticate,
// check ownership and approval, and enforce CSRF on "save" in that callback.
export async function countSheets(request, loadApproved) {
  // Keep the PDF private to this request until the handler rechecks access.
  let input, pdf;
  const handle = createJobHandler({
    async lookup(request, action) {
      const saved = await loadApproved(request, action);
      if (!saved) return null;
      if (!(saved.input instanceof Uint8Array) || saved.input.byteLength > 256 * 1024) {
        throw new TypeError("Expected a saved batch of at most 256 KiB.");
      }
      input = Buffer.from(saved.input);
      return { key: saved.key, input };
    },
    selectResult(result) {
      pdf = unpack(JSON.parse(input.toString("utf8")), result);
      return null; // Keep binary data out of the status reply.
    },
  });
  const reply = await handle(request);
  if (reply.status !== 200 || request.method !== "GET") return reply;
  return new Response(pdf, { headers: {
    "cache-control": "private, no-store",
    "content-type": "application/pdf",
    "content-length": String(pdf.length),
    "content-disposition": 'attachment; filename="counts.pdf"',
    "x-content-type-options": "nosniff",
  } });
}
