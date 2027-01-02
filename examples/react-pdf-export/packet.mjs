import { hash } from "node:crypto";
import { brotliCompressSync, brotliDecompressSync, constants } from "node:zlib";

const limit = 256 * 1024; // Input and result each have their own JSON limit.
const maxPdf = 2 * 1024 * 1024;
const digest = bytes => hash("sha256", bytes);

function checkPdf(pdf) {
  // A sanity check for output from our trusted renderer, never a parser for uploads.
  if (pdf.subarray(0, 5).toString("latin1") !== "%PDF-" ||
      !/%%EOF\s*$/.test(pdf.subarray(-16).toString("latin1"))) {
    throw new Error("Expected a complete PDF.");
  }
}

export async function pack(batch, stream) {
  // Stop collecting if a document grows past the demo's in-memory budget.
  const chunks = [];
  let bytes = 0;
  for await (const chunk of stream) {
    bytes += chunk.length;
    if (bytes > maxPdf) throw new Error("Choose a smaller print run.");
    chunks.push(chunk);
  }
  const pdf = Buffer.concat(chunks, bytes);
  checkPdf(pdf);
  const data = brotliCompressSync(pdf, {
    params: { [constants.BROTLI_PARAM_QUALITY]: 5 },
  }).toString("base64");
  const result = { batch: digest(JSON.stringify(batch)), bytes, sha256: digest(pdf), data };
  if (Buffer.byteLength(JSON.stringify(result)) > limit) {
    throw new Error("The packed result exceeds 256 KiB.");
  }
  return result;
}

export function unpack(batch, result) {
  if (result?.batch !== digest(JSON.stringify(batch)) ||
      !Number.isInteger(result.bytes) || result.bytes < 1 || result.bytes > maxPdf ||
      typeof result.data !== "string" || result.data.length > limit) {
    throw new Error("Unexpected print run.");
  }
  const compressed = Buffer.from(result.data, "base64");
  if (compressed.toString("base64") !== result.data) throw new Error("Invalid encoding.");
  const pdf = brotliDecompressSync(compressed, { maxOutputLength: result.bytes });
  if (pdf.length !== result.bytes || digest(pdf) !== result.sha256) {
    throw new Error("The PDF changed.");
  }
  checkPdf(pdf);
  return pdf;
}
