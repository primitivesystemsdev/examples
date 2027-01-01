// node --test examples/first-export/check-csv.test.mjs
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import { once } from "node:events";
import {
  copyFileSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync,
  renameSync, rmSync, symlinkSync, unlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { pathToFileURL } from "node:url";

const id = "shop_9.Q4-private";
const month = "2026-11";
const text = 'account,note\r\nalice,"café\n東京"';
const complete = [1, Buffer.byteLength(text), hash("sha256", text), text];
const pending = [null, null, null, null];
const schema = `CREATE TABLE exports (
  id TEXT PRIMARY KEY, month TEXT NOT NULL,
  rows INTEGER, bytes INTEGER, sha256 TEXT, csv TEXT
)`;

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "check-csv-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const cwd = join(root, "old starter");
  mkdirSync(cwd);
  const file = join(cwd, "first-export.sqlite");
  const script = join(root, "check-csv.mjs");
  copyFileSync(new URL("./check-csv.mjs", import.meta.url), script);
  for (const name of ["worker.mjs", "save-csv.mjs"]) {
    writeFileSync(join(cwd, name), 'throw Error("Must never load the old app");');
  }

  function create(records, ddl = schema) {
    const db = new DatabaseSync(file);
    try {
      db.exec(ddl);
      const add = db.prepare("INSERT INTO exports VALUES (?, ?, ?, ?, ?, CAST(? AS TEXT))");
      for (const record of records) add.run(...record);
    } finally {
      db.close();
    }
  }

  function snapshot() {
    return readdirSync(cwd).sort().map((name) => {
      const path = join(cwd, name);
      const info = lstatSync(path, { bigint: true });
      const contents = info.isSymbolicLink() ? readlinkSync(path) : hash("sha256", readFileSync(path));
      return [name, info.ino, info.mtimeNs, contents];
    });
  }

  function check(args, expected, command = [script]) {
    const before = snapshot();
    const { status, stdout, stderr } = spawnSync(process.execPath, [...command, ...args], {
      cwd, encoding: "utf8", env: {}, timeout: 5_000,
    });
    assert.deepEqual(snapshot(), before);
    if (typeof expected === "string") {
      assert.equal(status, 0, stderr);
      assert.equal(stdout, JSON.stringify({ status: expected }) + "\n");
    } else {
      assert.equal(status, expected, stderr);
      assert.equal(stdout, "");
      assert.match(stderr, /\S/);
    }
    for (const value of [id, month, "alice", complete[2], basename(root), "Must never load", "\n    at "]) {
      assert.ok(!stderr.includes(value), "disclosed a path, argument, stack or result");
    }
    return stderr;
  }
  return { cwd, file, script, create, check, snapshot };
}

test("a clean starter works standalone and through the CLI import without a CSV file", (t) => {
  const { script, create, check } = fixture(t);
  create([[id, month, ...pending], ["done", month, ...complete],
    ["zero", month, 0, 2, hash("sha256", "x\n"), "x\n"]]);
  check([id, month], "pending");
  check(["done", month], "succeeded");
  check(["zero", month], "succeeded");
  const dispatch = `import { runCheckCsv } from ${JSON.stringify(pathToFileURL(script).href)};
    process.exitCode = runCheckCsv(process.argv.slice(1));`;
  check(["done", month], "succeeded", ["--input-type=module", "-e", dispatch]);
  assert.match(check([id, "2026-10"], 1), /month/);
  check(["other", month], 1);
});

test("every partial result fails, including a CSV missing only its digest", (t) => {
  const { create, check } = fixture(t);
  const rows = [];
  for (let mask = 1; mask < 15; mask++) {
    rows.push([id + mask, month, ...complete.map((value, index) => (mask & (1 << index)) ? value : null)]);
  }
  create(rows);
  for (const [key] of rows) assert.match(check([key, month], 1), /incomplete/i);
});

test("rejects inconsistent complete results without exposing them", (t) => {
  const { create, check } = fixture(t);
  const [, size, sha] = complete;
  const invalid = Buffer.of(0xff);
  const bad = [
    [1, size, sha, text.replace("alice", "ALICE")],
    [1, size + 1, sha, text], [1, size, sha + "\0", text],
    [0, 0, hash("sha256", ""), ""], [1, 1, hash("sha256", invalid), invalid],
    [-1, size, sha, text], [1.5, size, sha, text],
  ];
  create(bad.map((fields, i) => [id + i, month, ...fields]));
  for (const i of bad.keys()) check([id + i, month], 1);
});

test("a duplicate ID is ambiguous even when only one month matches", (t) => {
  const { create, check } = fixture(t);
  create([[id, month, ...pending], [id, "2026-10", ...complete]], schema.replace(" PRIMARY KEY", ""));
  check([id, month], 1);
});

test("a missing, unreadable or linked database is never replaced", (t) => {
  const { file, create, check } = fixture(t);
  check([id, month], 1);
  writeFileSync(file, "not SQLite");
  check([id, month], 1);
  unlinkSync(file);
  create([[id, month, ...pending]]);
  renameSync(file, file + ".copy");
  symlinkSync(file + ".copy", file);
  check([id, month], 1);
});

test("refuse companion files and closed WAL queues before SQLite can create files", (t) => {
  const { file, create, check } = fixture(t);
  create([[id, month, ...pending]]);
  for (const suffix of ["-journal", "-wal", "-shm"]) {
    writeFileSync(file + suffix, "restored");
    assert.match(check([id, month], 1), /companion/);
    unlinkSync(file + suffix);
  }
  symlinkSync("missing-journal", file + "-journal");
  assert.match(check([id, month], 1), /companion/);
  unlinkSync(file + "-journal");
  const db = new DatabaseSync(file);
  try {
    db.exec("PRAGMA journal_mode = WAL");
  } finally {
    db.close();
  }
  assert.match(check([id, month], 1), /WAL/);
});

test("unexpected arguments fail before opening anything", (t) => {
  const { check } = fixture(t);
  for (const args of [[], [id], [id, month, "file.csv"], ["../bad", month],
    ["n".repeat(65), month], [id, "2026-13"], [id, "2026-1"]]) {
    check(args, 2);
  }
});

test("a lost stdout reply is a failed check that can be repeated", async (t) => {
  const { cwd, script, create, check, snapshot } = fixture(t);
  create([[id, month, ...complete]]);
  const before = snapshot();
  const child = spawn(process.execPath, [script, id, month], {
    cwd, env: {}, stdio: ["ignore", "pipe", "pipe"], timeout: 5_000,
  });
  child.stdout.destroy();
  let error = "";
  child.stderr.setEncoding("utf8").on("data", (chunk) => { error += chunk; });
  const [code] = await once(child, "close");
  assert.equal(code, 1);
  assert.match(error, /not delivered/);
  assert.deepEqual(snapshot(), before);
  check([id, month], "succeeded");
});
