// This prints every timing. Keep the output private.
import { parseTrace, replay } from "./replay.mjs";
import { scheduleCsv } from "./schedule-csv.mjs";

const usage = "Usage: node schedule.mjs DEADLINE_MS SLOTS < timings.csv (1–86400000 ms, 1–64 slots)";

async function readRows() {
  const limit = 256 * 1024;
  const chunks = [];
  let size = 0;
  try {
    for await (const chunk of process.stdin) {
      size += chunk.length;
      if (size > limit) break;
      chunks.push(chunk);
    }
  } catch {
    throw new Error("Could not read timings from stdin.");
  }
  if (size > limit) throw new Error("Trace exceeds 256 KiB.");
  // Only ASCII digits, commas and line endings pass the shared parser.
  return parseTrace(Buffer.concat(chunks).toString("utf8"));
}

async function run(args) {
  const [deadlineMs, slots] = args.map(Number);
  if (args.length !== 2 || args.some(arg => !/^[1-9][0-9]*$/.test(arg)) ||
      deadlineMs > 86_400_000 || slots > 64 || process.stdin.isTTY) {
    throw new Error(usage);
  }

  const rows = await readRows();
  const { schedule } = replay(rows, { slots, deadlineMs });
  return scheduleCsv(rows, schedule, deadlineMs);
}

if (import.meta.main) {
  process.stdout.on("error", () => {
    console.error("Could not write the complete schedule.");
    process.exitCode = 1;
  });
  try {
    process.stdout.write(await run(process.argv.slice(2)));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
