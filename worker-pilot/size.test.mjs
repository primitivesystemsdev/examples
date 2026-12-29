import assert from "node:assert/strict";
import { PassThrough, Readable } from "node:stream";
import { test } from "node:test";

import { runSizing } from "./size.mjs";

const MAX_BYTES = 256 * 1024;
const TRACE = "0,45000\n0,30000\n0,18000\n5000,12000\n10000,10000\n10000,15000\n";

const pipe = (...chunks) => Readable.from(chunks.map((chunk) => Buffer.from(chunk)));
const untouchable = new Proxy({}, {
  get() {
    throw new Error("stdin was accessed");
  },
});

test("demo compares slot counts without touching stdin", async () => {
  const result = await runSizing(["45000", "3", "--demo"], untouchable);
  const { comparisons, ...summary } = result;

  assert.deepEqual(summary, {
    count: 6,
    deadlineMs: 45000,
    maxSlots: 3,
    lateEvenWithoutWaiting: 0,
    firstOnTimeSlots: 3,
  });
  assert.deepEqual(
    comparisons.map(({ slots, late, maxWaitMs, maxTotalMs, lastFinishMs }) =>
      [slots, late, maxWaitMs, maxTotalMs, lastFinishMs]),
    [
      [1, 5, 105000, 120000, 130000],
      [2, 4, 47000, 62000, 72000],
      [3, 0, 20000, 45000, 45000],
    ],
  );
  for (const comparison of comparisons) {
    assert.deepEqual(Object.keys(comparison).sort(), [
      "lastFinishMs", "late", "maxTotalMs", "maxWaitMs", "p95TotalMs", "p95WaitMs", "slots",
    ]);
  }
  assert.deepEqual(JSON.parse(JSON.stringify(result)), result);
});

test("piped trace split across chunks matches the demo", async () => {
  const piped = await runSizing(["45000", "3"], pipe(TRACE.slice(0, 11), TRACE.slice(11)));
  assert.deepEqual(piped, await runSizing(["45000", "3", "--demo"], untouchable));
});

test("a run longer than the deadline leaves no on-time slot count", async () => {
  const result = await runSizing(["44999", "4"], pipe(TRACE));
  assert.equal(result.lateEvenWithoutWaiting, 1);
  assert.equal(result.firstOnTimeSlots, null);
});

test("accepts both ends of the argument ranges", async () => {
  const low = await runSizing(["1", "1"], pipe("0,1\n"));
  assert.equal(low.firstOnTimeSlots, 1);
  const high = await runSizing(["86400000", "64"], pipe("0,1\n"));
  assert.deepEqual(high.comparisons.map(({ slots }) => slots), Array.from({ length: 64 }, (_, i) => i + 1));
});

test("rejects invalid arguments before touching stdin", async () => {
  const cases = [
    [[], /^Usage:/],
    [["1000"], /^Usage:/],
    [["1000", "1", "--DEMO"], /^Usage:/],
    [["1000", "1", "--demo", "extra"], /^Usage:/],
    [["--demo", "1000", "1"], /^Usage:/],
    [["0", "1"], /^Deadline must/],
    [["01", "1"], /^Deadline must/],
    [["1e3", "1"], /^Deadline must/],
    [["1000\n", "1"], /^Deadline must/],
    [["86400001", "1"], /^Deadline must/],
    [["1000", "0"], /^Max slots must/],
    [["1000", "+1"], /^Max slots must/],
    [["1000", "65"], /^Max slots must/],
  ];
  for (const [args, message] of cases) {
    await assert.rejects(runSizing(args, untouchable), { message }, JSON.stringify(args));
  }
});

test("refuses a terminal", async () => {
  await assert.rejects(runSizing(["1000", "1"], { isTTY: true }), { message: /^Pipe or redirect/ });
});

test("passes exactly 256 KiB on to the parser", async () => {
  // 65,536 rows fill the byte limit but exceed the parser's row limit.
  const text = "0,1\n".repeat(MAX_BYTES / 4);
  await assert.rejects(runSizing(["1000", "1"], pipe(text)), (error) => {
    assert.doesNotMatch(error.message, /exceeds 256 KiB|Could not read|UTF-8|BOM/);
    return true;
  });
});

test("aborts an open pipe one byte over the limit", { timeout: 5000 }, async () => {
  const input = new PassThrough();
  input.write(Buffer.alloc(MAX_BYTES, "0"));
  input.write("0");
  await assert.rejects(runSizing(["1000", "1"], input), { message: "Trace input exceeds 256 KiB." });
  assert.equal(input.destroyed, true);
});

test("rejects invalid UTF-8 and a leading BOM", async () => {
  await assert.rejects(runSizing(["1000", "1"], pipe([0x30, 0x2c, 0xff])), {
    message: "Trace input must be valid UTF-8.",
  });
  await assert.rejects(runSizing(["1000", "1"], pipe("\uFEFF0,1\n")), {
    message: "Trace input must not start with a BOM.",
  });
});

test("errors do not expose trace data or stream details", async () => {
  await assert.rejects(runSizing(["1000", "1"], pipe("private-value,1\n")), (error) => {
    assert.doesNotMatch(error.message, /private-value/);
    return true;
  });
  const broken = new Readable({
    read() {
      this.destroy(new Error("private-value"));
    },
  });
  await assert.rejects(runSizing(["1000", "1"], broken), {
    message: "Could not read trace bytes from stdin.",
  });
});

