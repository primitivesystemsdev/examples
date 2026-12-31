// Synthetic CLI records. These checks run offline without loading the staged code.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

const workspaceId = "ws_" + "1".repeat(32);
const projectId = "prj_" + "2".repeat(32);
const planId = "plan_" + "3".repeat(32);
const secret = "UNTRUSTED_RECORD_TEXT";

async function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "upload check "));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const stage = join(root, "stage");
  const sdk = "node_modules/@primitivesystemsdev/sdk/index.mjs";
  const files = ["jobs/report.ts", "jobs/latency.json", "jobs/latency.ts", sdk].map(file => {
    const data = file === sdk ? Buffer.from('throw Error("Do not execute")') :
      readFileSync(join(import.meta.dirname, "src", file.slice(5)));
    mkdirSync(dirname(join(stage, file)), { recursive: true });
    writeFileSync(join(stage, file), data);
    return { file, bytes: data.length, digest: hash("sha256", data) };
  });
  // An independent app SDK and the staged copy must agree. Neither may execute.
  const appSdk = join(root, sdk);
  mkdirSync(dirname(appSdk), { recursive: true });
  writeFileSync(join(dirname(appSdk), "package.json"), '{"exports":"./index.mjs"}');
  writeFileSync(appSdk, readFileSync(join(stage, sdk)));
  mkdirSync(join(root, "src"));
  for (const name of ["review-upload.mjs", "src/latency.json", "src/latency.ts", "src/report.ts"]) {
    writeFileSync(join(root, name), readFileSync(join(import.meta.dirname, name)));
  }
  const { review } = await import(pathToFileURL(join(root, "review-upload.mjs")));
  const now = Date.now();
  const observedAt = new Date(now).toISOString();
  const expiresAt = new Date(now + 899_990).toISOString();
  const target = { baseUrl: "https://primitivesystems.dev", environment: "development", projectId };
  const build = {
    schemaVersion: 1, observedAt, expiresAt, status: "preview", mode: "offline", backend: "local-process",
    name: "latency", entry: "jobs/latency.ts", timeoutSeconds: 30, maxAttempts: 2, reservedSeconds: 180,
    priceRevision: "usage-usd-1", maxCreditMicroUsd: 18000, maxIncrementalMicroUsd: 0,
    bytes: 1234, digest: "a".repeat(64), bodyHash: "b".repeat(64), note: secret,
  };
  const original = {
    local: { ...build, operation: "validate", files, target: { baseUrl: null, environment: null, projectId: null } },
    preview: { ...build, operation: "deploy", planId, files: structuredClone(files).reverse(), target },
    doctor: {
      ...target, schemaVersion: 1, observedAt, operation: "doctor", version: "0.2.0", status: "ok",
      mode: "hosted", workspaceId, backend: "aws", scopes: ["deploy", "read"], expiresAt: null,
      scope: { environment: "development", projectId, backend: "aws" },
    },
  };
  const args = [root, workspaceId, projectId, stage];
  function run(edit = () => {}) {
    const records = structuredClone(original);
    edit(records);
    for (const [name, value] of Object.entries(records)) writeFileSync(join(root, name + ".json"), JSON.stringify(value));
    return review(args, now);
  }
  function local(edit = () => {}) {
    const record = structuredClone(original.local);
    edit(record);
    writeFileSync(join(stage, "local.json"), JSON.stringify(record));
    return review(["--local", stage], now);
  }
  return { run, local, appSdk, args, root, stage, now };
}

test("check offline without a project and stop before deploying a different SDK", async t => {
  const { local, run, appSdk } = await fixture(t);
  const summary = local(record => { record.planId = planId; });
  assert.match(summary, /No approval to upload or run/);
  assert.match(summary, /18000 micro-USD/);
  for (const text of [planId, secret, workspaceId, projectId]) assert.ok(!summary.includes(text));
  assert.throws(() => local(record => { record.operation = "deploy"; }));
  assert.throws(() => local(record => { record.maxAttempts = 1; }));
  assert.throws(() => local(record => { record.files[0].digest = "f".repeat(64); }));
  writeFileSync(appSdk, "throw Error('another SDK')");
  assert.throws(() => local(), /app SDK differs/);
  assert.throws(() => run(), /app SDK differs/);
});

