// Node 24+. Check the unmodified tutorial CSV before you send it. You need only
// this script and the CSV. It opens the CSV read-only and writes no files.
import { createHash } from "node:crypto";
import { closeSync, constants, fstatSync, openSync, readSync } from "node:fs";

const rowCount = 100_000;
const maxBytes = 2_377_880; // Every month's report has exactly this size.

function readReport(path) {
  // Without O_NONBLOCK, opening a named pipe could wait forever. Windows lacks it.
  const fd = openSync(path, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0));
  try {
    if (!fstatSync(fd).isFile()) throw Error("Not a regular file.");
    const buffer = Buffer.alloc(maxBytes + 1); // The spare byte reveals extra data.
    let length = 0;
    while (length < buffer.length) {
      const count = readSync(fd, buffer, length, buffer.length - length, null);
      if (count === 0) break;
      length += count;
    }
    return buffer.subarray(0, length);
  } finally {
    closeSync(fd);
  }
}

function checkReport(bytes, month) {
  const text = bytes.toString("latin1"); // One character per byte.
  let offset = 0;

  function expectLine(number, expected) {
    if (text.startsWith(expected, offset)) {
      offset += expected.length;
      return;
    }
    // Report where the bytes differ, never what they contain.
    let column = 0;
    while (text[offset + column] === expected[column]) column++;
    const problem = offset + column === text.length ? "File ends early" : "Unexpected byte";
    throw Error(`${problem} at line ${number}, column ${column + 1}. Check the month and download.`);
  }

  expectLine(1, "account,month,row,total_cents\n");
  let cents = 0;
  let totalCents = 0;
  for (let row = 0; row < rowCount; row++) {
    expectLine(row + 2, `alice,${month},${row},${cents}\n`);
    totalCents += cents; // The file's value, now that the line matched.
    cents = (cents + 17) % 997; // Each row adds 17 cents and wraps at 997.
  }
  if (offset !== text.length) throw Error(`Extra data after line ${rowCount + 1}.`);

  const sha256 = createHash("sha256").update(bytes).digest("hex");
  return { month, rows: rowCount, totalCents, bytes: bytes.length, sha256 };
}

const [month, path, ...extra] = process.argv.slice(2);
if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !path || extra.length) {
  console.error("Usage: node read-back.mjs YYYY-MM FILE");
  process.exitCode = 2;
} else {
  try {
    process.stdout.write(JSON.stringify(checkReport(readReport(path), month)) + "\n");
  } catch (error) {
    console.error(`Failed: ${error.message}`);
    process.exitCode = 1;
  }
}
