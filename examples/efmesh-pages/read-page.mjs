import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);

// A local adapter for the example's GET callback. No HTTP server or network request.
export async function readPage(request) {
  const url = new URL(request.url);
  const page = url.searchParams.get("page");
  const snapshot = url.searchParams.get("snapshot");
  if (request.method !== "GET" || url.origin !== "https://example.invalid" ||
      url.pathname !== "/orders" || snapshot !== "orders-2026-01-01" ||
      (page !== "1" && page !== "2")) {
    return new Response(null, { status: 404 });
  }
  // Keep Bun in charge of the loader and run the generated SQLite reader under Node.
  const { stdout } = await run("node", [
    "first-job/worker.mjs", "result-checked", "orders-" + page,
    "--input-file", "page-" + page + ".json",
  ], { cwd: import.meta.dirname, timeout: 10000, maxBuffer: 262145 });
  const result = JSON.parse(stdout);
  if (result.snapshot !== snapshot || result.page !== Number(page) ||
      result.next !== (page === "1" ? 2 : null)) {
    throw new Error("Wrong export or cursor. Check the original page input.");
  }
  return Response.json(result);
}
