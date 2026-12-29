// Summarize saved measure-pair output, one JSON object per line. This only reads
// stdin. It cannot tell whether the rows share a sample, code revision or machine.
import { isUtf8 } from "node:buffer";

const MAX_INPUT_BYTES = 256 * 1024;
const MAX_ROWS = 1000;
const MAX_DEADLINE_MS = 120_000; // The limit in measure-pair.mjs.
const FIELDS = ["deadlineMs", "elapsedMs", "resultsAgree", "bothMetDeadline", "modeledTwoSlotMisses"];

async function readLines() {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of process.stdin) {
    bytes += chunk.length;
    if (bytes > MAX_INPUT_BYTES) throw new Error("Input too large");
    chunks.push(chunk);
  }
  const input = Buffer.concat(chunks);
  if (!isUtf8(input)) throw new Error("Invalid UTF-8");
  const lines = input.toString("utf8").split("\n");
  if (lines.at(-1) === "") lines.pop(); // The final LF is optional.
  if (lines.length < 2 || lines.length > MAX_ROWS) throw new Error("Invalid row count");
  return lines;
}

function integerBetween(value, min, max) {
  return Number.isSafeInteger(value) && value >= min && value <= max;
}

function validRow(row) {
  return Object.keys(row).length === FIELDS.length &&
    FIELDS.every((name) => Object.hasOwn(row, name)) &&
    integerBetween(row.deadlineMs, 1, MAX_DEADLINE_MS) &&
    // measure-pair rounds a positive time up, so it never prints zero.
    integerBetween(row.elapsedMs, 1, Number.MAX_SAFE_INTEGER) &&
    integerBetween(row.modeledTwoSlotMisses, 0, 2) &&
    row.resultsAgree === true && // A mismatch prints no row.
    row.bothMetDeadline === (row.elapsedMs <= row.deadlineMs) &&
    // Elapsed time includes the calculation, so a late calculation means a late pair.
    (row.modeledTwoSlotMisses === 0 || !row.bothMetDeadline);
}

let problem = "Usage: node worker-pilot/check-pairs.mjs < runs.ndjson";
try {
  if (process.argv.length !== 2 || process.stdin.isTTY) throw new Error("Invalid usage");

  problem = "Could not load the input checker. Check the examples checkout.";
  const { parseJobInput } = await import("../examples/check-job-input.mjs");

  problem = "Use 2 to 1000 unedited measure-pair rows with the same deadline, up to 256 KiB.";
  // parseJobInput also rejects duplicate fields, which JSON.parse would hide.
  const rows = (await readLines()).map((line) => parseJobInput(Buffer.from(line)));
  if (!rows.every(validRow)) throw new Error("Invalid row");
  const { deadlineMs } = rows[0];
  if (rows.some((row) => row.deadlineMs !== deadlineMs)) throw new Error("Mixed deadlines");

  const missed = rows.filter((row) => !row.bothMetDeadline);
  console.log(JSON.stringify({
    pairs: rows.length,
    deadlineMs,
    slowestElapsedMs: Math.max(...rows.map((row) => row.elapsedMs)),
    missedDeadline: missed.length,
    missedWithZeroModeledLate: missed.filter((row) => row.modeledTwoSlotMisses === 0).length,
  }));
} catch {
  // Drop the original error. It may contain input or a path.
  console.error(problem);
  process.exitCode = 1;
}
