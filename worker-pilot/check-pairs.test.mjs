import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import test from "node:test";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("./check-pairs.mjs", import.meta.url));
const maxBytes = 256 * 1024;
const invalid = {
  status: 1,
  stdout: "",
  stderr: "Use 2 to 1000 unedited measure-pair rows with the same deadline, up to 256 KiB.\n",
};

// The default pair finishes exactly on its deadline.
function row(changes) {
  return JSON.stringify({
    deadlineMs: 100, elapsedMs: 100, resultsAgree: true, bothMetDeadline: true, modeledTwoSlotMisses: 0, ...changes,
  });
}

const good = row();
const late = { elapsedMs: 101, bothMetDeadline: false };

function check(input, args = []) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [cli, ...args], {
    env: {}, input, encoding: "utf8", timeout: 30000,
  });
  return { status, stdout, stderr };
}

function assertSummary(input, summary) {
  assert.deepEqual(check(input), { status: 0, stdout: `${JSON.stringify(summary)}\n`, stderr: "" });
}

test("counts missed deadlines and those the model called on time", () => {
  const rows = [
    row({ elapsedMs: 388, bothMetDeadline: false }),
    good,
    row(late),
    row({ elapsedMs: 250, bothMetDeadline: false, modeledTwoSlotMisses: 2 }),
  ];
  assertSummary(`${rows.join("\n")}\n`, {
    pairs: 4, deadlineMs: 100, slowestElapsedMs: 388, missedDeadline: 3, missedWithZeroModeledLate: 2,
  });
});

test("accepts exact equality, CRLF and no final newline", () => {
  assertSummary(`${good}\r\n${good}`, {
    pairs: 2, deadlineMs: 100, slowestElapsedMs: 100, missedDeadline: 0, missedWithZeroModeledLate: 0,
  });
});

test("accepts the smallest and largest values", () => {
  const smallest = row({ deadlineMs: 1, elapsedMs: 1 });
  assertSummary(`${smallest}\n${smallest}\n`, {
    pairs: 2, deadlineMs: 1, slowestElapsedMs: 1, missedDeadline: 0, missedWithZeroModeledLate: 0,
  });
  const largest = row({
    deadlineMs: 120000, elapsedMs: Number.MAX_SAFE_INTEGER, bothMetDeadline: false, modeledTwoSlotMisses: 1,
  });
  assertSummary(`${largest}\n${largest}\n`, {
    pairs: 2, deadlineMs: 120000, slowestElapsedMs: Number.MAX_SAFE_INTEGER, missedDeadline: 2, missedWithZeroModeledLate: 0,
  });
});

test("rejects invalid rows without echoing them", () => {
  const badRows = [
    // Shape
    "null", "[]", "{}", '{"synthetic-private-value"',
    row({ resultsAgree: undefined }),
    row({ note: "synthetic-private-value" }),
    row({ resultsAgree: undefined, note: true }),
    good.replace("{", '{"\\u0064eadlineMs":100,'), // Duplicate after decoding.
    // Integers
    row({ deadlineMs: 0, elapsedMs: 1, bothMetDeadline: false }),
    row({ deadlineMs: 120001 }),
    row({ deadlineMs: "100" }),
    ...[-1, 0, 1.5, "100", null].map((elapsedMs) => row({ elapsedMs })),
    row({ elapsedMs: Number.MAX_SAFE_INTEGER + 1, bothMetDeadline: false }),
    ...[-1, 0.5, 3, "0", false].map((modeledTwoSlotMisses) => row({ ...late, modeledTwoSlotMisses })),
    // Booleans and consistency
    row({ resultsAgree: false }),
    row({ resultsAgree: 1 }),
    row({ bothMetDeadline: "true" }),
    row({ bothMetDeadline: false }),
    row({ elapsedMs: 101 }),
    row({ modeledTwoSlotMisses: 1 }),
  ];
  // Repeat each row so a mixed deadline cannot hide a missing check.
  for (const bad of badRows) assert.deepEqual(check(`${bad}\n${bad}\n`), invalid, bad);
});

test("rejects bad framing, encoding, mixed deadlines and arguments", () => {
  for (const input of [
    "", good, `${good}\n`, `${good}\n\n${good}\n`, `${good}\n${good}\n\n`, `${good}${good}\n${good}\n`,
    `\uFEFF${good}\n${good}\n`,
    Buffer.concat([Buffer.from(`${good}\n${good}\n`), Buffer.from([0xff])]),
    `${good}\n${row({ deadlineMs: 101 })}\n`,
  ]) assert.deepEqual(check(input), invalid);
  assert.deepEqual(check(`${good}\n${good}\n`, ["synthetic-private-value"]), {
    status: 1, stdout: "", stderr: "Usage: node worker-pilot/check-pairs.mjs < runs.ndjson\n",
  });
});

test("enforces the row and byte limits", () => {
  const summary = { deadlineMs: 100, slowestElapsedMs: 100, missedDeadline: 0, missedWithZeroModeledLate: 0 };
  assertSummary(`${good}\n`.repeat(1000), { pairs: 1000, ...summary });
  assert.deepEqual(check(`${good}\n`.repeat(1001)), invalid);
  assertSummary(`${good}\n${good}`.padEnd(maxBytes), { pairs: 2, ...summary });
});

test("stops at the byte limit while the input is still open", async () => {
  const child = spawn(process.execPath, [cli], { env: {}, timeout: 30000 });
  let stdout = "";
  let stderr = "";
  child.stdout.on("data", (chunk) => { stdout += chunk; });
  child.stderr.on("data", (chunk) => { stderr += chunk; });
  child.stdin.on("error", () => {}); // The CLI may close the pipe first.
  child.stdin.write(`${good}\n${good}`.padEnd(maxBytes + 1));
  const [status] = await once(child, "close");
  assert.deepEqual({ status, stdout, stderr }, invalid);
});
