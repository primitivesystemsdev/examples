// Exercise the real route and worker in a new private directory for every edit.
import { execFileSync } from "node:child_process";
import { hash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

// Each invocation opens the route in a fresh process. No browser or HTTP server.
const probe = `
  import assert from "node:assert/strict";
  import { GET, POST } from "./src/app/report.mjs";
  import { csv, rows } from "./server/expected.mjs";
  const action = process.argv[1];
  const url = "http://localhost/report";
  const save = () => POST(new Request(url, { method: "POST", headers: { "x-save-export": "november" } }));
  const download = () => GET(new Request(url + "?download=csv"));
  if (action === "unknown") {
    for (const response of [await GET(new Request(url)), await download(), await save()]) {
      assert.equal(response.status, 503);
      assert.equal(response.headers.get("Cache-Control"), "no-store");
      assert.deepEqual(await response.json(), { status: "unknown" });
    }
  } else if (action === "download") {
    const response = await download();
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Content-Disposition"), 'attachment; filename="november.csv"');
    assert(Buffer.from(await response.arrayBuffer()).equals(csv));
  } else {
    const response = action === "save" ? await save() : await GET(new Request(url));
    const ready = action === "ready";
    assert.equal(response.status, ready ? 200 : 202);
    assert.deepEqual(await response.json(), ready ? { status: "succeeded", rows } : { status: "pending" });
    if (action === "pending") {
      const waiting = await download();
      assert.equal(waiting.status, 202);
      assert.deepEqual(await waiting.json(), { status: "pending" });
    }
  }
`;

let step = "copying the trial worker and CSV reader";
function check(root) {
  for (const path of ["first-export", "server", "src/app"]) {
    mkdirSync(join(root, path), { recursive: true });
  }
  function copy(from, to = from) {
    copyFileSync(new URL(from, import.meta.url), join(root, to));
  }
  copy("report-trial/worker.mjs", "first-export/worker.mjs");
  copy("report-trial/expected.mjs", "server/expected.mjs");
  copy("first-export/save-csv.mjs");
  copy("server/november.mjs");
  copy("finish-november.mjs");
  copy("src/app/report+api.js", "src/app/report.mjs");

  function run(...args) {
    execFileSync(process.execPath, args, {
      cwd: root, env: { NODE_ENV: "development", LOCAL_EXPORT: "1" },
      stdio: ["ignore", "pipe", "pipe"], maxBuffer: 8192, timeout: 25_000,
    });
  }
  const visit = action => run("--input-type=module", "-e", probe, action);
  step = "saving and reopening the request";
  visit("save");
  visit("pending");
  step = "checking the worker result against report-trial/expected.mjs";
  run("finish-november.mjs");
  step = "reopening and comparing the saved CSV";
  visit("ready");
  visit("download");

  // Damage only the temporary copy. A stale receipt and a valid receipt for
  // a different report must both prevent Ready, including on a repeat POST.
  step = "checking a damaged CSV with its original receipt";
  const db = new DatabaseSync(join(root, "first-export", "first-export.sqlite"));
  try {
    const { csv } = db.prepare("SELECT csv FROM exports WHERE id = 'november'").get();
    const changed = csv.replace(/^./su, first => first === "X" ? "Y" : "X");
    db.prepare("UPDATE exports SET csv = ? WHERE id = 'november'").run(changed);
    visit("unknown");
    step = "checking a different header with a matching receipt";
    db.prepare("UPDATE exports SET bytes = ?, sha256 = ? WHERE id = 'november'")
      .run(Buffer.byteLength(changed), hash("sha256", changed));
    visit("unknown");
  } finally {
    db.close();
  }
}

try {
  const root = mkdtempSync(join(tmpdir(), "expo-report-"));
  try {
    check(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
  console.log("The reopened report and downloaded CSV match the trial.");
} catch {
  // The worker's output and errors can contain the report.
  console.error(`Report check failed while ${step}.`);
  process.exitCode = 1;
}
