// Browser helper. Call once per click to read a PDF that was already requested.
// It sends one GET and always resolves to { state, message }.
// The "ready" state also has { blob, filename }.
//
//   const signal = AbortSignal.any([cancel.signal, AbortSignal.timeout(30_000)]);
//   const result = await getStatement({ account, revision, signal });

const MAX_BYTES = 256 * 1024;
const ACCOUNT = /^AC-[0-9]{5}$/;
const REVISION = /^[A-Za-z0-9_-]{1,64}$/;
const BASE_PATH = /^(?:\/[A-Za-z0-9_-]+)*$/;

const messages = {
  ready: "Your PDF is ready to save.",
  pending: "Your PDF is not ready yet. Check this statement again later.",
  signin: "Reload this page and sign in if asked. Then check this statement again.",
  unavailable: "This statement is not available to this account. Check the account and revision.",
  review: "This statement needs review. Do not start another run. Contact support with the account and revision.",
  expired: "This PDF has expired. Contact support with the account and revision.",
  unverified: "The server could not verify this PDF. Check this same statement again later.",
  unknown: "We could not confirm the status of this PDF. Check this same statement again.",
  rejected: "The file did not pass our checks and was not saved. Contact support with the account and revision.",
  invalid: "This statement link is not valid. Open the statement from your account page.",
  cancelled: "Download cancelled. You can check this same statement again.",
};

const states = {
  202: "pending", 401: "signin", 404: "unavailable", 409: "review", 410: "expired", 503: "unverified",
};

const matches = (value, pattern) => typeof value === "string" && pattern.test(value);
const result = state => ({ state, message: messages[state] });
const discard = source => { source?.cancel().catch(() => {}); };

export async function getStatement({ account, revision, basePath = "", signal, fetchImpl = fetch } = {}) {
  if (!matches(account, ACCOUNT) || !matches(revision, REVISION) || !matches(basePath, BASE_PATH)) {
    return result("invalid");
  }
  let reply = result("unknown");
  if (!signal?.aborted) {
    try {
      reply = await download(`${basePath}/api/statements/${account}/${revision}/pdf`, signal, fetchImpl);
    } catch {
      // A lost or interrupted reply says nothing about whether the PDF exists.
    }
  }
  if (signal?.aborted) return result(signal.reason?.name === "TimeoutError" ? "unknown" : "cancelled");
  return reply.blob ? { ...reply, filename: `statement-${account}-${revision}.pdf` } : reply;
}

function classify({ type, redirected, status, headers, body }) {
  if (type === "opaqueredirect" || redirected || (status >= 300 && status < 400)) return "signin";
  if (status !== 200) return states[status] ?? "unknown";
  const mime = headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (mime === "text/html") return "signin"; // Usually a login page.
  return mime === "application/pdf" && body ? "ready" : "rejected";
}

async function download(url, signal, fetchImpl) {
  const response = await fetchImpl(url, {
    method: "GET",
    mode: "same-origin", // Also blocks a cross-origin <base href>.
    credentials: "same-origin",
    cache: "no-store",
    redirect: "manual", // Never followed. Lets us suggest signing in.
    signal,
  });
  const state = signal?.aborted ? "cancelled" : classify(response);
  if (state !== "ready") {
    discard(response.body);
    return result(state);
  }

  // Content-Length counts encoded bytes, so use it only without compression.
  const { headers } = response;
  const length = headers.has("Content-Encoding") ? null : headers.get("Content-Length");
  if (Number(length) > MAX_BYTES) {
    discard(response.body);
    return result("rejected");
  }

  const reader = response.body.getReader();
  const stop = () => discard(reader);
  signal?.addEventListener("abort", stop, { once: true });
  try {
    const chunks = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) {
        stop();
        return result("rejected");
      }
      chunks.push(value);
    }
    if (length !== null && Number(length) !== size) return result("unknown");
    const blob = new Blob(chunks, { type: "application/pdf" });
    if (await blob.slice(0, 5).text() !== "%PDF-") return result("rejected");
    // Our renderer ends every PDF with %%EOF. A connection can close
    // after the header even when there is no Content-Length to compare.
    if (!(await blob.slice(-32).text()).trimEnd().endsWith("%%EOF")) return result("unknown");
    return { ...result("ready"), blob };
  } finally {
    signal?.removeEventListener("abort", stop);
  }
}
