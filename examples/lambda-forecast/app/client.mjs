// Optional app client for the report routes in ../handler.mjs. No dependencies.
//
// transport(path, options) is the app's authenticated fetch wrapper. Bind it to one
// API and one signed-in owner, and reject if that owner changes. Pass every option
// through, including signal. Return the fetch Response and never retry.
//
// Both functions return { state } or { state: "ready", result: { years, stockouts } }.
// No returned state proves that another start is safe.
const requestMs = 30_000; // Per request, including its body. HTTP APIs stop at 30 seconds.
const maxBytes = 1024;
const keys = value => Object.keys(value ?? {}).sort().join();

const shared = {
  400: ["invalid"], 404: ["missing"], 405: ["unsupported"], 503: ["unavailable", "unknown"],
};
const replies = {
  POST: { ...shared, 202: ["accepted"], 409: ["blocked", "changed", "check_status", "stopped"] },
  GET: { ...shared, 200: ["pending", "ready"], 409: ["changed", "stopped", "unknown", "unverified"] },
};

function canSend(id, transport) {
  if (typeof transport !== "function") throw new TypeError("transport must be a function");
  return typeof id === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(id);
}

async function readJson(response) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0, text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return JSON.parse(text + decoder.decode());
    size += value.byteLength;
    if (size > maxBytes) throw Error("Response too large");
    text += decoder.decode(value, { stream: true });
  }
}

// Throws on any reply outside the handler's contract.
async function exchange(method, id, transport, signal) {
  // A followed 307 or 308 could send the POST again.
  const response = await transport("/reports/" + id, { method, redirect: "error", cache: "no-store", signal });
  const { status, headers } = response;
  if (response.redirected) throw Error("Unexpected redirect");
  // API Gateway can reject auth with its own headers and body before the handler runs.
  if (status === 401 || status === 403) return { state: "forbidden" };
  if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(headers.get("content-type")) ||
      !/(?:^|,)\s*no-store\s*(?:,|$)/i.test(headers.get("cache-control"))) throw Error("Unexpected headers");

  const body = await readJson(response);
  const state = body?.state;
  if (!replies[method][status]?.includes(state) ||
      keys(body) !== (state === "ready" ? "result,state" : "state")) throw Error("Unexpected body");
  if (state !== "ready") return { state };

  const { years, stockouts } = body.result ?? {};
  if (keys(body.result) !== "stockouts,years" || ![years, stockouts].every(Number.isSafeInteger) ||
      years < 1 || years > 100_000_000 || stockouts < 0 || stockouts > years) throw Error("Unexpected result");
  return { state, result: { years, stockouts } };
}

// Returns null when the reply is lost, late or does not match the handler's contract.
async function send(method, id, transport) {
  const controller = new AbortController();
  let timer;
  try {
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(Error("Timed out")), requestMs);
    });
    return await Promise.race([exchange(method, id, transport, controller.signal), timeout]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    controller.abort(); // Stop a late request, reply or unread body.
  }
}

// Call once, from an explicit start of a newly approved report. Sends one POST,
// then at most one GET if the outcome still needs checking. A refused start is
// not permission to call this again.
export async function startApprovedReport(id, transport) {
  if (!canSend(id, transport)) return { state: "invalid" };
  const started = await send("POST", id, transport);
  if (started && !["accepted", "check_status"].includes(started.state)) return started;
  return (await send("GET", id, transport)) ?? started ?? { state: "unknown" };
}

// Use after any earlier attempt, including one with an uncertain outcome.
// Sends one GET and never starts work.
export async function recoverAttemptedReport(id, transport) {
  if (!canSend(id, transport)) return { state: "invalid" };
  return (await send("GET", id, transport)) ?? { state: "unknown" };
}
