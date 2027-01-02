import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { lstat, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { finished } from "node:stream/promises";
import { isDeepStrictEqual } from "node:util";

const capacity = 10_000; // The depot accepts this many parcels per tab, plus a header.

function plan(request) {
  const { batch, parcels } = request ?? {};
  if (typeof batch !== "string" || !/^[a-z]{1,12}-[0-9]{1,6}$/.test(batch) ||
      Object.keys(request).length !== 2 ||
      !Number.isInteger(parcels) || parcels < 1 || parcels > 50_000) {
    throw new Error("Expected a dispatch like west-17 with 1 to 50,000 parcels.");
  }
  return { batch, parcels, sheets: Math.ceil(parcels / capacity) };
}

export async function fill(book, parcels) {
  let sheet;
  for (let i = 0; i < parcels; i++) {
    if (i % capacity === 0) {
      sheet?.commit();
      sheet = book.addWorksheet("Load " + (1 + i / capacity));
      sheet.getColumn(1).width = 23;
      sheet.addRow(["Parcel", "Route", "Weight (g)"]).commit();
    }
    // Preserve all 18 characters, including the leading zeros.
    const parcel = String(i + 1).padStart(18, "0");
    sheet.addRow([parcel, "R" + (1 + i % 29), 250 + i % 750]).commit();
  }
  sheet.commit();
  await book.commit();
}

async function writeWorkbook(path, parcels) {
  const { default: ExcelJS } = await import("exceljs");
  const stream = createWriteStream(path, { flags: "wx", mode: 0o600 });
  const book = new ExcelJS.stream.xlsx.WorkbookWriter({ stream, useSharedStrings: false });
  try {
    await Promise.all([finished(stream), fill(book, parcels)]);
  } finally {
    stream.destroy();
  }
}

async function describe(directory, request) {
  const path = join(directory, "parcels.xlsx");
  const file = await lstat(path);
  if (!file.isFile() || !file.size) throw new Error("Expected a nonempty workbook.");
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return { ...plan(request), bytes: file.size, sha256: hash.digest("hex") };
}

export async function check(request, root = import.meta.dirname) {
  const directory = join(root, plan(request).batch);
  if (!(await lstat(directory)).isDirectory()) throw new Error("Expected a dispatch folder.");
  const saved = JSON.parse(await readFile(join(directory, "receipt.json"), "utf8"));
  const actual = await describe(directory, request);
  if (!isDeepStrictEqual(actual, saved)) throw new Error("Dispatch or workbook changed.");
  return actual;
}

// A previous process may have published the file just before the queue saved its result.
export async function publish(request, root, write) {
  const final = join(root, plan(request).batch);
  const existing = await lstat(final).catch(error => {
    if (error.code !== "ENOENT") throw error;
  });
  if (existing) return check(request, root);

  const staging = await mkdtemp(join(root, ".packing-"));
  let moved = false;
  try {
    await write(join(staging, "parcels.xlsx"), request.parcels);
    const receipt = await describe(staging, request);
    await writeFile(join(staging, "receipt.json"), JSON.stringify(receipt), { flag: "wx" });
    // On a single local POSIX filesystem a rename can't replace a nonempty directory.
    try {
      await rename(staging, final);
      moved = true;
      return receipt;
    } catch (error) {
      if (error.code !== "EEXIST" && error.code !== "ENOTEMPTY") throw error;
      return await check(request, root);
    }
  } finally {
    if (!moved) await rm(staging, { recursive: true, force: true });
  }
}

export function exportDispatch(request) {
  return publish(request, import.meta.dirname, writeWorkbook);
}
