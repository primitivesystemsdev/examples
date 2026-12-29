// One trusted operator. Keep this beside stream/import.mjs and use one importer.
import { execFile } from "node:child_process";
import { mkdir, rmdir } from "node:fs/promises";
import { resolve } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const lock = new URL("./.approving/", import.meta.url);

async function call(script, ...args) {
  const { stdout } = await run(process.execPath, [script, ...args], {
    cwd: import.meta.dirname, env: {}, maxBuffer: 8192
  });
  return JSON.parse(stdout);
}

// The app chooses the ID and private path. A saved range limits retries of one approval.
export async function invoiceStep(action, id, file, approval) {
  const apply = action === "approve";
  const range = typeof approval === "string" && /^([a-z0-9_-]{1,48}):(0|[1-9]\d{0,5}):([1-9]\d{0,5})$/.exec(approval);
  const from = Number(range?.[2]);
  if (!["prepare", "check", "review", "approve"].includes(action) ||
      typeof id !== "string" || !/^[a-z0-9_-]{1,48}$/.test(id) || typeof file !== "string" || !file ||
      (apply ? range?.[1] !== id || from % 500 !== 0 || from >= Number(range[3]) : approval !== undefined)) {
    throw new Error("Use prepare, check or review with ID FILE, or approve with ID FILE ID:FROM:THROUGH.");
  }

  const source = resolve(file);
  const stage = (...args) => call("../stage.mjs", id, source, ...args);
  const job = (command, ...args) => call("import.mjs", command, id, ...args);
  async function check() {
    if ((await stage("--verify")).status !== "matches") throw new Error();
    const saved = await job("check");
    if (saved.id !== id || !["pending", "partial", "imported"].includes(saved.status) ||
        !Number.isSafeInteger(saved.rows) || saved.rows < 0) throw new Error();
    return { id, status: saved.status, rows: saved.rows };
  }

  let locked = false;
  let problem = "Check for an active importer or a leftover stream/.approving directory.";
  try {
    if (apply) {
      await mkdir(lock, { mode: 0o700 });
      locked = true;
    }
    if (action === "prepare") {
      problem = "Cannot confirm setup. Keep the original files and review the same ID.";
      await stage();
      if ((await stage("--verify")).status !== "matches") throw new Error();
      await job("request");
    }
    problem = "Cannot confirm progress. Check the original file, upload and databases.";
    const saved = await check();
    if (action === "check") return saved;
    // Replaying an earlier approval must not pick up the next batch.
    const mismatch = "Approval does not match a batch. Review the original upload.";
    problem = mismatch;
    if (apply && from < saved.rows) {
      if (Number(range[3]) !== Math.min(from + 500, saved.rows)) throw new Error();
      return saved;
    }
    if (apply && (from !== saved.rows || saved.status === "imported")) throw new Error();
    if (saved.status === "imported") return saved;

    problem = "Check the saved CSV with the private preview command before continuing.";
    const preview = await job("preview");
    if (preview.status !== "previewed" || !Number.isSafeInteger(preview.rows) || preview.rows <= saved.rows) throw new Error();
    const through = Math.min(saved.rows + 500, preview.rows);
    const next = `${id}:${saved.rows}:${through}`;
    if (!apply) return { ...saved, total: preview.rows, approval: next };

    problem = mismatch;
    if (approval !== next) throw new Error();
    problem = "Batch outcome unconfirmed. Review the same upload before retrying.";
    if ((await call("../first-job/worker.mjs", "check-module")).status !== "loaded") throw new Error();
    await job("work", "--once");
    const result = await check();
    if (result.rows !== through) throw new Error();
    return result;
  } catch {
    // Child process errors can include a private path or invoice details.
    throw new Error(problem);
  } finally {
    if (locked) {
      try { await rmdir(lock); }
      catch { throw new Error("Check stream/.approving and verify saved progress."); }
    }
  }
}

if (import.meta.main) {
  try {
    if (process.argv.length > 6) throw new Error("Unexpected arguments.");
    console.log(JSON.stringify(await invoiceStep(...process.argv.slice(2))));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
