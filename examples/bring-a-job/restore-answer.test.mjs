// Offline. Runs the real CLI against synthetic ledgers in temporary directories.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { hash } from "node:crypto";
import {
  chmodSync, linkSync, lstatSync, mkdtempSync, readdirSync, readFileSync,
  realpathSync, rmSync, symlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./restore-answer.mjs", import.meta.url));
const bytes = "[50, 75, 125]\n";
const sample = '{"count":3,"total":250}';
const restored = '{"mode":"local","status":"restored","hostedResult":"unverified"}\n';
const refusal = "Could not restore the saved answer. Keep the original records. Do not submit again.\n";
const digest = value => hash("sha256", JSON.stringify(value));

function temporary(t) {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), "restore-answer-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

// planChanges are hashed into a consistent ledger. edit changes the row afterwards.
function records(t, { reviewed = sample, planChanges = {}, edit = row => row } = {}) {
  const dir = temporary(t);
  writeFileSync(join(dir, "input.json"), bytes);
  const plan = {
    owner: "uid-" + process.getuid(),
    id: "demo-1",
    scope: {
      baseUrl: "https://primitivesystems.dev", environment: "development", backend: "aws",
      workspaceId: "ws_" + "1".repeat(32), projectId: "prj_" + "2".repeat(32),
      versionId: "ver_" + "3".repeat(32), digest: "4".repeat(64), name: "measure",
      timeoutSeconds: 30, maxAttempts: 1, reservedSeconds: 90, maxCreditMicroUsd: 9000,
    },
    key: "00000000-0000-4000-8000-000000000000",
    inputSha256: hash("sha256", bytes),
    resultSha256: hash("sha256", reviewed),
    ...planChanges,
  };
  const reviewSha256 = digest(plan);
  const runId = "run_" + "5".repeat(32);
  const createdAt = "2026-01-02T03:04:05.000Z";
  const binding = digest([reviewSha256, runId, createdAt]);
  const row = edit({ status: "accepted", plan, reviewSha256, runId, createdAt, binding });

  const file = join(dir, "trial.sqlite");
  writeFileSync(file, "", { flag: "wx", mode: 0o600 });
  const db = new DatabaseSync(file);
  db.exec("CREATE TABLE trial (slot INTEGER PRIMARY KEY CHECK(slot=1), body TEXT NOT NULL) STRICT");
  db.prepare("INSERT INTO trial VALUES (1, ?)").run(JSON.stringify(row));
  db.close();
  return dir;
}

function restore(args, input, env = {}) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [script, ...args], {
    input, env: { NODE_NO_WARNINGS: "1", ...env }, encoding: "utf8", timeout: 30_000,
  });
  return { status, stdout, stderr };
}

function accepts(dir, input, expected, env) {
  const ledger = readFileSync(join(dir, "trial.sqlite"));
  assert.deepEqual(restore([dir, join(dir, "input.json")], input, env), { status: 0, stdout: restored, stderr: "" });
  assert.equal(readFileSync(join(dir, "result.json"), "utf8"), expected);
  assert.equal(lstatSync(join(dir, "result.json")).mode & 0o777, 0o600);
  assert.deepEqual(readdirSync(dir).sort(), ["input.json", "result.json", "trial.sqlite"]);
  assert.deepEqual(readFileSync(join(dir, "trial.sqlite")), ledger);
}

// The exact output also proves that nothing private is echoed.
function refuses(dir, input = sample, { args = [dir, join(dir, "input.json")], env } = {}) {
  const names = readdirSync(dir);
  const ledger = readFileSync(join(dir, "trial.sqlite"));
  assert.deepEqual(restore(args, input, env), { status: 1, stdout: "", stderr: refusal });
  assert.deepEqual(readdirSync(dir), names);
  assert.deepEqual(readFileSync(join(dir, "trial.sqlite")), ledger);
}

test("restores the reviewed answer with or without one final LF", t => {
  const largest = JSON.stringify("x".repeat(65534));
  for (const reviewed of [sample, "[1,2]", '"é"', "0", "false", largest]) {
    accepts(records(t, { reviewed }), reviewed + "\n", reviewed);
  }
  accepts(records(t), sample, sample);
});

