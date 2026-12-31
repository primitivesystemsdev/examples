// One trusted local importer and an immutable, app-staged ID.csv beside this file.
import { execFileSync } from "node:child_process";
import { createHash, hash } from "node:crypto";
import { createReadStream } from "node:fs";
import { open } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { CsvError, parse } from "csv-parse";

const worker = fileURLToPath(new URL("../first-job/worker.mjs", import.meta.url));
const batchSize = 500;
const batchId = (digest, start) => hash("sha256", `invoices-v1:${digest}:${start}`);
const header = ["invoice_id", "amount_cents", "note"];
class Problem extends Error {}

// Keep the original file in place. Recheck the bytes on every restart.
async function fingerprint(file) {
  const stat = await file.stat({ bigint: true });
  const size = Number(stat.size);
  if (!stat.isFile() || !size || size > 64 * 1024 * 1024) throw new Problem("Expected a nonempty file up to 64 MiB.");
  const digest = createHash("sha256");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  for await (const chunk of file.createReadStream({ start: 0, end: size - 1, autoClose: false })) {
    decoder.decode(chunk, { stream: true });
    digest.update(chunk);
  }
  decoder.decode();
  const check = async () => {
    if ((await file.stat({ bigint: true })).ctimeNs !== stat.ctimeNs) {
      throw new Problem("File changed during import. Restore the original file.");
    }
  };
  await check();
  return { size, digest: digest.digest("hex"), check };
}

// The checkpoint can outlive billing.sqlite. Check every committed batch before
// reporting progress or letting the next batch create a replacement database.
async function confirmReceipts(state) {
  if (!state.rows) return;
  let billing;
  try {
    billing = new DatabaseSync(new URL("../billing.sqlite", import.meta.url), { readOnly: true });
    const receipt = billing.prepare("SELECT 1 FROM imports WHERE id = ?");
    function confirm(start) {
      if (!receipt.get(batchId(state.digest, start))) throw new Problem();
    }
    confirm(0);
    if (state.rows <= batchSize) return;

    // Later IDs use byte offsets after complete CSV records, including quoted newlines.
    const csv = new URL(`./${state.id}.csv`, import.meta.url);
    let rows = -1; // Skip the header.
    await pipeline(
      createReadStream(csv, { end: state.offset - 1 }),
      parse({ info: true, max_record_size: 8192 }),
      async records => {
        for await (const { info } of records) {
          rows++;
          if (rows > 0 && rows % batchSize === 0 && rows < state.rows) confirm(info.bytes);
        }
      },
    );
    if (rows !== state.rows) throw new Problem();
  } catch {
    throw new Problem("Cannot confirm earlier imports. Check the original CSV, progress.sqlite and billing.sqlite together.");
  } finally {
    billing?.close();
  }
}

async function saveBatch(state, lines) {
  // Preview and recovery work before the developer generates a worker.
  const { applyImport, requestImport } = await import("../app.mjs");
  // A crash after apply but before checkpointing must find the same batch.
  const batch = batchId(state.digest, state.offset);
  const input = Buffer.from("invoice_id,amount_cents\n" + lines.join("\n") + "\n");
  const saved = await requestImport(batch, input);
  if (saved.status === "pending") {
    execFileSync(process.execPath, [worker, "work-next", "--id", batch], {
      env: {}, stdio: "ignore", timeout: 30_000,
    });
  }
  const result = saved.status === "imported" ? saved : await applyImport(batch);
  if (result.status === "rejected") {
    throw new Problem(`Rejected data record ${state.rows + result.line - 1}: ${result.error}`);
  }
  if (result.status !== "imported" || result.rows !== lines.length) throw new Problem("Unconfirmed batch.");
}

// Read the same logical CSV records for preview and pickup. A snapshot starts at
// the header. A saved work checkpoint starts at the next complete record.
async function batches(file, { size, offset: start = 0, rows = 0, width = 0 }, visit) {
  const lines = [];
  try {
    await pipeline(
      file.createReadStream({ start, end: size - 1, autoClose: false }),
      parse({ info: true, max_record_size: 8192 }),
      async records => {
        let offset = start;
        for await (const { record, info } of records) {
          if (!width) {
            width = record.length;
            if (![2, 3].includes(width) || record.some((value, i) => value !== header[i])) {
              throw new Problem("Expected invoice_id,amount_cents and optionally note.");
            }
            continue;
          }
          if (rows >= 100_000) throw new Problem("Limit of 100,000 invoices reached.");
          const [id, cents] = record;
          // Only project two simple fields into the existing unquoted importer.
          if (record.length !== width || id.length > 32 || cents.length > 9 || /[,\r\n\0]/.test(id + cents)) {
            throw new Problem(`Invalid data record ${rows + lines.length + 1}.`);
          }
          lines.push(`${id},${cents}`);
          // The parser can read ahead. Keep the position of this complete record.
          offset = start + info.bytes;
          if (lines.length === batchSize) {
            await visit(lines, offset, width);
            rows += lines.length;
            lines.length = 0;
          }
        }
        if (lines.length) await visit(lines, offset, width);
        else if (!rows) throw new Problem("Expected at least one invoice.");
      },
    );
  } catch (error) {
    if (error instanceof CsvError) {
      // csv-parse counts completed records, including the header.
      const where = Number.isSafeInteger(error.records) && error.records > 0 ? ` at data record ${error.records}` : "";
      throw new Problem(`Invalid CSV${where}. Check the format and record size.`);
    }
    throw error;
  }
}

