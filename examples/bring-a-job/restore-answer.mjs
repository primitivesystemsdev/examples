// Restore only a missing result.json after the hosted request was accepted.
// For one trusted operator, offline and without a key. Never runs the worker.
//   node first-job/worker.mjs result-checked ORIGINAL_ID < ORIGINAL_INPUT |
//     node restore-answer.mjs RECORDS ORIGINAL_INPUT
import { ok } from "node:assert/strict";
import { hash } from "node:crypto";
import {
  linkSync, lstatSync, mkdtempSync, readFileSync, realpathSync, rmdirSync, unlinkSync, writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

const maxAnswer = 65536;
const maxLedger = 512 * 1024;
const uid = process.getuid?.();
const digest = value => hash("sha256", JSON.stringify(value));
const valid = (value, format) => typeof value === "string" && format.test(value);
const privateToUser = stat => stat.uid === uid && !(stat.mode & 0o077);

function checkRuntime() {
  const [major, minor, patch] = process.versions.node.split(".").map(Number);
  ok(process.platform === "darwin" || process.platform === "linux");
  ok((major === 24 && minor >= 24) ||
    (major === 26 && (minor > 15 || (minor === 15 && patch >= 1))));
}

async function readAnswer() {
  ok(!process.stdin.isTTY);
  const chunks = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.length;
    ok(size <= maxAnswer + 1); // One final LF.
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  const answer = bytes.at(-1) === 0x0a ? bytes.subarray(0, -1) : bytes;
  ok(answer.length <= maxAnswer);
  return answer;
}

function settledStat(file) {
  const stat = lstatSync(file);
  ok(stat.isFile() && privateToUser(stat) && stat.nlink === 1 && stat.size <= maxLedger);
  for (const suffix of ["-journal", "-wal", "-shm"]) {
    ok(!lstatSync(file + suffix, { throwIfNoEntry: false }));
  }
  return stat;
}

function readLedger(file) {
  const before = settledStat(file);
  // Open an in-memory copy of a settled rollback-mode ledger. Never touch its sidecars.
  const bytes = readFileSync(file);
  ok(bytes[18] === 1 && bytes[19] === 1);
  const db = new DatabaseSync(":memory:");
  let body;
  try {
    db.deserialize(bytes);
    db.exec("PRAGMA trusted_schema=OFF; PRAGMA query_only=ON");
    const schema = db.prepare("SELECT sql FROM sqlite_schema WHERE type='table' AND name='trial'").get();
    ok(schema?.sql === "CREATE TABLE trial (slot INTEGER PRIMARY KEY CHECK(slot=1), body TEXT NOT NULL) STRICT");
    body = db.prepare("SELECT body FROM trial WHERE slot=1").get().body;
  } finally {
    db.close();
  }
  const after = settledStat(file);
  ok(["dev", "ino", "size", "ctimeMs"].every(field => before[field] === after[field]));
  return body;
}

// Keep these checks in step with terminal.mjs and --inspect-trial.
function acceptedPlan(body, env) {
  const row = JSON.parse(body);
  const { status, plan, reviewSha256, runId, createdAt, binding } = row;
  const { scope } = plan;
  ok(JSON.stringify(row) === body && status === "accepted" && !Object.hasOwn(row, "reconcileId"));
  ok(plan.owner === "uid-" + uid && reviewSha256 === digest(plan));
  ok(valid(runId, /^run_[0-9a-f]{32}$/) && typeof createdAt === "string" &&
    Number.isFinite(Date.parse(createdAt)) && binding === digest([reviewSha256, runId, createdAt]));

  ok(scope.baseUrl === "https://primitivesystems.dev" && scope.environment === "development" &&
    scope.backend === "aws" && valid(scope.workspaceId, /^ws_[0-9a-f]{32}$/) &&
    valid(scope.projectId, /^prj_[0-9a-f]{32}$/) && valid(scope.versionId, /^ver_[0-9a-f]{32}$/));
  ok(valid(plan.id, /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/) && valid(scope.name, /^[a-z][a-z0-9-]{0,30}$/) &&
    scope.name !== "calculation" && (plan.inputEnvelope === undefined || plan.inputEnvelope === "items") &&
    [scope.digest, plan.inputSha256, plan.resultSha256].every(value => valid(value, /^[0-9a-f]{64}$/)));
  const { timeoutSeconds, maxAttempts, reservedSeconds, maxCreditMicroUsd } = scope;
  ok(Number.isSafeInteger(timeoutSeconds) && timeoutSeconds >= 30 && timeoutSeconds <= 3600 &&
    maxAttempts === 1 && reservedSeconds === timeoutSeconds + 60 && maxCreditMicroUsd === reservedSeconds * 100);
  ok(valid(plan.key, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/));

  // The target settings are optional here. Any that are set must match the ledger.
  for (const [name, expected] of [["JOBS_API_URL", scope.baseUrl], ["JOBS_ENVIRONMENT", scope.environment],
    ["JOBS_WORKSPACE_ID", scope.workspaceId], ["JOBS_PROJECT_ID", scope.projectId]]) {
    ok(env[name] === undefined || env[name] === expected);
  }
  return plan;
}

function checkAnswer(answer, resultSha256) {
  ok(hash("sha256", answer) === resultSha256);
  const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(answer);
  const value = JSON.parse(text);
  ok(value !== null && !value?.artifactId && JSON.stringify(value) === text);
}

// A reader can see the whole file or no file. An existing path always wins.
function createResult(root, answer) {
  const temp = mkdtempSync(join(root, ".restore-"));
  const staged = join(temp, "answer");
  try {
    writeFileSync(staged, answer, { mode: 0o600, flag: "wx", flush: true });
    linkSync(staged, join(root, "result.json"));
  } finally {
    if (lstatSync(staged, { throwIfNoEntry: false })) unlinkSync(staged);
    rmdirSync(temp);
  }
}

try {
  const { argv, env } = process;
  checkRuntime();
  ok(env.JOBS_API_KEY === undefined);
  ok(argv.length === 4 && argv.slice(2).every(path => path && !path.startsWith("-")));
  // Wait for the worker first, so the ledger checks are fresh when we write.
  const answer = await readAnswer();
  const root = resolve(argv[2]);
  const folder = lstatSync(root);
  ok(realpathSync(argv[2]) === root && folder.isDirectory() && privateToUser(folder));
  const plan = acceptedPlan(readLedger(join(root, "trial.sqlite")), env);
  const input = lstatSync(argv[3]);
  ok(input.isFile() && input.size <= 256 * 1024);
  ok(hash("sha256", readFileSync(argv[3])) === plan.inputSha256);
  checkAnswer(answer, plan.resultSha256);
  createResult(root, answer);
  console.log(JSON.stringify({ mode: "local", status: "restored", hostedResult: "unverified" }));
} catch {
  console.error("Could not restore the saved answer. Keep the original records. Do not submit again.");
  process.exitCode = 1;
}
