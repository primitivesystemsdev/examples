// Exercise one Fetch route in memory with a fresh queue and a separate worker.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { hash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { archiveClient } from "./client.mjs";
import { exportPosts } from "../posts.mjs";

const root = mkdtempSync(join(tmpdir(), "posts-archive-"));
const cli = fileURLToPath(new URL("../../first-worker.mjs", import.meta.url));
const cwd = join(root, "archive");
const run = (args, input) => execFileSync(process.execPath, args, { cwd, input });
try {
  mkdirSync(cwd);
  for (const file of ["posts.mjs", "archive/build.mjs", "archive/pack.py", "archive/route.mjs"]) {
    copyFileSync(new URL("../" + file, import.meta.url), join(root, file));
  }
  run([cli, "--init", "--from", "./build.mjs#buildArchive"]);
  const { archiveRoute, archiveInput } = await import(pathToFileURL(join(root, "archive/route.mjs")));
  const request = (method = "GET") => new Request("https://example.invalid/exports/posts.zip", { method });
  const owner = () => "demo";
  assert.equal((await archiveRoute(() => null)(request("POST"))).status, 404);
  const calls = [];
  async function send(path, options) {
    assert.equal(path, "/exports/posts.zip");
    calls.push(options.method);
    const reply = await archiveRoute(owner)(request(options.method));
    if (options.method === "POST") {
      assert.equal(reply.status, 202);
      throw new Error("Lost the reply after the server saved the request.");
    }
    return reply;
  }
  assert.deepEqual(await archiveClient(send).request(), { status: "pending" });
  assert.deepEqual(calls, ["POST", "GET"]);
  const check = authorize => archiveRoute(authorize)(request());
  const pending = await check(owner);
  assert.equal(pending.status, 202);
  assert.deepEqual(await pending.json(), { status: "pending" });

  const worker = "first-job/worker.mjs";
  const receipt = JSON.parse(run([worker, "work-checked", "posts-archive-v1.demo"], archiveInput));
  assert.equal(receipt.status, "succeeded");
  assert.equal((await check(() => "other")).status, 503); // No matching receipt.
  let reads = 0;
  const expired = await check(() => ++reads === 1 ? "demo" : null);
  assert.equal(expired.status, 404);
  assert.equal(expired.headers.has("content-disposition"), false);
  const reply = await check(owner);
  assert.equal(reply.status, 200);
  assert.equal(reply.headers.get("cache-control"), "private, no-store");
  assert.equal(reply.headers.get("content-type"), "application/zip");
  assert.equal(reply.headers.get("content-disposition"), 'attachment; filename="posts.zip"');
  const zip = Buffer.from(await reply.arrayBuffer());
  const again = await archiveClient(send).check();
  assert.equal(again.status, "succeeded");
  assert.deepEqual(Buffer.from(await again.blob.arrayBuffer()), zip);
  assert.deepEqual(calls, ["POST", "GET", "GET"]);
  const unpack = `import io, json, sys, zipfile
with zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())) as z:
    print(json.dumps([[name, z.read(name).decode()] for name in z.namelist()]))`;
  const entries = JSON.parse(execFileSync("python3", ["-ISB", "-c", unpack], { input: zip }));
  const manifest = [];
  for (const [i, month] of ["2026-10", "2026-11"].entries()) {
    const file = `posts-${month}.csv`;
    const csv = exportPosts({ month, order: "DESC" });
    assert.deepEqual(entries[i], [file, csv]);
    manifest.push({ file, rows: 1001, bytes: Buffer.byteLength(csv), sha256: hash("sha256", csv) });
  }
  assert.equal(entries.length, 3);
  assert.equal(entries[2][0], "manifest.json");
  assert.deepEqual(JSON.parse(entries[2][1]), manifest);
  assert.deepEqual(JSON.parse(run([worker, "summary"])), { pending: 0, completed: 1 });
  console.log("One saved ZIP. Both 1,001-row CSVs and the manifest match. Expired read refused.");
  console.log(`posts.zip ${zip.length} bytes, SHA-256 ${hash("sha256", zip)}`);
} finally {
  rmSync(root, { recursive: true, force: true });
}
