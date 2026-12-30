import { bindRecent } from "./recent.mjs"
import { checkPreview, preparePreview } from "./preview-client.mjs"

const el = id => document.getElementById(id)
const token = document.querySelector('[name="csrfmiddlewaretoken"]')
const receipt = el("receipt")
const status = el("status")
const csv = el("csv")
const notice = el("notice")
const details = el("details")
let prepared, offer
let busy = false
let started = false
let attempted = false

const resetRecent = bindRecent(preparePreview, (id, digest) => {
  started = true
  csv.value = ""
  receipt.value = id + "\n" + digest
  resetDecision()
  resetFile()
  controls()
})

function resetDecision() {
  offer = null
  el("decision").hidden = true
  el("approved").checked = false
  el("pickup").hidden = true
  details.replaceChildren()
  details.hidden = true
  status.textContent = ""
}

function resetFile() {
  prepared = null
  el("save").hidden = true
  el("saved").checked = false
  el("pair").value = ""
  notice.textContent = ""
}

function controls() {
  const canWrite = !busy && token?.value
  receipt.disabled = busy
  el("check").disabled = busy || !receipt.value.trim().includes("\n")
  el("fresh").disabled = !canWrite || started || Boolean(receipt.value)
  el("prepare").disabled = !csv.files.length || Boolean(prepared)
  el("send").disabled = !prepared || !el("saved").checked
  el("decision").disabled = !canWrite || !offer
  el("confirm").disabled = !offer || !el("approved").checked
}

function display(data) {
  if (data.state === "pending") {
    status.textContent = "Pending. The file is saved. Check again after the worker runs."
    el("pickup").hidden = false
    return
  }
  if (data.state === "rejected") {
    status.textContent = "Rejected. No rows were imported."
    return
  }
  if (!data.summary) {
    status.textContent = "File already saved. Check the receipt to see the result."
    return
  }

  const payments = Object.entries(data.summary)
  let matched = 0, total = 0
  for (const [reference, count] of payments) {
    const item = document.createElement("li")
    item.textContent = reference + " — " + (count ?? "no exact match")
    details.append(item)
    if (count !== null) {
      matched++
      total += count
    }
  }
  details.hidden = false
  const label = data.state === "ready" ? "Ready. Rows imported" : "Previewed. Rows awaiting confirmation"
  status.textContent = `${label} · ${data.rows}. Matched ${matched} of ${payments.length} payments ` +
    `using at least ${total} invoices. Each line shows the minimum for one payment.`
  if (data.confirm && !attempted && token?.value) {
    offer = { pair: receipt.value, confirm: data.confirm }
    el("decision").hidden = false
  } else if (data.confirm) {
    notice.textContent = "Check again without confirming. Verify your account and the original receipt."
  }
}

async function exchange(action, kind) {
  if (busy) return
  const pair = receipt.value
  started = busy = true
  resetRecent(true)
  resetDecision()
  resetFile()
  csv.value = ""
  controls()
  status.textContent = kind
  status.focus()
  try {
    const data = await action()
    if (pair === receipt.value) display(data)
  } catch {
    resetDecision()
    status.textContent = "Receipt unconfirmed. Check your account, request ID and SHA-256. " +
      "A reply may be delayed. Use Check receipt without sending or confirming again."
  } finally {
    busy = false
    resetRecent()
    controls()
  }
}

receipt.oninput = () => { resetRecent(); resetDecision(); resetFile(); controls() }
el("check").onclick = () => {
  const parts = receipt.value.trim().split(/\r?\n/)
  if (parts.length !== 2) {
    resetDecision()
    controls()
    status.textContent = "Paste the request ID on the first line and its SHA-256 on the second."
    return
  }
  return exchange(() => checkPreview(parts[0], parts[1]), "Checking the saved receipt…")
}
el("approved").onchange = controls
el("confirm").onclick = () => {
  if (busy || attempted || !offer || !el("approved").checked || !token?.value) return
  if (offer.pair !== receipt.value) return receipt.oninput()
  attempted = true
  const confirm = offer.confirm
  exchange(() => confirm(token.value), "Confirming the reviewed import…")
}

csv.onchange = () => { resetFile(); controls() }
el("prepare").onclick = async () => {
  if (el("fresh").disabled || el("prepare").disabled) return
  const file = csv.files[0]
  busy = true
  resetRecent(true)
  controls()
  notice.textContent = "Preparing locally…"
  try {
    prepared = await preparePreview(file, crypto.randomUUID())
    el("pair").value = prepared.requestId + "\n" + prepared.digest
    el("save").hidden = false
    notice.textContent = "Nothing sent yet. Keep both lines and the original file."
  } catch {
    notice.textContent = "Nothing sent. Check the file size and use HTTPS or localhost."
  } finally {
    busy = false
    resetRecent()
    controls()
    if (prepared) el("pair").select()
  }
}
el("saved").onchange = controls
el("send").onclick = () => {
  if (el("fresh").disabled || !prepared || !el("saved").checked) return
  const { requestId, digest, submit } = prepared
  receipt.value = requestId + "\n" + digest
  exchange(() => submit(token.value), "Sending for preview only…")
}

resetFile()
resetDecision()
if (location.pathname === "/imports/preview/") {
  resetRecent()
  controls()
  if (!token?.value) notice.textContent = "Sign in and reload before sending or confirming."
} else {
  notice.textContent = "Use the preview page at /imports/preview/."
}
