// Cover client failures in isolation and a full generated worker in a temporary directory.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import {
  copyFileSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, rmSync,
  symlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const helper = new URL("./function-save-text.mjs", import.meta.url);
const csv = "request,ms\n2,225\n4,335\n";
const input = '{ "minimumMs": 200 }\n';
const defaults = ["report-1", "sample.json", "slow.csv"];

function node(cwd, ...args) {
  return spawnSync(process.execPath, args, { cwd, env: {}, encoding: "utf8", timeout: 30_000 });
}

const run = (root, args = defaults) => node(root, "first-job/save-text.mjs", ...args);

function stubClient(status, result) {
  return `
const receipt = ${JSON.stringify({ id: "report-1", status })};
export async function readJobStatusChecked(id, input) {
  if (id !== receipt.id) return { ok: false, outcome: "unknown" };
  if (!Buffer.from(${JSON.stringify(input)}).equals(input)) return { ok: false, outcome: "conflict" };
  return { ok: true, receipt };
}
export async function readJobResult(saved) {
  return saved === receipt ? ${JSON.stringify(result)} : { ok: false, outcome: "unknown" };
}
`;
}

function setup(t, { value = csv, status = "succeeded", result = { ok: true, value } } = {}) {
  const root = mkdtempSync(join(tmpdir(), "save-text-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "first-job"));
  copyFileSync(helper, join(root, "first-job/save-text.mjs"));
  writeFileSync(join(root, "first-job/client.mjs"), stubClient(status, result));
  writeFileSync(join(root, "sample.json"), input);
  return root;
}

// A refusal prints one safe message and leaves no output or temporary file.
function refuses(root, message, { args = defaults, exit = 1 } = {}) {
  const before = readdirSync(root).sort();
  const child = run(root, args);
  assert.equal(child.status, exit, child.stderr);
  assert.equal(child.stdout, "");
  assert.match(child.stderr, message);
  assert.doesNotMatch(child.stderr, /request,ms|private-detail|save-text-|\n\s+at /);
  assert.deepEqual(readdirSync(root).sort(), before);
}

test("saves the exact 23-byte CSV as a private file", (t) => {
  const root = setup(t);
  const child = run(root);
  assert.equal(child.status, 0, child.stderr);
  assert.equal(child.stderr, "");
  assert.deepEqual(JSON.parse(child.stdout), {
    status: "saved", file: "slow.csv", bytes: 23, sha256: hash("sha256", csv),
  });
  const file = join(root, "slow.csv");
  assert.deepEqual(readFileSync(file), Buffer.from(csv));
  assert.equal(lstatSync(file).mode & 0o777, 0o600);
  assert.equal(lstatSync(file).nlink, 1);
  assert.deepEqual(readdirSync(root).sort(), ["first-job", "sample.json", "slow.csv"]);
});

test("keeps UTF-8 text exact without adding a newline", (t) => {
  for (const value of ["\ufeffcafé 😀\r\nlast line", ""]) {
    const root = setup(t, { value });
    const child = run(root, ["report-1", "sample.json", "notes.txt"]);
    assert.equal(child.status, 0, child.stderr);
    assert.deepEqual(readFileSync(join(root, "notes.txt")), Buffer.from(value));
    assert.equal(JSON.parse(child.stdout).bytes, Buffer.byteLength(value));
  }
});

test("checks exact bytes after a lost save reply, including empty text and CRLF", (t) => {
  const args = ["--check", "report-1", "sample.json", "notes.txt"];
  for (const value of ["café 😀\r\nlast line", ""]) {
    const root = setup(t, { value });
    const file = join(root, "notes.txt");
    refuses(root, /Cannot read the output/, { args });
    assert.equal(run(root, args.slice(1)).status, 0);
    const before = lstatSync(file);
    const checked = run(root, args);
    assert.equal(checked.status, 0, checked.stderr);
    assert.deepEqual(JSON.parse(checked.stdout), {
      status: "verified", file: "notes.txt", bytes: Buffer.byteLength(value), sha256: hash("sha256", value),
    });
    assert.equal(lstatSync(file).ino, before.ino);
    assert.equal(lstatSync(file).mtimeMs, before.mtimeMs);
    for (const changed of value ? [value.replace("café", "CAFÉ"), value.replace("\r", ""), value + "\n"] : ["x"]) {
      writeFileSync(file, changed);
      refuses(root, /does not match/, { args });
      assert.equal(readFileSync(file, "utf8"), changed);
    }
  }
});

test("check requires a matching finished request and regular output", (t) => {
  const args = ["--check", ...defaults];
  refuses(setup(t, { status: "pending" }), /pending/, { args });
  const root = setup(t);
  writeFileSync(join(root, "copy.csv"), csv);
  symlinkSync("copy.csv", join(root, "slow.csv"));
  refuses(root, /Cannot read the output/, { args });
  writeFileSync(join(root, "sample.json"), input.trimEnd());
  refuses(root, /different input bytes/, { args });
});

test("refuses pending, unverified, non-string and malformed results", (t) => {
  refuses(setup(t, { status: "pending" }), /pending/);
  refuses(setup(t, { result: { ok: false, outcome: "unknown" } }), /Cannot verify/);
  for (const value of [null, 23, true, [csv], { csv }]) refuses(setup(t, { value }), /not a string/);
  for (const value of [csv + "\ud800", "\udc00" + csv]) refuses(setup(t, { value }), /invalid Unicode/);
});

test("refuses a missing ID or changed input bytes", (t) => {
  const root = setup(t);
  refuses(root, /Cannot confirm/, { args: ["report-2", "sample.json", "slow.csv"] });
  writeFileSync(join(root, "sample.json"), input.trimEnd());
  refuses(root, /different input bytes/);
});

test("accepts only a bounded regular input file", (t) => {
  const root = setup(t);
  symlinkSync("sample.json", join(root, "link.json"));
  for (const name of ["missing.json", "link.json", "first-job"]) {
    refuses(root, /Cannot read the input/, { args: ["report-1", name, "slow.csv"] });
  }
  for (const size of [0, 262145]) {
    writeFileSync(join(root, "sample.json"), "x".repeat(size));
    refuses(root, /1 to 262144 bytes/);
  }
  // The largest allowed input reaches the client, which reports different bytes.
  writeFileSync(join(root, "sample.json"), "x".repeat(262144));
  refuses(root, /different input bytes/);
});

test("never replaces an existing file or symlink", (t) => {
  const root = setup(t);
  writeFileSync(join(root, "slow.csv"), "sentinel");
  symlinkSync("slow.csv", join(root, "link.csv"));
  symlinkSync("absent.csv", join(root, "dangling.csv"));
  for (const name of ["slow.csv", "link.csv", "dangling.csv"]) {
    refuses(root, /already exists/, { args: ["report-1", "sample.json", name] });
  }
  assert.equal(readFileSync(join(root, "slow.csv"), "utf8"), "sentinel");
  assert.equal(readlinkSync(join(root, "link.csv")), "slow.csv");
  assert.equal(readlinkSync(join(root, "dangling.csv")), "absent.csv");
});

test("rejects bad arguments", (t) => {
  const root = setup(t);
  const names = ["../slow.csv", "first-job/slow.csv", join(root, "slow.csv"), ".slow.csv", "-slow.csv", "slow.json", "slow.csv\n"];
  const cases = [[], defaults.slice(0, 2), [...defaults, "extra"], ["../report-1", "sample.json", "slow.csv"],
    ...names.map((name) => ["report-1", "sample.json", name])];
  cases.push(["--check", ...defaults.slice(0, 2)], ["--check", "--check", ...defaults],
    ["report-1", "--check", "slow.csv"], ["--check", "report-1", "sample.json", "../slow.csv"]);
  for (const args of cases) refuses(root, /^Usage: node first-job\/save-text\.mjs /, { args, exit: 2 });
  mkdirSync(join(root, "first-job-billing"));
  copyFileSync(helper, join(root, "first-job-billing/save-text.mjs"));
  const named = node(root, "first-job-billing/save-text.mjs");
  assert.equal(named.status, 2);
  assert.match(named.stderr, /^Usage: node first-job-billing\/save-text\.mjs /);
});

test("hides raw errors from the client", (t) => {
  const root = setup(t);
  const client = join(root, "first-job/client.mjs");
  writeFileSync(client, 'throw new Error("private-detail");');
  refuses(root, /Cannot load client\.mjs/);
  writeFileSync(client, 'export async function readJobStatusChecked() { throw new Error("private-detail"); }');
  refuses(root, /Unexpected error/);
});

test("a fresh reader saves the original CSV after the source changes, without picking up more work", (t) => {
  const root = mkdtempSync(join(tmpdir(), "saved report "));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  writeFileSync(join(root, "report.mjs"), `export function render() { return ${JSON.stringify(csv)}; }\n`);
  writeFileSync(join(root, "sample.json"), input);
  function ok(...args) {
    const child = node(root, ...args);
    assert.equal(child.status, 0, child.stderr);
    return child.stdout;
  }
  ok(fileURLToPath(new URL("./first-worker.mjs", import.meta.url)), "--init", "--from", "./report.mjs#render");
  const worker = (...args) => ok("first-job/worker.mjs", ...args);
  for (const id of ["other", "report-1"]) {
    const receipt = JSON.parse(worker("request", id, "--input-file", "sample.json"));
    assert.deepEqual(receipt, { id, status: "pending" });
  }
  refuses(root, /pending/);
  const done = JSON.parse(worker("work-checked", "report-1", "--input-file", "sample.json"));
  assert.equal(done.bytes, 28);
  assert.equal(done.sha256, hash("sha256", JSON.stringify(csv)));
  assert.equal(worker("result", "report-1"), JSON.stringify(csv) + "\n");
  writeFileSync(join(root, "report.mjs"), 'throw new Error("must not import the edited source");');
  writeFileSync(join(root, "sample.json"), input.trimEnd());
  refuses(root, /different input bytes/);
  writeFileSync(join(root, "sample.json"), input);
  const file = JSON.parse(ok("first-job/save-text.mjs", ...defaults));
  assert.deepEqual(file, { status: "saved", file: "slow.csv", bytes: 23, sha256: hash("sha256", csv) });
  assert.equal(readFileSync(join(root, "slow.csv"), "utf8"), csv);
  refuses(root, /already exists/);
  const verified = JSON.parse(ok("first-job/save-text.mjs", "--check", ...defaults));
  assert.deepEqual(verified, { ...file, status: "verified" });
  assert.deepEqual(JSON.parse(worker("pending")), { ids: ["other"], more: false });
  assert.deepEqual(JSON.parse(worker("status", "report-1")), done);
});
