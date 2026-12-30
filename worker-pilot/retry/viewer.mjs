import { exportCsv, replayCrash } from "./retry.mjs";

const get = id => document.getElementById(id);
const toggle = get("toggle");
const download = get("download");
let step = 1;

function display() {
  for (const mode of ["same", "changed"]) {
    const { attempts, keys } = replayCrash(mode, step);
    const last = attempts.at(-1);
    const line = get(mode + "-attempt");
    line.textContent = step === 1 ? "First write committed. The worker exited with code 42." :
      last.inserted ? "Attempt 2 saved a second copy under a new ID." :
        "Attempt 2 found the original ID and skipped the write.";
    const count = get(mode + "-count");
    count.textContent = keys.length === 1 ? "1 record" : keys.length + " records";
    count.parentElement.classList.toggle("duplicate", keys.length > 1);
    get(mode + "-keys").replaceChildren(...keys.map(key => {
      const item = document.createElement("li");
      const code = document.createElement("code");
      code.textContent = key;
      item.append(code);
      return item;
    }));
  }
  toggle.textContent = step === 1 ? "Run both retries" : "Rewind to the crash";
  get("announcement").textContent = step === 1 ?
    "Paused at the crash. Each run has one saved record." :
    "Both retries finished. Same ID left one record. New ID left two.";
}

toggle.addEventListener("click", () => {
  step = step === 1 ? 2 : 1;
  display();
});
display();
get("walk").hidden = false;

function saveFile() {
  const link = document.createElement("a");
  let url;
  try {
    url = URL.createObjectURL(new Blob([exportCsv()], { type: "text/csv;charset=utf-8" }));
    link.download = "report-2026-11.csv";
    link.href = url;
    link.hidden = true;
    document.body.append(link);
    link.click();
    get("download-note").textContent = "Check your downloads for report-2026-11.csv.";
  } catch {
    get("download-note").textContent = "Couldn’t prepare a file here. Use the local worker below to check the same data.";
  } finally {
    link.remove();
    if (url) setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
}

if (typeof URL.createObjectURL === "function" && typeof URL.revokeObjectURL === "function" &&
    typeof Blob === "function" && "download" in document.createElement("a")) {
  download.addEventListener("click", saveFile);
  download.hidden = false;
} else {
  get("download-note").textContent = "File downloads are unavailable here. You can check the same data with the local worker below.";
}

// The hosted export has a different schema and size from the two local retries.
// Both paths offer the same fixed values and reviewed code. Only a selected CSV is checked.
const picker = get("sample-file");
const sampleStatus = get("sample-status");
const files = get("sample-files");
const report = `export function summarize(totals: number[]) {
  const large = totals.filter(n => n > 1000);
  return { count: large.length, total: large.reduce((sum, n) => sum + n, 0) };
}
`;
const totals = Array.from({ length: 200 }, (_, i) => (i + 1) * 10);
const expected = "id,total\n" + totals.map((n, i) => (i + 1) + "," + n + "\n").join("");
function offerFiles() {
  get("totals").href = "data:application/json," + encodeURIComponent(JSON.stringify(totals) + "\n");
  get("report").href = "data:application/octet-stream," + encodeURIComponent(report);
  get("report-source").textContent = report;
  files.hidden = false;
}

let selection = 0;
get("sample-demo").addEventListener("click", () => {
  ++selection; // Ignore any pending file check.
  offerFiles();
  sampleStatus.textContent = "Synthetic totals ready. This step didn’t check a CSV or start a trial.";
});

picker.addEventListener("change", async () => {
  const current = ++selection;
  const file = picker.files[0];
  picker.value = "";
  files.hidden = true;
  get("totals").removeAttribute("href");
  get("report").removeAttribute("href");
  sampleStatus.textContent = "";
  if (!file) return;
  const mismatch = "This file differs from the default export. Check the original download. Don’t start another trial.";
  if (file.size !== expected.length) {
    sampleStatus.textContent = mismatch;
    return;
  }
  try {
    sampleStatus.textContent = "Checking the saved file…";
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (current !== selection) return;
    if (bytes.length !== expected.length || bytes.some((byte, i) => byte !== expected.charCodeAt(i))) {
      sampleStatus.textContent = mismatch;
      return;
    }
    offerFiles();
    sampleStatus.textContent = "All 200 rows match, including the final newline. Both files are ready.";
  } catch {
    if (current === selection) sampleStatus.textContent = "Couldn’t check the file here. Keep the original download.";
  }
});
if (typeof Blob === "function" && typeof Blob.prototype.arrayBuffer === "function" &&
    "download" in document.createElement("a")) {
  get("sample-help").hidden = true;
  get("sample-picker").hidden = false;
}
