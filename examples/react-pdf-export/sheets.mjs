import { createElement as h } from "react";
import { Document, Page, Text, renderToStream } from "@react-pdf/renderer";
import { pack } from "./packet.mjs";

// Keep this component in the worker. Only the approved data crosses the queue.
function CountSheets({ warehouse, day, bins }) {
  const pages = Array.from({ length: bins }, (_, index) => {
    const bin = String(index + 1).padStart(3, "0");
    return h(Page, { key: bin, size: "A5", style: { padding: 32 } },
      h(Text, { style: { fontSize: 12 } }, "STOCKTAKE    /    " + day),
      h(Text, { style: { fontSize: 28, marginVertical: 26 } }, warehouse + "   /   Bin " + bin),
      h(Text, { style: { fontSize: 15, lineHeight: 2.5 } },
        "Item     ______________________________\n" +
        "Units   ______________________________\n" +
        "Counted by   ________________________\n" +
        "Recheck      _________________________"));
  });
  return h(Document, {
    title: warehouse + " stocktake " + day,
    creationDate: new Date(day + "T00:00:00Z"),
  }, pages);
}

export async function renderBatch(batch) {
  const { warehouse, day, bins } = batch;
  if (typeof warehouse !== "string" || !/^[A-Z]{1,10}$/.test(warehouse) ||
      typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      new Date(day + "T00:00:00Z").toISOString().slice(0, 10) !== day ||
      !Number.isInteger(bins) || bins < 1 || bins > 500) {
    throw new Error("Invalid print run.");
  }
  return pack(batch, await renderToStream(h(CountSheets, { warehouse, day, bins })));
}
