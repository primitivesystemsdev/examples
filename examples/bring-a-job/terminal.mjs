// One trusted operator on a private persistent disk. Never expose as a route.
import { ok } from "node:assert/strict";
import { hash } from "node:crypto";
import { lstatSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { stagedRun } from "./hosted.mjs";
import { readSample } from "./sample.mjs";

// Each swap is one committed statement. A second process cannot claim the
// same review. Never create a missing ledger during submit or recovery.
function ledger(file, savedAnswer) {
  function query(sql, ...args) {
    const db = new DatabaseSync(file, { readOnly: sql.startsWith("SELECT") });
    try { return db.prepare(sql).get(...args); } finally { db.close(); }
  }
  return {
    get: () => query("SELECT body FROM trial WHERE slot=1").body,
    swap(_owner, _id, before, after) {
      if (before === null) {
        writeFileSync(file, "", { flag: "wx", mode: 0o600 });
        query("CREATE TABLE trial (slot INTEGER PRIMARY KEY CHECK(slot=1), body TEXT NOT NULL) STRICT");
        return !!query("INSERT INTO trial VALUES (1, ?) RETURNING slot", after);
      }
      // The preflight can take time. Recheck just before claiming the review.
      const prior = JSON.parse(before);
      if (prior.status === "prepared") ok(savedAnswer(prior.plan.resultSha256) !== undefined);
      return !!query("UPDATE trial SET body=? WHERE slot=1 AND body=? RETURNING slot", after, before);
    },
  };
}

const reviewing = ([action, , flag]) => action === "review" || (action === "read" && flag === "--review");

export async function runTrial(args, env, bytes) {
  const [action, dir, arg, value, ...extra] = args;
  const uid = process.getuid();
  const folder = lstatSync(dir);
  ok(folder.isDirectory() && folder.uid === uid && !(folder.mode & 0o077) && !extra.length);
  const owner = "uid-" + uid;
  const file = join(dir, "trial.sqlite");
  const readBytes = name => {
    const path = join(dir, name + ".json");
    const stat = lstatSync(path);
    ok(stat.isFile() && stat.size <= 512 * 1024);
    return readFileSync(path);
  };
  const read = name => JSON.parse(readBytes(name));
  // result-checked writes the exact saved JSON plus a single newline.
  // Parsing first would hide duplicate properties and rounded numbers.
  function savedAnswer(expected) {
    try {
      const bytes = readBytes("result");
      const json = bytes.at(-1) === 10 ? bytes.subarray(0, -1) : bytes;
      if (json.length <= 65536 && hash("sha256", json) === expected) return JSON.parse(json);
    } catch {
      // Keep read-only access to an existing receipt even without the file.
    }
  }
  const store = ledger(file, savedAnswer);
  const { JOBS_PROJECT_ID: projectId, JOBS_WORKSPACE_ID: workspaceId, JOBS_API_KEY: key } = env;
  ok((env.JOBS_API_URL ?? "https://primitivesystems.dev") === "https://primitivesystems.dev" &&
    (env.JOBS_ENVIRONMENT ?? "development") === "development");
  if (action !== "review") {
    const stat = lstatSync(file);
    ok(stat.isFile() && stat.uid === uid && !(stat.mode & 0o077));
  }
  if (reviewing(args)) {
    const recover = action === "read";
    const id = recover ? value : arg;
    ok(recover ? !Object.hasOwn(env, "JOBS_API_KEY") : !key && value === undefined);
    ok(id && /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(id));
    const preview = read("preview");
    const deployment = read("deployed");
    const { name, digest, versionId, scope, planId } = deployment;
    ok(deployment.schemaVersion === 1 && deployment.operation === "deploy" && deployment.mode === "hosted" &&
      deployment.status === "active" && deployment.backend === "aws" && scope.backend === "aws" &&
      /^plan_[a-f0-9]{32}$/.test(planId) && preview.planId === planId);
    for (const target of [preview.target, scope]) {
      ok(target.projectId === projectId && (target.workspaceId === undefined || target.workspaceId === workspaceId) &&
        target.environment === "development" && target.baseUrl === "https://primitivesystems.dev");
    }
    const { timeoutSeconds, reservedSeconds, maxCreditMicroUsd } = preview;
    ok(preview.priceRevision === "usage-usd-1" && preview.maxIncrementalMicroUsd === 0 &&
      reservedSeconds === timeoutSeconds + 60 && maxCreditMicroUsd === reservedSeconds * 100);
    // Recovery can read the existing ledger but cannot insert or claim a review.
    const trial = stagedRun(recover ? { get: store.get } : store, owner, id, {
      workspaceId, projectId, versionId, digest, name, timeoutSeconds, maxCreditMicroUsd,
    });
    const comparison = read("comparison");
    const sample = { comparison, preview, originalBytes: bytes, savedResult: savedAnswer(comparison.resultSha256) };
    const review = recover ? await trial.recover(sample) : await trial.prepare(sample);
    return { status: "prepared", id, ...review };
  }

  const row = JSON.parse(store.get());
  const { id, scope, inputSha256, resultSha256, inputEnvelope } = row.plan;
  ok(row.plan.owner === owner && scope.projectId === projectId && scope.workspaceId === workspaceId);
  const trial = stagedRun(store, owner, id, scope);
  if (action === "submit") {
    const approval = value;
    ok(arg === "--use-credit" && key?.trim() && /^[a-f0-9]{64}$/.test(approval));
    if (row.status === "prepared" && savedAnswer(resultSha256) === undefined) {
      return { status: "blocked", reason: "saved-result" };
    }
    return trial.submit(key, approval, bytes, { explainBlocked: true });
  }
  ok(action === "read" && arg === undefined);
  const accepted = row.status === "accepted";
  const isRun = value => typeof value === "string" && /^run_[a-f0-9]{32}$/.test(value);
  if (accepted) {
    // A keyless read skips trial.check. Never print an ID detached from its review.
    const digest = value => hash("sha256", JSON.stringify(value));
    ok(isRun(row.runId) && typeof row.createdAt === "string" && Number.isFinite(Date.parse(row.createdAt)) &&
      row.reviewSha256 === digest(row.plan) &&
      row.binding === digest([row.reviewSha256, row.runId, row.createdAt]));
  }
  const answer = accepted || row.status === "prepared" ? savedAnswer(resultSha256) : undefined;
  const result = accepted && !key?.trim() ? { status: "unverified" } :
    accepted && answer === undefined ? await trial.checkUsage(key) : await trial.check(key, answer);
  if ((accepted || result.status === "prepared") && answer === undefined) result.reason = "saved-result";
  if (result.status === "prepared") {
    if (inputEnvelope) result.inputEnvelope = inputEnvelope;
    return { ...result, id, ...scope, inputSha256, resultSha256, reviewSha256: row.reviewSha256 };
  }
  if (accepted) result.runId = row.runId;
  if (result.status === "unknown" && isRun(row.reconcileId)) result.reconcileId = row.reconcileId;
  return result;
}

if (import.meta.main) {
  try {
    const args = process.argv.slice(2);
    const input = reviewing(args) || args[0] === "submit" ? (await readSample()).bytes : undefined;
    const reply = await runTrial(args, process.env, input);
    console.log(JSON.stringify(reply));
    const success = reviewing(args) ? "prepared" : args[0] === "submit" ? "accepted" : "matched";
    if (reply.status !== success) process.exitCode = 1;
  } catch {
    console.error("Check the command, original private records and development target. After a submit, use read only.");
    process.exitCode = 1;
  }
}
