import { hash, randomUUID } from "node:crypto";
import { input, revision, suggestion } from "./notes.mjs";
import job from "../../jobs/link-review.ts";

// One immutable request per session. A missing reply can leave an accepted run.
export async function prepare(session, target) {
  let row = await session.get("review");
  const reset = target.startsWith("local/") && row?.target.startsWith("local/") && target !== row.target;
  if (!row || reset) {
    row = { key: randomUUID(), revision, target, state: "ready" };
    session.set("review", row);
  }
  return row;
}

const matches = (run, version) => run?.job === job.name &&
  run.versionId === version && typeof run.id === "string" && /^run_[a-f0-9]{32}$/.test(run.id);

// A tab can keep an old recovery form after another tab gets a new session.
// Match the rendered intent without putting the request key in the page.
export function formId(row) {
  return hash("sha256", `link-review-form/${row.key}/${row.state}`);
}

// True means we checked this form. The saved row records the outcome.
export async function submit(session, { client, target, version }, submittedId) {
  const row = await session.get("review");
  if (!row || row.revision !== revision || row.target !== target || typeof row.key !== "string" ||
      !["ready", "uncertain"].includes(row.state) || submittedId !== formId(row)) return false;
  // A replacement disk can have the same worker and edition but no saved request.
  // queued.mjs derives the local run ID from this session key and checks the input on get.
  if (row.state === "uncertain" && target.startsWith("sqlite/")) {
    const id = "run_" + row.key.replaceAll("-", "");
    let run;
    try {
      run = await client.runs.get(id);
    } catch {
      return true; // Missing, unreadable or conflicting. Keep the original key for another lookup.
    }
    if (matches(run, version) && run.id === id) {
      session.set("review", { ...row, state: "accepted", run: id });
    }
    return true;
  }
  try {
    const receipt = await client.runs.create(job.name, { input, idempotencyKey: row.key });
    if (matches(receipt, version)) {
      session.set("review", { ...row, state: "accepted", run: receipt.id });
    } else {
      session.set("review", { ...row, state: "review" });
    }
  } catch (error) {
    const state = error.status === 429 ? "limited" : error.status > 0 && error.status < 500 ? "review" : "uncertain";
    session.set("review", { ...row, state });
  }
  return true;
}

// The SQLite ID contains the request key. Only show a check for this edition and run.
export function pickupCode(target, id) {
  return hash("sha256", `link-review-pickup/${target}/${revision}/${id}`);
}

export async function read(row, { client, target, version }) {
  if (!row || row.revision !== revision || row.target !== target) return { state: "stale" };
  if (!row.run) return { state: row.state };
  try {
    const run = await client.runs.get(row.run);
    if (!matches(run, version) || run.id !== row.run) return { state: "review" };
    if (run.status === "succeeded") return { state: "done", pair: suggestion(run.output) };
    if (run.status === "queued" && target.startsWith("sqlite/"))
      return { state: "pending", command: `node finish-review.mjs ${pickupCode(target, run.id)}` };
    if (["queued", "starting", "running", "retry_wait", "cancel_requested"].includes(run.status))
      return { state: "pending" };
    return { state: "stopped" };
  } catch (error) {
    return { state: error.status === 429 ? "limited" : "review" };
  }
}