test("refuses a repeat and any existing name", t => {
  const dir = records(t);
  accepts(dir, sample, sample);
  refuses(dir);
  assert.equal(readFileSync(join(dir, "result.json"), "utf8"), sample);

  const other = records(t);
  writeFileSync(join(other, "result.json"), "keep");
  refuses(other);
  assert.equal(readFileSync(join(other, "result.json"), "utf8"), "keep");

  const linked = records(t);
  symlinkSync("missing.json", join(linked, "result.json"));
  refuses(linked);
});

test("requires the exact reviewed input even when a different request got the same answer", t => {
  const dir = records(t);
  const path = join(dir, "input.json");
  const alias = join(temporary(t), "alias");
  symlinkSync(path, alias);
  refuses(dir, sample, { args: [dir, alias] });
  for (const changed of [bytes.trim(), "[75, 50, 125]", " ".repeat(262145)]) {
    writeFileSync(path, changed);
    refuses(dir);
  }
  rmSync(path);
  refuses(dir);
});

test("refuses a mismatched answer", t => {
  const dir = records(t);
  for (const input of ["", "\n", '{"count":3', '{"count":3,"total":251}', '{"count": 3, "total": 250}',
    sample + "\n\n", sample + "\r\n", "x".repeat(200_000)]) {
    refuses(dir, input);
  }
});

test("refuses unusable JSON even when its digest matches", t => {
  const tooLarge = JSON.stringify("x".repeat(65535));
  for (const reviewed of ["null", "{bad", "[1, 2]", '{"artifactId":"file"}', tooLarge]) {
    refuses(records(t, { reviewed }), reviewed);
  }
});

test("refuses other states and broken bindings", t => {
  const unaccepted = (status, extra) => ({ plan, reviewSha256 }) => ({ status, plan, reviewSha256, ...extra });
  const otherRun = "run_" + "6".repeat(32);
  for (const edit of [
    unaccepted("prepared"),
    unaccepted("unknown"),
    unaccepted("unknown", { reconcileId: otherRun }),
    row => ({ ...row, status: "unknown" }),
    row => ({ ...row, runId: otherRun }),
    row => ({ ...row, createdAt: "2026-01-02T03:04:06.000Z" }),
    row => ({ ...row, plan: { ...row.plan, id: "demo-2" } }),
    row => ({ ...row, plan: { ...row.plan, resultSha256: "7".repeat(64) } }),
  ]) {
    refuses(records(t, { edit }));
  }
  refuses(records(t, { planChanges: { owner: "uid-other" } }));
  refuses(records(t, { planChanges: { id: "../demo-1" } }));
});

test("refuses shared, linked or unsettled records", t => {
  const openFolder = records(t);
  chmodSync(openFolder, 0o755);
  refuses(openFolder);

  const openLedger = records(t);
  chmodSync(join(openLedger, "trial.sqlite"), 0o644);
  refuses(openLedger);

  const hardLinked = records(t);
  linkSync(join(hardLinked, "trial.sqlite"), join(hardLinked, "copy.sqlite"));
  refuses(hardLinked);

  const target = records(t);
  const alias = join(temporary(t), "alias");
  symlinkSync(target, alias);
  refuses(target, sample, { args: [alias, join(target, "input.json")] });

  for (const suffix of ["-journal", "-wal", "-shm"]) {
    const dir = records(t);
    writeFileSync(join(dir, "trial.sqlite" + suffix), "", { mode: 0o600 });
    refuses(dir);
  }

  const wal = records(t);
  const db = new DatabaseSync(join(wal, "trial.sqlite"));
  db.exec("PRAGMA journal_mode=WAL");
  db.close();
  refuses(wal);
});

test("refuses a key, another target or extra arguments", t => {
  const dir = records(t);
  for (const env of [{ JOBS_API_KEY: "synthetic" }, { JOBS_API_KEY: "" },
    { JOBS_PROJECT_ID: "prj_" + "9".repeat(32) }, { JOBS_ENVIRONMENT: "production" }]) {
    refuses(dir, sample, { env });
  }
  for (const args of [[], ["--help"], [dir], [dir, join(dir, "input.json"), "extra"]]) refuses(dir, sample, { args });
  accepts(dir, sample, sample, {
    JOBS_WORKSPACE_ID: "ws_" + "1".repeat(32), JOBS_PROJECT_ID: "prj_" + "2".repeat(32),
  });
});
