// Browser client for views.py. One POST per prepared file, one GET per check.

const MAX_BYTES = 65_536
const REQUEST_ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/
const REFERENCE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$/
const DIGEST = /^[0-9a-f]{64}$/
const CSRF_TOKEN = /^(?:[A-Za-z0-9]{32}|[A-Za-z0-9]{64})$/

// Each status lists the states views.py can return with it.
const POST = {
  states: { 200: ["ready", "rejected"], 202: ["pending"] },
  refusals: {
    400: "The server received an empty or incomplete file. Prepare it again.",
    403: "Django refused the CSRF check. Reload the signed-in page and prepare the file again.",
    404: "This account cannot upload here. Sign in with an active account and prepare the file again.",
    409: "This request ID already belongs to a different file. Check the original upload.",
    413: "The server refused the file because it is too large.",
    415: "The server did not accept the request as text/csv.",
  },
  advice: "The upload may have been saved. Keep the file, ID and digest. Check the original receipt without uploading again.",
}
const GET = {
  states: { 200: ["pending", "ready", "rejected"] },
  refusals: {
    404: "No receipt is visible for this account and request ID. An earlier upload may still be in flight. Keep the file, ID and digest and check again without uploading.",
  },
  advice: "The upload state is unknown. Keep the file, ID and digest, then check again.",
}

const matches = (pattern, value) => typeof value === "string" && pattern.test(value)

function requireRequestId(requestId) {
  if (!matches(REQUEST_ID, requestId)) {
    throw new Error("Use a request ID of 1 to 64 ASCII letters, digits, underscores or hyphens that starts with a letter or digit.")
  }
}

function mismatch() {
  return Object.assign(new Error(POST.refusals[409]), { code: "FILE_MISMATCH" })
}

async function exchange(requestId, digest, init, { states, refusals, advice }) {
  const stop = (reason, cause) => new Error(`${reason} ${advice}`, { cause })
  let response
  try {
    response = await fetch(`/imports/${requestId}`, {
      ...init, mode: "same-origin", credentials: "same-origin", redirect: "error", cache: "no-store",
    })
  } catch (cause) {
    throw stop("No usable reply arrived.", cause)
  }
  const { status } = response
  if (status === 409 && refusals[409]) throw mismatch()
  if (refusals[status]) throw new Error(refusals[status])
  if (!states[status]) throw stop(`The server returned unexpected status ${status}.`)
  let data
  try {
    data = await response.json()
  } catch (cause) {
    throw stop("The reply was not readable JSON.", cause)
  }
  if (!matches(DIGEST, data?.digest)) throw stop("The reply had no valid digest.")
  if (data.digest !== digest) {
    throw mismatch()
  }
  if (!states[status].includes(data.state)) throw stop("The reply had an unexpected state.")
  return data
}

function validResult({ state, rows, summary }) {
  if (state !== "ready") return rows === 0 && summary === null
  if (!Number.isSafeInteger(rows) || rows < 1 || rows > 500) return false
  if (summary === null || typeof summary !== "object" || Array.isArray(summary)) return false
  const entries = Object.entries(summary)
  return entries.length > 0 && entries.length <= Math.min(50, rows) && entries.every(([reference, count]) =>
    REFERENCE.test(reference)
      && (count === null || (Number.isInteger(count) && count >= 1 && count <= Math.min(100, rows))))
}

export async function prepareUpload(file, requestId) {
  requireRequestId(requestId)
  if (!(file instanceof Blob)) throw new Error("Choose a CSV file.")
  const { size } = file
  if (size < 1 || size > MAX_BYTES) throw new Error("Choose a CSV of 1 to 65,536 bytes.")
  const subtle = globalThis.crypto?.subtle
  if (!subtle) throw new Error("Open this page over HTTPS or localhost to prepare an upload.")

  let body
  try {
    body = await file.arrayBuffer()
  } catch (cause) {
    throw new Error("The file could not be read. Choose it again.", { cause })
  }
  if (body.byteLength !== size) throw new Error("The file changed while it was read. Choose it again.")
  const hash = new Uint8Array(await subtle.digest("SHA-256", body))
  const digest = Array.from(hash, byte => byte.toString(16).padStart(2, "0")).join("")

  let submitted = false
  async function submit(csrfToken) {
    if (submitted) throw new Error("This upload was already submitted. Check its receipt instead of sending it again.")
    if (!matches(CSRF_TOKEN, csrfToken)) {
      throw new Error("The CSRF token is missing or invalid. Nothing was sent. Reload the signed-in page.")
    }
    submitted = true // Set before any await and never reset, even if the reply is lost.
    const headers = { "Content-Type": "text/csv", "X-CSRFToken": csrfToken }
    const { state } = await exchange(requestId, digest, { method: "POST", headers, body }, POST)
    return Object.freeze({ state, digest })
  }
  return Object.freeze({ requestId, digest, bytes: size, submit })
}

export async function checkUpload(requestId, digest) {
  requireRequestId(requestId)
  if (!matches(DIGEST, digest)) throw new Error("Use the original SHA-256 digest as 64 lowercase hex characters.")
  const data = await exchange(requestId, digest, { method: "GET" }, GET)
  if (!validResult(data)) throw new Error(`The receipt had unexpected results. ${GET.advice}`)
  const { state, rows, summary } = data
  return Object.freeze({ state, digest, rows, summary: summary && Object.freeze({ ...summary }) })
}
