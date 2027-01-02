// Offline. Every app and SDK here is a small fake in a temporary directory.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

const sdk = "@primitivesystemsdev/sdk";
const script = "examples/bring-a-job/check-app.mjs";
const companions = ["examples/next-hosted-report/report.mjs", "examples/bring-a-job/hosted.mjs", "examples/check-job-input.mjs"];
const valid = "export class Jobs { runs = { snapshot() {} } }";
const loaded = 'console.log("LOADED")\n' + valid;

function write(file, text) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}

function install(folder, version, source = valid, target = join(folder, "node_modules", sdk)) {
  write(join(target, "package.json"), JSON.stringify({ name: sdk, version, type: "module", exports: "./index.js" }));
  write(join(target, "index.js"), source);
}

// The app always sits inside a workspace so both install locations can be tested.
function createApp(t) {
  const workspace = realpathSync(mkdtempSync(join(tmpdir(), "private-path-")));
  t.after(() => rmSync(workspace, { recursive: true, force: true }));
  const root = join(workspace, "apps", "web");
  write(join(workspace, "package.json"), "{}");
  write(join(root, "package.json"), "{}");
  for (const file of companions) write(join(root, file), "");
  copyFileSync(new URL("./check-app.mjs", import.meta.url), join(root, script));
  return { workspace, root };
}

// Simulate the Node version so the whole matrix runs on one machine.
function check(cwd, node = "24.24.0", file = script, ...args) {
  const preload = 'Object.defineProperty(process, "versions", { value: { ...process.versions, node: "' + node + '" } })';
  return spawnSync(process.execPath, ["--import", "data:text/javascript," + encodeURIComponent(preload), file, ...args],
    { cwd, encoding: "utf8", env: {} });
}

function accepts({ status, stdout, stderr }, version) {
  assert.equal(stderr, "");
  assert.equal(stdout, "Ready to check receipts with SDK " + version + "\n");
  assert.equal(status, 0);
}

function refuses({ status, stdout, stderr }, guidance) {
  assert.match(stderr, guidance);
  assert.doesNotMatch(stderr, /private-path-/);
  assert.equal(stderr.trimEnd().split("\n").length, 1);
  assert.equal(stdout, "");
  assert.equal(status, 1);
}

test("accepts the supported Node and SDK pairs", t => {
  const { root } = createApp(t);
  for (const [node, version] of [["24.24.0", "0.2.3"], ["24.24.0", "0.2.4"], ["24.24.0", "0.2.5"],
    ["26.15.1", "0.2.4"], ["26.16.0", "0.2.5"]]) {
    install(root, version);
    accepts(check(root, node), version);
  }
});

test("refuses unsupported Node and SDK versions without loading the SDK", t => {
  const { root } = createApp(t);
  install(root, "0.2.5", loaded);
  for (const node of ["22.20.0", "24.23.0", "25.9.0", "26.15.0"]) refuses(check(root, node), /^Use Node/);
  for (const [node, version] of [["24.24.0", "0.2.0"], ["24.24.0", "0.2.6"], ["26.15.1", "0.2.3"]]) {
    install(root, version, loaded);
    refuses(check(root, node), /^Use SDK/);
  }
});

test("refuses an absent SDK", t => {
  refuses(check(createApp(t).root), /^Install the SDK/);
});

test("refuses a nested SDK without loading it, even at the same version", t => {
  for (const folder of ["examples/bring-a-job", "examples"]) {
    const { root } = createApp(t);
    install(join(root, folder), "0.2.5", loaded);
    refuses(check(root), /overrides the app's copy/);
    install(root, "0.2.5");
    refuses(check(root), /overrides the app's copy/);
  }
});

test("accepts a workspace hoist and prefers the app's own install", t => {
  const { workspace, root } = createApp(t);
  install(workspace, "0.2.4", loaded);
  refuses(check(root), /^Install the SDK/);
  write(join(root, "package.json"), JSON.stringify({ dependencies: { [sdk]: "^0.2.4" } }));
  install(workspace, "0.2.4");
  accepts(check(root), "0.2.4");
  install(root, "0.2.5");
  accepts(check(root), "0.2.5");
  install(root, "0.2.0", loaded);
  refuses(check(root), /^Use SDK/);
});

test("accepts an app install linked to a package store", t => {
  const { workspace, root } = createApp(t);
  const store = join(workspace, "store", "sdk");
  install(workspace, "0.2.5", valid, store);
  const link = join(root, "node_modules", sdk);
  mkdirSync(dirname(link), { recursive: true });
  symlinkSync(store, link, "dir");
  accepts(check(root), "0.2.5");
});

test("refuses an SDK without snapshot and hides its errors", t => {
  const { root } = createApp(t);
  for (const source of ["export class Jobs { runs = {} }", "throw Error(import.meta.url)"]) {
    install(root, "0.2.5", source);
    refuses(check(root), /runs\.snapshot/);
  }
});

test("a standalone hosted.mjs caller can omit only the report adapter", t => {
  const { root } = createApp(t);
  install(root, "0.2.5");
  rmSync(join(root, companions[0]));
  refuses(check(root), /^Copy report\.mjs/);
  accepts(check(root, undefined, script, "--helper-only"), "0.2.5");
  refuses(check(root, undefined, script, "--helper-only", "extra"), /^Run node/);
  rmSync(join(root, companions[2]));
  refuses(check(root, undefined, script, "--helper-only"), /^Copy hosted\.mjs/);
});

test("refuses each missing or linked companion", t => {
  const { workspace, root } = createApp(t);
  install(root, "0.2.5", loaded);
  for (const file of companions) {
    const path = join(root, file);
    const message = file === companions[0] ? /^Copy report\.mjs/ : /^Copy hosted\.mjs/;
    const moved = join(workspace, "moved.mjs");
    renameSync(path, moved);
    refuses(check(root), message);
    symlinkSync(moved, path);
    refuses(check(root), message);
    rmSync(path);
    renameSync(moved, path);
  }
});

test("refuses the wrong working directory or an app without package.json", t => {
  const { workspace, root } = createApp(t);
  install(root, "0.2.5", loaded);
  refuses(check(workspace, undefined, "apps/web/" + script), /^Run this check from the app root/);
  refuses(check(join(root, "examples"), undefined, "bring-a-job/check-app.mjs"), /^Run this check from the app root/);
  rmSync(join(root, "package.json"));
  refuses(check(root), /^Run this check from the app root/);
});
