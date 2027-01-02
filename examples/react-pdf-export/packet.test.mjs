import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { Readable } from "node:stream";
import test from "node:test";
import { pack, unpack } from "./packet.mjs";

const batch = { warehouse: "NORTH", bins: 500 };
const chunks = body => [Buffer.from("%PDF-1.4\n"), body, Buffer.from("\n%%EOF\n")];

test("recover a repetitive stream larger than the JSON limit", async () => {
  // Exercise the envelope with synthetic bytes. The demo runs the actual renderer.
  const data = chunks(Buffer.alloc(320 * 1024, 65));
  const saved = await pack(batch, Readable.from(data));
  assert.ok(Buffer.byteLength(JSON.stringify(saved)) < 256 * 1024);
  assert.deepEqual(unpack(batch, saved), Buffer.concat(data));
  assert.throws(() => unpack({ ...batch, warehouse: "SOUTH" }, saved));
  assert.throws(() => unpack(batch, { ...saved, bytes: 12 }));
  assert.throws(() => unpack(batch, { ...saved, sha256: "0".repeat(64) }));
  assert.throws(() => unpack(batch, { ...saved, data: saved.data + "!" }));
});

test("fail closed on incomplete, too large or poorly compressible output", async () => {
  await assert.rejects(pack(batch, [Buffer.from("%PDF-1.4")]), /complete PDF/);
  await assert.rejects(pack(batch, chunks(Buffer.alloc(2 * 1024 * 1024))), /smaller print run/);
  await assert.rejects(pack(batch, chunks(randomBytes(220 * 1024))), /packed result/);
});