const BAD_RECORD = "Each trial must be one complete successful timed --try-function record on its own line.";
const BAD_COUNT = "Provide exactly one trial record per arrival.";
const trial = (calculationMs, result = { ok: true }) => JSON.stringify({
  mode: "temporary", id: "try-1", before: "pending", after: "succeeded",
  result, queue: { pending: 0, completed: 1 }, calculationMs,
}) + "\n";
const sizeTrials = (deadline, arrivals, input) =>
  runSizing([deadline, "2", "--trial-arrivals", arrivals], input);

test("trials show when two 4000 ms reports fit", async () => {
  const reports = trial(4000).repeat(2);
  const together = await sizeTrials("4000", "0,0", pipe(reports));
  assert.equal(together.firstOnTimeSlots, 2);
  assert.equal((await sizeTrials("4000", "0,4000", pipe(reports))).firstOnTimeSlots, 1);
  const tooShort = await sizeTrials("3999", "0,4000", pipe(reports));
  assert.equal(tooShort.firstOnTimeSlots, null);
  assert.equal(tooShort.lateEvenWithoutWaiting, 2);
});

test("trials round up and return only the CSV aggregates and a marker", async () => {
  const input = pipe(trial(0, "private-value") + trial(0.2) + trial(4000.1));
  const { basis, ...summary } = await sizeTrials("5000", "0,0,10000", input);
  assert.equal(basis, "modeled arrivals, calculation time only");
  assert.deepEqual(summary, await runSizing(["5000", "2"], pipe("0,1\n0,1\n10000,4001\n")));
});

test("trials accept Unicode split at every byte", async () => {
  const bytes = Buffer.from(trial(4000, { name: "é🚀\uFEFF" }).repeat(2));
  const result = await sizeTrials("4000", "0,0", pipe(...Array.from(bytes, (byte) => [byte])));
  assert.equal(result.firstOnTimeSlots, 2);
});

test("trials accept the count, offset, time and result limits", async () => {
  const arrivals = [...Array(127).fill(0), 86400000].join(",");
  assert.equal((await sizeTrials("1000", arrivals, pipe(trial(1).repeat(128)))).count, 128);
  const largest = trial(86400000, "a".repeat(MAX_BYTES - 2));
  assert.equal((await sizeTrials("86400000", "0", pipe(largest))).firstOnTimeSlots, 1);
});

test("rejects invalid trial arguments before touching stdin", async () => {
  const lists = [
    "", "private-value", "-1", "01", "1.5", "0,", "0, 1", "5,4", "86400001", Array(129).fill(0).join(","),
  ];
  for (const list of lists) {
    await assert.rejects(sizeTrials("1000", list, untouchable), {
      message: "Trial arrivals must be 1 to 128 ordered, comma-separated integers from 0 to 86400000 ms.",
    }, list);
  }
  for (const args of [["1000", "1", "--trial-arrivals"], ["1000", "1", "--trial-arrivals", "0", "extra"]]) {
    await assert.rejects(runSizing(args, untouchable), { message: /^Usage:/ });
  }
});

test("rejects invalid trial records with a fixed error", async () => {
  const valid = trial(1);
  const invalidUtf8 = Buffer.from(trial(1, "X"));
  invalidUtf8[invalidUtf8.indexOf("X")] = 0xff;
  const cases = {
    "no newline": valid.trimEnd(),
    truncated: valid.slice(0, 40),
    blank: "\n",
    multiline: JSON.stringify(JSON.parse(valid), null, 2) + "\n",
    BOM: "\uFEFF" + valid,
    "invalid UTF-8": invalidUtf8,
    "escaped duplicate key": valid.replace('"calculationMs"', '"calculation\\u004ds":9,"calculationMs"'),
    "duplicate key in result": valid.replace('"ok":true', '"ok":false,"ok":true'),
    "nested-only timing": trial(undefined, { calculationMs: 1 }),
    "missing result": valid.replace('"result":{"ok":true},', ""),
    "extra key": valid.replace("{", '{"note":"private-value",'),
    failed: valid.replace("succeeded", "failed"),
    "wrong queue": valid.replace('"completed":1', '"completed":0'),
    "negative time": trial(-1),
    "time over the limit": trial(86400000.5),
    "string time": trial("1"),
    "result over the limit": trial(1, "a".repeat(MAX_BYTES - 1)),
  };
  for (const [name, input] of Object.entries(cases)) {
    await assert.rejects(sizeTrials("1000", "0", pipe(input)), { message: BAD_RECORD }, name);
  }
});

test("rejects a record count that differs from the arrivals", async () => {
  for (const input of ["", trial(1), trial(1).repeat(3), trial(1).repeat(2) + "\n"]) {
    await assert.rejects(sizeTrials("1000", "0,0", pipe(input)), { message: BAD_COUNT });
  }
});

test("aborts an open pipe on an oversized trial record", { timeout: 5000 }, async () => {
  const input = new PassThrough();
  input.write(Buffer.alloc(MAX_BYTES + 256, "x"));
  input.write("x");
  await assert.rejects(sizeTrials("1000", "0", input), { message: "A trial record exceeds the size limit." });
  assert.equal(input.destroyed, true);
});

test("hides trial stream errors", async () => {
  const broken = Readable.from((async function* () {
    yield Buffer.from(trial(1));
    throw new Error("private-value");
  })());
  await assert.rejects(sizeTrials("1000", "0", broken), { message: "Could not read trial bytes from stdin." });
});
