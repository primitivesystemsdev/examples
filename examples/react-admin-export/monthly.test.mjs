import assert from "node:assert/strict";
import { hash } from "node:crypto";
import test from "node:test";
import { buildExport } from "../first-export/worker.mjs";
import { monthlyDownloads } from "./monthly.mjs";

const entry = { ref: "00000000-0000-4000-8000-000000000001", month: "2026-11" };
const { csv, rows } = buildExport(entry.month);
const receipt = {
  status: "succeeded", month: entry.month, rows, bytes: Buffer.byteLength(csv), sha256: hash("sha256", csv),
};

function fixture(status, file = () => csv) {
  const calls = [], downloads = [];
  let view = "first";
  const api = monthlyDownloads(async (path, options) => {
    assert.equal(options.method, "GET");
    assert.equal(options.cache, "no-store");
    assert.equal(options.redirect, "error");
    calls.push(path);
    if (path.endsWith("/status")) return Response.json(status);
    return new Response(file(() => { view = "next"; }), { headers: { "Content-Type": "text/csv" } });
  }, () => view, (data, name) => downloads.push({ data, name }));
  return { api, calls, downloads };
}

test("the receipt identifies a 100,000-row CSV served separately from JSON", async () => {
  const { api, calls, downloads } = fixture(receipt);
  const result = await api.downloadMonthlyExport(entry);
  assert.equal(result.status, "download-started");
  assert.equal(result.rows, 100_000);
  assert.equal(result.bytes, 2_377_880);
  assert.equal(result.sha256, "0521686ea4ff8ff6890666933705c377ba11b5cbc4a9bc39f91a015d6b43b10e");
  assert.deepEqual(calls, ["status", "file"].map(part => `/exports/saved/${entry.ref}/${part}`));
  assert.deepEqual(downloads, [{ data: csv, name: "export-2026-11" }]);
});

test("pending, changed month or oversized receipt stops before the file GET", async () => {
  const pending = fixture({ status: "pending", month: entry.month });
  assert.deepEqual(await pending.api.downloadMonthlyExport(entry), { status: "pending" });
  assert.equal(pending.calls.length, 1);
  for (const patch of [{ month: "2026-10" }, { bytes: 4 * 1024 * 1024 + 1 }]) {
    const { api, calls, downloads } = fixture({ ...receipt, ...patch });
    await assert.rejects(api.downloadMonthlyExport(entry));
    assert.equal(calls.length, 1);
    assert.equal(downloads.length, 0);
  }
});

test("no download after changed bytes, a truncated file or a new sign-in", async () => {
  for (const file of [() => "x" + csv.slice(1), () => csv.slice(1), () => csv + "x",
    switchView => { switchView(); return csv; }]) {
    const { api, downloads } = fixture(receipt, file);
    await assert.rejects(api.downloadMonthlyExport(entry));
    assert.equal(downloads.length, 0);
  }
});
