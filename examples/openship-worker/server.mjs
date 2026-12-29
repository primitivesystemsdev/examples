import { readFileSync } from "node:fs"
import { createServer } from "node:http"
import { readJobStatusChecked, readJobResult } from "./first-job/client.mjs"

const input = readFileSync(new URL("./sample.json", import.meta.url))
const unavailable = { code: 503, body: { status: "unknown" } }

async function report() {
  const saved = await readJobStatusChecked("burst-1", input)
  if (!saved.ok) {
    return saved.outcome === "conflict" ? { code: 409, body: { status: "conflict" } } : unavailable
  }
  if (saved.receipt.status === "pending") return { code: 202, body: { status: "pending" } }
  const result = await readJobResult(saved.receipt)
  return result.ok ? { code: 200, body: { status: "succeeded", result: result.value } } : unavailable
}

// This example has one fixed, public sample. Never accept job IDs or input from the caller.
let reading
export async function route(method, url) {
  if (method === "GET" && url === "/") return { code: 200, body: { status: "web" } }
  if (method !== "GET" || url !== "/report") return { code: 404, body: { status: "missing" } }
  reading ??= report().catch(() => unavailable).finally(() => { reading = undefined })
  return reading
}

if (import.meta.main) {
  const server = createServer(async (req, res) => {
    const { code, body } = await route(req.method, req.url)
    res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" })
    res.end(JSON.stringify(body))
  }).listen(Number(process.env.PORT || 3000), "0.0.0.0")

  // Node runs as PID 1 in this image. Let in-flight reads finish on redeploy.
  function stop() {
    server.close()
    setTimeout(() => server.closeAllConnections(), 4500).unref()
  }
  process.once("SIGTERM", stop)
  process.once("SIGINT", stop)
}
