// Only a GET of the reviewed result can offer an import. Never call the direct import URL.
const hex = value => typeof value === "string" && /^[0-9a-f]{64}$/.test(value)

function pathFor(id) {
  if (typeof id !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(id)) {
    throw new Error("Check the saved request ID.")
  }
  return "/imports/" + id
}

async function request(url, digest, init = { method: "GET" }) {
  const response = await fetch(url, {
    ...init, credentials: "same-origin", mode: "same-origin", redirect: "error", cache: "no-store",
  })
  if (response.status !== 200 && response.status !== 202) throw new Error("Receipt unavailable.")
  const data = await response.json()
  if (data?.digest !== digest) throw new Error("Check the saved SHA-256.")
  return { status: response.status, data }
}

function once(send) {
  let used = false
  return async token => {
    if (used) throw new Error("Check the receipt instead of sending again.")
    if (typeof token !== "string" || !/^(?:[A-Za-z0-9]{32}|[A-Za-z0-9]{64})$/.test(token)) {
      throw new Error("Reload the signed-in page.")
    }
    used = true
    return send(token)
  }
}

export async function preparePreview(file, requestId) {
  const url = pathFor(requestId) + "/preview"
  if (!(file instanceof Blob) || !file.size || file.size > 65536) throw new Error("Check file size.")
  const body = await file.arrayBuffer()
  if (body.byteLength !== file.size) throw new Error("Recheck the file.")
  const hash = await crypto.subtle.digest("SHA-256", body)
  const digest = Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, "0")).join("")
  const submit = once(async token => {
    const { data, status } = await request(url, digest, {
      method: "POST", body, headers: { "Content-Type": "text/csv", "X-CSRFToken": token },
    })
    const allowed = status === 202 ? ["pending"] : ["previewed", "rejected", "ready"]
    if (!allowed.includes(data.state)) throw new Error("Check the saved preview.")
    return Object.freeze({ state: data.state, digest })
  })
  return Object.freeze({ requestId, digest, submit })
}

function receipt({ status, data }) {
  const { state, digest, rows, summary, review } = data
  const bad = () => { throw new Error("Check the original preview again.") }
  if (status !== 200) bad()
  if (state === "pending" || state === "rejected") {
    if (rows !== 0 || summary !== null || review !== null) bad()
  } else {
    if (!["previewed", "ready"].includes(state) || !hex(review)
        || !Number.isInteger(rows) || rows < 1 || rows > 500
        || !summary || typeof summary !== "object" || Array.isArray(summary)) bad()
    const entries = Object.entries(summary)
    if (!entries.length || entries.length > Math.min(rows, 50)) bad()
    let minimum = 0
    for (const [ref, count] of entries) {
      if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$/.test(ref)
          || (count !== null && (!Number.isInteger(count) || count < 1 || count > 100))) bad()
      minimum += count ?? 1
    }
    if (minimum > rows) bad()
    Object.freeze(summary)
  }
  return { state, digest, rows, summary, review }
}

export async function checkPreview(requestId, digest) {
  const path = pathFor(requestId)
  if (!hex(digest)) throw new Error("Check the saved SHA-256.")
  const saved = receipt(await request(path + "/preview", digest))
  if (saved.state === "previewed") {
    saved.confirm = once(async token => {
      const result = receipt(await request(path + "/confirm", digest, {
        method: "POST", body: saved.review,
        headers: { "Content-Type": "text/plain", "X-CSRFToken": token },
      }))
      if (result.state !== "ready" || result.review !== saved.review || result.rows !== saved.rows
          || Object.keys(result.summary).length !== Object.keys(saved.summary).length
          || Object.entries(saved.summary).some(([ref, n]) => result.summary[ref] !== n)) {
        throw new Error("Check the original receipt.")
      }
      return Object.freeze(result)
    })
  }
  return Object.freeze(saved)
}
