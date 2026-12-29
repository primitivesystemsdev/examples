import { dev } from "$app/env";
import { error, fail } from "@sveltejs/kit";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { promisify } from "node:util";

// One operator, one reviewed upload. The browser cannot select a file or run a batch.
const id = "april";
const run = promisify(execFile);

/** @typedef {Pick<import("@sveltejs/kit").RequestEvent, "url" | "request" | "getClientAddress">} LocalEvent */

/** @param {LocalEvent} event */
function localOnly(event) {
  if (!dev || event.url.hostname !== "127.0.0.1" ||
      !["127.0.0.1", "::ffff:127.0.0.1"].includes(event.getClientAddress())) {
    error(404);
  }
}

/** @param {LocalEvent} event */
export function load(event) {
  localOnly(event);
  return { id };
}

/**
 * @param {LocalEvent} event
 * @param {"request" | "check"} command
 */
async function receipt(event, command) {
  localOnly(event);
  if (event.request.headers.get("origin") !== event.url.origin) error(403);
  const cwd = process.env.CSV_IMPORT_DIR;
  const file = process.env.CSV_IMPORT_FILE;
  if (!cwd || !isAbsolute(cwd) || !file || !isAbsolute(file)) {
    return fail(503, { message: "Set CSV_IMPORT_DIR and CSV_IMPORT_FILE to the reviewed absolute paths." });
  }
  if (!existsSync(join(cwd, "stream/approval.mjs"))) {
    return fail(503, { message: "Review and copy the batch approval helper into the worker first." });
  }

  try {
    // The importer's own check covers the staged copy. Also verify the operator's original.
    const options = { cwd, env: {}, timeout: 30000, maxBuffer: 8192 };
    const verify = await run(process.execPath, [join(cwd, "stage.mjs"), id, file, "--verify"], options);
    const match = JSON.parse(verify.stdout);
    if (match.id !== id || match.status !== "matches") throw Error();
    const { stdout } = await run(process.execPath, [join(cwd, "stream/import.mjs"), command, id], options);
    const reply = JSON.parse(stdout);
    if (reply.id !== id || !Number.isSafeInteger(reply.rows) || reply.rows < 0) throw Error();
    switch (reply.status) {
      case "pending": return { more: true, message: "Saved. Review the upload before approving a batch." };
      case "partial": return { more: true, message: `Checkpoint at ${reply.rows} invoices. Review before resuming.` };
      case "imported": return { more: false, message: `Finished. ${reply.rows} invoices imported.` };
      default: throw Error();
    }
  } catch {
    return fail(503, { message: "Unconfirmed. Check the original file, worker and saved progress before retrying." });
  }
}

export const actions = {
  /** @param {LocalEvent} event */
  save: event => receipt(event, "request"),
  /** @param {LocalEvent} event */
  check: event => receipt(event, "check")
};