test("review the deploy plan, regardless of file order, with or without key expiry", async t => {
  const { run, now } = await fixture(t);
  const summary = run();
  for (const text of [workspaceId, projectId, planId, "jobs/report.ts", "1234 bytes", "18000 micro-USD"]) {
    assert.ok(summary.includes(text));
  }
  assert.ok(!summary.includes(secret));
  run(({ doctor }) => { doctor.expiresAt = new Date(now + 1000).toISOString(); });
});

test("stop on a changed build, wrong connected identity or invalid time", async t => {
  const { run, now } = await fixture(t);
  for (const [field, value] of [
    ["local.digest", "c".repeat(64)], ["local.bodyHash", "c".repeat(64)], ["preview.bytes", 1],
    ["preview.files.0.bytes", 0], ["local.files.1.digest", secret], ["preview.files.2.file", secret],
    ["local.files.0.file", "jobs/latency.ts"], ["preview.maxAttempts", 3], ["local.maxCreditMicroUsd", 0],
    ["preview.planId", secret], ["preview.target.projectId", secret], ["preview.target.baseUrl", secret],
    ["local.target.baseUrl", secret], ["preview.entry", secret], ["local.operation", "deploy"],
    ["doctor.version", "0.1.0"], ["doctor.mode", "offline"], ["doctor.scope.environment", "production"],
    ["preview.target.environment", "production"], ["doctor.workspaceId", secret], ["doctor.scope.projectId", secret],
    ["doctor.backend", "hosted"], ["doctor.scope.backend", "hosted"], ["doctor.scopes", ["read", "run", "deploy"]],
    ["preview.expiresAt", new Date(now).toISOString()], ["preview.expiresAt", new Date(now + 900001).toISOString()],
    ["doctor.expiresAt", new Date(now).toISOString()], ["doctor.expiresAt", "2099-02-30T00:00:00Z"],
    ["doctor.expiresAt", undefined], ["doctor.observedAt", new Date(now + 1).toISOString()],
  ]) {
    assert.throws(() => run(records => {
      const parts = field.split(".");
      const key = parts.pop();
      parts.reduce((obj, part) => obj[part], records)[key] = value;
    }), error => !error.message.includes(secret), field);
  }
});

test("compare staged bytes even when both saved inventories agree", async t => {
  const { run, stage } = await fixture(t);
  const file = join(stage, "jobs/report.ts");
  const changed = Buffer.from(readFileSync(file));
  changed[0] ^= 1;
  writeFileSync(file, changed);
  assert.throws(() => run(), /report\.ts/);
  assert.throws(() => run(({ local, preview }) => {
    for (const item of [local, preview]) {
      item.files.find(f => f.file === "jobs/report.ts").digest = hash("sha256", changed);
    }
  }), /report\.ts/);
});

test("detect a same-size SDK change or a linked source without importing it", async t => {
  const { run, stage } = await fixture(t);
  const sdk = join(stage, "node_modules/@primitivesystemsdev/sdk/index.mjs");
  const bytes = readFileSync(sdk);
  bytes[0] ^= 1;
  writeFileSync(sdk, bytes);
  assert.throws(() => run(), /index\.mjs/);
  if (process.platform === "win32") return; // Windows may require elevated link privileges.
  rmSync(sdk);
  symlinkSync(join(stage, "jobs/report.ts"), sdk);
  assert.throws(() => run(), /linked/);
});

test("the command reports a malformed record without echoing it", async t => {
  const { run, root, args } = await fixture(t);
  run();
  writeFileSync(join(root, "doctor.json"), "{" + secret);
  const child = spawnSync(process.execPath, [join(import.meta.dirname, "review-upload.mjs"), ...args],
    { env: {}, encoding: "utf8", timeout: 5000 });
  assert.equal(child.status, 1);
  assert.equal(child.stdout, "");
  assert.match(child.stderr, /doctor\.json/);
  assert.ok(!child.stderr.includes(secret));
});