// Advisory only. One read transaction covers every lookup, but reserves nothing.
function findExisting(seen) {
  let billing;
  try {
    billing = new DatabaseSync(new URL("../billing.sqlite", import.meta.url), { readOnly: true });
    billing.exec("BEGIN");
    const existing = billing.prepare("SELECT 1 FROM invoices WHERE invoice_id = ?");
    for (const [id, number] of seen) {
      if (existing.get(id)) {
        throw new Problem(`Data record ${number} is already in billing. Check existing receipts. Do not submit it again.`);
      }
    }
  } catch (error) {
    if (error instanceof Problem) throw error;
    throw new Problem("Cannot read billing.sqlite. Check the original import folder.");
  } finally {
    billing?.close();
  }
}

async function preview(file, snapshot, checkBilling) {
  const { parseInvoices } = await import("../invoices.mjs");
  const seen = new Map();
  await batches(file, snapshot, lines => {
    for (const line of lines) {
      const number = seen.size + 1;
      // Use the worker's validation rules even for the last partial batch.
      const { rows } = parseInvoices(`invoice_id,amount_cents\n${line}\n`);
      if (!rows) throw new Problem(`Invalid data record ${number}.`);
      const id = rows[0][0];
      if (seen.has(id)) {
        throw new Problem(`Duplicate invoice at data record ${number}. First seen at data record ${seen.get(id)}.`);
      }
      seen.set(id, number);
    }
  });
  await snapshot.check();
  const result = { status: "previewed", rows: seen.size };
  if (!checkBilling) return result;
  findExisting(seen);
  return { ...result, billingChecked: true };
}

async function work(file, db, state, once, check) {
  const pause = new Error();
  try {
    await batches(file, state, async (lines, offset, width) => {
      await check();
      await saveBatch(state, lines);
      const update = db.prepare(`UPDATE uploads SET offset = ?, rows = rows + ?, width = ?
        WHERE id = ? AND offset = ?`).run(offset, lines.length, width, state.id, state.offset);
      if (!update.changes) throw new Problem("Checkpoint moved. Stop and check status.");
      state.offset = offset;
      state.rows += lines.length;
      if (once && lines.length === batchSize) throw pause;
    });
  } catch (error) {
    if (error !== pause) throw error;
  }
}

async function main([command, id, flag, ...extra]) {
  const once = command === "work" && flag === "--once";
  const checkBilling = command === "preview" && flag === "--check-billing";
  if (!["request", "status", "check", "preview", "work"].includes(command) || !/^[a-z0-9_-]{1,48}$/.test(id ?? "") ||
      (flag !== undefined && !once && !checkBilling) || extra.length) {
    throw new Problem("Use request ID, status ID, check ID, preview ID [--check-billing] or work ID [--once].");
  }
  const progress = new URL("./progress.sqlite", import.meta.url);
  let db;
  try {
    // Only request can create the database. SQLite mode=rw requires an existing file.
    db = new DatabaseSync(command === "work" ? `${progress.href}?mode=rw` : progress, {
      readOnly: command === "status" || command === "check" || command === "preview",
    });
  } catch {
    throw new Problem("Cannot open stream/progress.sqlite. Check the original import folder.");
  }
  let file;
  try {
    if (command === "request") db.exec(`CREATE TABLE IF NOT EXISTS uploads (
      id TEXT PRIMARY KEY, digest TEXT NOT NULL, size INTEGER NOT NULL,
      offset INTEGER DEFAULT 0, rows INTEGER DEFAULT 0, width INTEGER DEFAULT 0
    ) STRICT`);
    let snapshot;
    if (command !== "status") {
      file = await open(new URL(`./${id}.csv`, import.meta.url), "r");
      snapshot = await fingerprint(file);
      if (command === "request") {
        db.prepare("INSERT INTO uploads(id,digest,size) VALUES (?,?,?) ON CONFLICT(id) DO NOTHING")
          .run(id, snapshot.digest, snapshot.size);
      }
    }
    const state = db.prepare("SELECT * FROM uploads WHERE id = ?").get(id);
    if (!state) throw new Problem("Unknown upload.");
    if (snapshot && state.digest !== snapshot.digest) throw new Problem("Snapshot changed. Restore the original file.");
    if (checkBilling && state.offset) throw new Problem("Work already started. Use check and reconcile earlier imports.");
    if (command === "preview") return await preview(file, snapshot, checkBilling);
    await confirmReceipts(state);
    if (command === "work" && state.offset < state.size) await work(file, db, state, once, snapshot.check);
    const { rows, offset, size } = state;
    const status = offset === size ? "imported" : offset ? "partial" : "pending";
    return { id, status, rows, offset, size };
  } finally {
    db.close();
    await file?.close();
  }
}

process.umask(0o077);
try {
  console.log(JSON.stringify(await main(process.argv.slice(2))));
} catch (error) {
  console.error(error instanceof Problem ? error.message : "Check the staged file, worker, invoice conflicts and saved status.");
  process.exitCode = 1;
}
