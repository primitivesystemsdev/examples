import assert from "node:assert/strict";
import { hash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { countSheets } from "./handler.mjs";

const action = process.argv[2];
if (process.argv.length !== 3 || !["save", "read", "download", "verify"].includes(action)) {
  throw new Error("Choose save, read, download or verify.");
}

// One synthetic signed-in viewer and one approved revision. Never serve this fixture.
const origin = "https://warehouse.invalid";
const url = origin + "/counts/jan-04/r1";
const key = "counts.north.jan-04.r1";
const input = readFileSync(new URL("./batch.json", import.meta.url));
assert.equal(hash("sha256", input), "a0623f38ee1b42f7304cd3cbc3a9aa4e4a58e3fcfdb4587912356a080f315e18");
const load = (request, action) => {
  if (request.url !== url || (action === "save" && request.headers.get("origin") !== origin)) return null;
  return { key, input };
};

const method = action === "save" ? "POST" : "GET";
const reply = await countSheets(new Request(url, { method, headers: { origin } }), load);
if (reply.status === 200 && method === "GET") {
  assert.equal(reply.headers.get("content-type"), "application/pdf");
  const pdf = Buffer.from(await reply.arrayBuffer());
  console.log(200, pdf.length, hash("sha256", pdf));
  if (action === "download") writeFileSync("counts.pdf", pdf, { flag: "wx", mode: 0o600 });
  if (action === "verify") {
    assert.ok(pdf.length > 256 * 1024);
    assert.ok(readFileSync("counts.pdf").equals(pdf));
    const different = await countSheets(new Request(url), () =>
      ({ key, input: Buffer.concat([input, Buffer.from(" ")]) }));
    assert.equal(different.status, 409);
    let calls = 0;
    const revoked = await countSheets(new Request(url), () => ++calls === 1 ? { key, input } : null);
    assert.equal(revoked.status, 404);
    assert.equal(calls, 2);
    console.log("Same download. Changed input rejected. Revoked access denied.");
  }
} else {
  console.log(reply.status, (await reply.json()).status);
  if (!reply.ok || action === "download" || action === "verify") process.exitCode = 1;
}
