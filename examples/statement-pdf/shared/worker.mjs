import { workOne } from "../../postgres-worker/queue.mjs";
import { parse, render } from "../jobs/statements.ts";

// The app and worker hosts share these checks. Return a plain copy of the snapshot.
export function approvedStatement(value, owner) {
  const snapshot = parse(value);
  if (snapshot.account !== owner || snapshot.sites.length > 16) throw new Error("Invalid statement");
  return JSON.parse(JSON.stringify(snapshot));
}

// The queue allows 65536 bytes of JSON, including the two quotes around the base64.
export function completePdf(text) {
  if (typeof text !== "string" || text.length + 2 > 65536) throw new Error("Invalid PDF size");
  const pdf = Buffer.from(text, "base64");
  if (pdf.toString("base64") !== text || pdf.toString("latin1", 0, 5) !== "%PDF-" ||
      !/%%EOF\s*$/.test(pdf.subarray(-16).toString("latin1"))) throw new Error("Incomplete PDF");
  return pdf;
}

// Reserve this private queue for statements. workOne claims its oldest job of any kind.
// Attempts can repeat or overlap, so only calculate here.
export function workOneStatement(pool) {
  return workOne(pool, async (input, { owner }) => {
    const pdf = await render(approvedStatement(input, owner), new AbortController().signal);
    const text = Buffer.from(pdf).toString("base64");
    completePdf(text);
    return text;
  });
}
