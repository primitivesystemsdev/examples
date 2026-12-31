// Review the latency example using signed CLI 0.2.0 output. No imports from the staged app.
import { hash } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";

const host = "https://primitivesystems.dev";
const sdk = "node_modules/@primitivesystemsdev/sdk";
const files = ["jobs/latency.ts", "jobs/report.ts", "jobs/latency.json", sdk + "/index.mjs"];
const matches = (pattern, text) => typeof text === "string" && pattern.test(text);

export function timestamp(text) {
  if (!matches(/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/, text)) return NaN;
  const time = Date.parse(text);
  // Date.parse accepts February 30 by rolling it into March.
  if (!Number.isFinite(time) || !new Date(text.slice(0, 10)).toISOString().startsWith(text.slice(0, 10))) return NaN;
  return time;
}

class ReviewError extends Error {}
function check(ok, message) {
  if (!ok) throw new ReviewError(message);
}

// Only fixed paths. Never open a path from a CLI record or echo its contents on failure.
function load(root, path, json = false) {
  try {
    let file = root;
    for (const part of path.split("/")) {
      file = join(file, part);
      if (lstatSync(file).isSymbolicLink()) throw Error();
    }
    if (!lstatSync(file).isFile()) throw Error();
    const bytes = readFileSync(file);
    return json ? JSON.parse(bytes) : bytes;
  } catch {
    throw new ReviewError("Check " + path + " for a missing, linked or unreadable file" + (json ? " or invalid JSON." : "."));
  }
}

function checkBuild(record, operation, now) {
  const retry = operation === "validate" ? "Repeat offline validation." : "Create a fresh deploy preview.";
  check(record?.schemaVersion === 1 && record.operation === operation && record.status === "preview" &&
    record.mode === "offline" && record.backend === "local-process" &&
    record.entry === "jobs/latency.ts" && record.name === "latency", retry);
  check(record.timeoutSeconds === 30 && record.maxAttempts === 2 && record.reservedSeconds === 180 &&
    record.priceRevision === "usage-usd-1" && record.maxCreditMicroUsd === 18000 &&
    record.maxIncrementalMicroUsd === 0, "Check the latency limits and reservation. " + retry);
  check(Array.isArray(record.files) && record.files.length === files.length, "Check the four source files. " + retry);
  check(timestamp(record.observedAt) <= now, "Check the CLI timestamp and local clock. " + retry);
  check(Number.isSafeInteger(record.bytes) && record.bytes > 0 && record.bytes <= 10485760 &&
    ["digest", "bodyHash"].every(key => matches(/^[a-f0-9]{64}$/, record[key])), retry);
}

// Match the same ESM entry that hosted-report.mjs reads after deployment.
function appSdk() {
  try {
    return readFileSync(new URL(import.meta.resolve("@primitivesystemsdev/sdk")));
  } catch {
    throw new ReviewError("Install the example SDK beside hosted-report.mjs before comparing builds.");
  }
}

function checkSources(stage, ...records) {
  return files.map(path => {
    const data = load(stage, path);
    const digest = hash("sha256", data);
    if (path.startsWith("jobs/")) {
      check(load(import.meta.dirname, "src/" + path.slice(5)).equals(data), "Restage the reviewed " + path + ".");
    } else {
      check(appSdk().equals(data), "The app SDK differs from the staged index.mjs. Use the same SDK in both places and revalidate.");
    }
    for (const record of records) {
      const item = record.files.find(entry => entry?.file === path);
      check(item?.bytes === data.length && item.digest === digest, "Recheck " + path + " and repeat validation.");
    }
    return `${path}  ${data.length} bytes  ${digest}`;
  });
}

function checkLocal(stage, now) {
  const local = load(stage, "local.json", true);
  checkBuild(local, "validate", now);
  const inventory = checkSources(stage, local);
  return `Offline validation only. Destination unchecked. No approval to upload or run.
Job          latency, 30 seconds, up to 2 attempts
Estimate     180 seconds reserved, up to 18000 micro-USD ($0.018) at the validation rate
Build inputs (path, bytes, SHA-256)
${inventory.join("\n")}
Stop here or review the development project and deploy preview separately.`;
}

