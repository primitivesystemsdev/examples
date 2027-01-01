// Only the API route and the terminal import this module.
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { promisify } from "node:util";
import { rows, bytes, digest } from "./expected.mjs";

const execute = promisify(execFile);
export const directory = resolve("first-export");
const id = "november";
const month = "2026-11";

async function run(script, ...args) {
  const { stdout } = await execute(process.execPath, [script, ...args], {
    cwd: directory, env: {}, encoding: "buffer", timeout: 10_000,
    // A receipt can be larger than the entire CSV for a small report.
    maxBuffer: script === "worker.mjs" ? 8192 : Math.max(8192, bytes),
  });
  return stdout;
}

async function checkedReport(action) {
  const args = action === "status" ? [id] : [id, month];
  const row = JSON.parse(await run("worker.mjs", action, ...args));
  if (row.id !== id || row.month !== month) throw Error("Unexpected request");
  if (row.status === "pending") return { receipt: { status: "pending" } };
  if (row.status !== "succeeded" || row.rows !== rows ||
      row.bytes !== bytes || row.sha256 !== digest) throw Error("Unexpected report");

  // A receipt can survive damage to the CSV. Verify before showing Ready
  // and use these same bytes for a download in this request.
  const csv = await run("save-csv.mjs", "--stdout", id, month);
  if (csv.length !== bytes || createHash("sha256").update(csv).digest("hex") !== digest) {
    throw Error("Unexpected CSV");
  }
  return { receipt: { status: "succeeded", rows: row.rows }, csv };
}

export async function report(action) {
  return (await checkedReport(action)).receipt;
}

export async function finish() {
  // Only finish this request if the original month matches. Reopening is safe.
  if ((await report("work-checked")).status !== "succeeded") throw Error("Still pending");
}

export async function download() {
  const { receipt, csv } = await checkedReport("status");
  if (receipt.status === "pending") {
    return Response.json(receipt, { status: 202, headers: { "Cache-Control": "no-store" } });
  }
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="november.csv"',
      "Cache-Control": "no-store",
    },
  });
}
