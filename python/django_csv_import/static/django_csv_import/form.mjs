import { bindRecent } from "./recent.mjs";
import { prepareUpload, checkUpload } from "./upload-client.mjs";

const byId = id => document.getElementById(id);
const lookup = byId("lookup");
const request = byId("request-id");
const digest = byId("digest");
const result = byId("result");
const summary = byId("summary");
const fresh = byId("new-upload");
const csv = byId("csv");
const prepare = byId("prepare");
const pair = byId("pair");
const saved = byId("saved");
const submit = byId("submit");
const notice = byId("notice");
const token = document.querySelector('[name="csrfmiddlewaretoken"]');
let prepared = null;
let checkOnly = false;

const resetRecent = bindRecent(prepareUpload, (id, hash) => {
  checkOnly = true;
  discardPreparation();
  csv.value = "";
  prepare.disabled = true;
  notice.textContent = "";
  request.value = id;
  digest.value = hash;
  editLookup();
});

function lockLookup(busy) {
  lookup.disabled = busy;
  resetRecent(busy);
}

function clearReceipt() {
  result.textContent = "";
  summary.replaceChildren();
  summary.hidden = true;
  byId("pickup").hidden = true;
}

function discardPreparation() {
  prepared = null;
  pair.value = "";
  saved.checked = false;
  submit.disabled = true;
  byId("review").hidden = true;
}

function show(receipt) {
  if (receipt.state === "pending") {
    result.textContent = "Pending. Your file is saved. A worker may already be processing it.";
    byId("pickup").hidden = false;
  } else if (receipt.state === "rejected") {
    result.textContent = "Rejected. No rows were imported. Review the original CSV.";
  } else if (receipt.state === "ready") {
    if (!Number.isInteger(receipt.rows) || !receipt.summary) {
      result.textContent = "Ready. Check the receipt for row counts and matches.";
      return;
    }
    const unit = receipt.rows === 1 ? "row" : "rows";
    result.textContent = `Ready. Imported ${receipt.rows} ${unit}. Minimum invoices per payment`;
    for (const [reference, count] of Object.entries(receipt.summary)) {
      const item = document.createElement("li");
      item.textContent = reference + " — " + (count === null ? "no exact match" : count);
      summary.append(item);
    }
    summary.hidden = false;
  } else {
    result.textContent = "Unknown state. Check the original receipt again. Don’t upload again.";
  }
}

// An attempted upload or a valid lookup leaves this page in read-only mode.
async function requestReceipt(upload = null) {
  const id = request.value.trim();
  const hash = digest.value.trim();
  clearReceipt();
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(id) || !/^[a-f0-9]{64}$/.test(hash)) {
    result.textContent = "Enter the original request ID and the 64 lowercase hexadecimal digits of its SHA-256.";
    return;
  }

  checkOnly = true;
  fresh.disabled = true;
  lockLookup(true);
  discardPreparation();
  csv.value = "";
  notice.textContent = "This page is now for checking only. Keep the original file and saved pair.";
  result.textContent = upload ? "Sending once…" : "Checking the saved request…";
  result.focus();
  try {
    const receipt = upload ? await upload.submit(token.value) : await checkUpload(id, hash);
    if (receipt.digest !== hash) throw new Error();
    show(receipt);
  } catch (error) {
    clearReceipt();
    if (error?.code === "FILE_MISMATCH") {
      result.textContent = "This request belongs to a different file. Check the saved ID and SHA-256. Don’t upload again.";
      return;
    }
    result.textContent = (upload ? "Upload unconfirmed. " : "Receipt unavailable. ") +
      "Check your sign-in, access, request ID and SHA-256. An upload may still be in progress. Check again without uploading.";
  } finally {
    lockLookup(false);
  }
}

function editLookup() {
  clearReceipt();
  byId("check").disabled = !request.value.trim() || !digest.value.trim();
  fresh.disabled = checkOnly || Boolean(request.value || digest.value || !token?.value);
  if (fresh.disabled) {
    saved.checked = false;
    submit.disabled = true;
  }
}

lookup.addEventListener("input", () => {
  resetRecent();
  editLookup();
});
request.addEventListener("paste", event => {
  const lines = event.clipboardData?.getData("text/plain").trim().split(/\r?\n/);
  if (lines?.length !== 2) return;
  event.preventDefault();
  resetRecent();
  [request.value, digest.value] = lines;
  editLookup();
});
byId("check").addEventListener("click", () => {
  if (!lookup.disabled) return requestReceipt();
});

csv.addEventListener("change", () => {
  discardPreparation();
  notice.textContent = "";
  prepare.disabled = !csv.files.length;
});

prepare.addEventListener("click", async () => {
  if (fresh.disabled || prepare.disabled || !csv.files.length) return;
  const file = csv.files[0];
  discardPreparation();
  prepare.disabled = true;
  csv.disabled = true;
  lockLookup(true);
  notice.textContent = "Calculating SHA-256 locally…";
  try {
    prepared = await prepareUpload(file, crypto.randomUUID());
    pair.value = prepared.requestId + "\n" + prepared.digest;
    byId("review").hidden = false;
    notice.textContent = prepared.bytes + " bytes prepared. Nothing sent yet.";
    pair.focus();
  } catch {
    discardPreparation();
    notice.textContent = "Nothing sent. Check the CSV size and use HTTPS or localhost.";
    prepare.disabled = false;
  } finally {
    csv.disabled = false;
    lockLookup(false);
  }
});

byId("copy").addEventListener("click", async () => {
  const current = prepared;
  if (!current || fresh.disabled) return;
  pair.focus();
  pair.select();
  try {
    await navigator.clipboard.writeText(pair.value);
    if (prepared === current) notice.textContent = "Copied. Save both lines outside this tab.";
  } catch {
    if (prepared === current) notice.textContent = "Copy the selected lines manually and save them outside this tab.";
  }
});

saved.addEventListener("change", () => {
  submit.disabled = !prepared || !saved.checked;
});

submit.addEventListener("click", () => {
  if (!prepared || !saved.checked || fresh.disabled || submit.disabled) return;
  request.value = prepared.requestId;
  digest.value = prepared.digest;
  byId("check").disabled = false;
  requestReceipt(prepared);
});

discardPreparation();
if (location.pathname !== "/imports/") {
  notice.textContent = "Mount this example at /imports/ before using the page.";
} else {
  lockLookup(false);
  editLookup();
}
if (!token?.value) notice.textContent = "Sign in and reload before preparing a new upload.";
