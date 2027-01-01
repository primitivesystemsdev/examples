// Exercise the real route and worker in a new private directory for every edit.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Each invocation opens the route in a fresh process. No browser or HTTP server.
const probe = `
  import assert from "node:assert/strict";
  import { GET, POST } from "./src/app/report.mjs";
  import { csv, rows } from "./server/expected.mjs";
  const action = process.argv[1];
  const url = "http://localhost/report";
  if (action === "download") {
    const response = await GET(new Request(url + "?download=csv"));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Content-Disposition"), 'attachment; filename="november.csv"');
    assert(Buffer.from(await response.arrayBuffer()).equals(csv));
  } else {
    const response = action === "save"
      ? await POST(new Request(url, { method: "POST", headers: { "x-save-export": "november" } }))
      : await GET(new Request(url));
    const ready = action === "ready";
    assert.equal(response.status, ready ? 200 : 202);
    assert.deepEqual(await response.json(), ready ? { status: "succeeded", rows } : { status: "pending" });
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