export function review(args, now = Date.now()) {
  if (args[0] === "--local") {
    check(args.length === 2 && args[1], "Use node review-upload.mjs --local STAGE_DIRECTORY");
    return checkLocal(args[1], now);
  }
  const [records, workspaceId, projectId, stage, ...extra] = args;
  check(records && stage && !extra.length && matches(/^ws_[a-f0-9]{32}$/, workspaceId) &&
    matches(/^prj_[a-f0-9]{32}$/, projectId),
    "Use node review-upload.mjs RECORDS_DIRECTORY WORKSPACE_ID PROJECT_ID STAGE_DIRECTORY");
  const local = load(records, "local.json", true);
  const plan = load(records, "preview.json", true);
  const doctor = load(records, "doctor.json", true);

  checkBuild(local, "validate", now);
  checkBuild(plan, "deploy", now);
  const target = { baseUrl: host, projectId, environment: "development" };
  for (const [key, value] of Object.entries(target)) {
    check(plan.target?.[key] === value && doctor?.[key] === value &&
      (local.target?.[key] === null || local.target?.[key] === value),
      "Check " + key + " across validation, deploy preview and connected doctor.");
  }
  // The CLI applies the deploy plan. The local validation is only a build comparison.
  const expires = timestamp(plan.expiresAt);
  check(matches(/^plan_[a-f0-9]{32}$/, plan.planId) && expires > now &&
    expires <= timestamp(plan.observedAt) + 900_000, "Create a fresh 15-minute deployment plan.");

  check(doctor.schemaVersion === 1 && doctor.operation === "doctor" && doctor.status === "ok" &&
    doctor.version === "0.2.0" && doctor.mode === "hosted" && doctor.backend === "aws" &&
    doctor.workspaceId === workspaceId && doctor.scope?.projectId === projectId &&
    doctor.scope.environment === "development" && doctor.scope.backend === "aws",
    "Check workspace and project with the connected development doctor.");
  check(Array.isArray(doctor.scopes) && doctor.scopes.length === 2 &&
    doctor.scopes.includes("read") && doctor.scopes.includes("deploy"),
    "Use a separate grant with only read and deploy scopes.");
  check(timestamp(doctor.observedAt) <= now && (doctor.expiresAt === null || timestamp(doctor.expiresAt) > now),
    "Check the clock and rerun doctor --connect with a valid grant.");

  check(plan.bytes === local.bytes && plan.digest === local.digest && plan.bodyHash === local.bodyHash,
    "Bundle size, digest or request body differs. Rebuild and validate the same stage.");
  const inventory = checkSources(stage, local, plan);

  return `Local build and staged files match. No upload made.
Development  ${host}  ${workspaceId}  ${projectId}
Validated    ${local.observedAt}  previewed ${plan.observedAt}
Doctor       ${doctor.observedAt}  read,deploy  expiry ${doctor.expiresAt ?? "none reported"}
Job          latency from jobs/latency.ts, 30 seconds, up to 2 attempts
Future run   180 seconds reserved, up to 18000 micro-USD of credit at the preview rate
Bundle       ${plan.bytes} bytes  SHA-256 ${plan.digest}
Upload body  SHA-256 ${plan.bodyHash}
Build inputs (path, bytes, SHA-256)
${inventory.join("\n")}
Plan         ${plan.planId}  expires ${plan.expiresAt}
Check the code and schema for secrets. Applying sets the default latency version.
Repeat the checks after any file, target or session change.`;
}

if (import.meta.main) {
  try {
    console.log(review(process.argv.slice(2)));
  } catch (error) {
    console.error("Stop before upload.", error instanceof ReviewError ? error.message : "Check the saved records.");
    process.exitCode = 1;
  }
}
