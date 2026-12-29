import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { buildCsv } from "./worker.mjs";

const month = "2026-11";
const csv = buildCsv(month);

// Each directory starts with only a copy of the script, as on another machine.
function setup(t) {
  const dir = mkdtempSync(join(tmpdir(), "read-back-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  copyFileSync(new URL("./read-back.mjs", import.meta.url), join(dir, "read-back.mjs"));
  return dir;
}

function run(dir, ...args) {
  const { status, stdout, stderr } = spawnSync(process.execPath, ["read-back.mjs", ...args], {
    cwd: dir, encoding: "utf8", timeout: 30_000,
  });
  return { status, stdout, stderr };
}

test("accepts the real report and leaves it alone", (t) => {
  const dir = setup(t);
  const file = join(dir, "november.csv");
  writeFileSync(file, csv);
  const result = run(dir, month, "november.csv");
  assert.equal(result.stderr, "");
  assert.equal(result.status, 0);
  assert.deepEqual(JSON.parse(result.stdout), {
    month,
    rows: 100_000,
    totalCents: 49_796_904,
    bytes: 2_377_880,
    sha256: "0521686ea4ff8ff6890666933705c377ba11b5cbc4a9bc39f91a015d6b43b10e",
  });
  assert.ok(readFileSync(file).equals(Buffer.from(csv)));
  assert.deepEqual(readdirSync(dir).sort(), ["november.csv", "read-back.mjs"]);
});

const at = (problem, line, column) =>
  `${problem} at line ${line}, column ${column}. Check the month and download.`;
const rejected = [
  ["changed digit", csv.slice(0, -2) + "9\n", at("Unexpected byte", 100_001, 22)],
  ["wrong month", csv, at("Unexpected byte", 2, 13), "2026-12"],
  ["reordered rows", csv.replace(
    `alice,${month},1,17\nalice,${month},2,34\n`,
    `alice,${month},2,34\nalice,${month},1,17\n`,
  ), at("Unexpected byte", 3, 15)],
  ["changed header", "A" + csv.slice(1), at("Unexpected byte", 1, 1)],
  ["CRLF endings", csv.replaceAll("\n", "\r\n"), at("Unexpected byte", 1, 30)],
  ["missing last LF", csv.slice(0, -1), at("File ends early", 100_001, 23)],
  ["truncated file", csv.slice(0, 40), at("File ends early", 2, 11)],
  ["empty file", "", at("File ends early", 1, 1)],
  ["extra data", csv + "PRIVATE", "Extra data after line 100001."],
];

for (const [name, content, message, expectedMonth = month] of rejected) {
  test(`rejects ${name} without echoing it`, (t) => {
    const dir = setup(t);
    writeFileSync(join(dir, "report.csv"), content);
    // An exact match also proves that no file contents were printed.
    assert.deepEqual(run(dir, expectedMonth, "report.csv"), {
      status: 1, stdout: "", stderr: `Failed: ${message}\n`,
    });
  });
}

test("rejects a directory and a named pipe", { skip: process.platform === "win32" }, (t) => {
  const dir = setup(t);
  execFileSync("mkfifo", [join(dir, "pipe")]);
  for (const path of [".", "pipe"]) {
    assert.deepEqual(run(dir, month, path), {
      status: 1, stdout: "", stderr: "Failed: Not a regular file.\n",
    });
  }
});

test("rejects bad arguments", (t) => {
  const dir = setup(t);
  for (const args of [[], [month], ["2026-13", "report.csv"], [month, "report.csv", "extra"]]) {
    const result = run(dir, ...args);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /^Usage: /);
  }
});
