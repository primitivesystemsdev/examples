// Replay only the aggregate produced by --size MS 2 --trial-arrivals 0,0.
import { fstatSync, readSync } from "node:fs";
import { addAbortSignal } from "node:stream";
import { runSizing } from "../../worker-pilot/size.mjs";

const MAX_MS = 86_400_000;
const MAX_BYTES = 512;
const USAGE = "Use node replay-pair.mjs [--mcp] [DEADLINE_MS] < pair.json or node replay-pair.mjs --ask 3< pair.json";
const SPACING_USAGE = "Use node replay-pair.mjs --spacing [DEADLINE_MS] < pair.json without --mcp or --ask";
const INVALID = "Use only the unchanged output of --size MS 2 --trial-arrivals 0,0. Keep raw trial results private.";
const valid = n => Number.isInteger(n) && n >= 1 && n <= MAX_MS;
const deadline = text => /^[1-9][0-9]{0,7}$/.test(text) && valid(Number(text)) ? Number(text) : null;

async function readSummary(ask) {
  // In interactive mode keep stdin for new deadlines. FD 3 must be a small regular file.
  if (ask) {
    const file = fstatSync(3);
    if (!file.isFile() || file.size > MAX_BYTES) return;
    const bytes = Buffer.alloc(MAX_BYTES + 1);
    const n = readSync(3, bytes);
    if (n === file.size) return bytes.subarray(0, n);
    return;
  }
  if (process.stdin.isTTY) return;
  const chunks = [];
  let size = 0;
  for await (const chunk of addAbortSignal(AbortSignal.timeout(10_000), process.stdin)) {
    size += chunk.length;
    if (size > MAX_BYTES) return;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function openPair(bytes) {
  if (!bytes?.length) return;
  const text = bytes.toString("utf8");
  const { deadlineMs, comparisons } = JSON.parse(text);
  // With both arrivals at zero the second job waits for exactly the first.
  // A later arrival makes lastFinishMs exceed maxTotalMs in the one-slot row.
  const first = comparisons[0].maxWaitMs;
  const second = comparisons[0].lastFinishMs - first;
  if (![deadlineMs, first, second].every(valid)) return;
  const size = (ms, gap = 0) =>
    runSizing([String(ms), "2"], [Buffer.from(`0,${first}\n${gap},${second}\n`)]);
  // Require exact CLI bytes, including order, all statistics and the final LF.
  const expected = { basis: "modeled arrivals, calculation time only", ...await size(deadlineMs) };
  if (text !== JSON.stringify(expected) + "\n") return;
  return { first, second, deadlineMs, size };
}

async function compare(pair, ms) {
  const { comparisons, firstOnTimeSlots } = await pair.size(ms);
  const [one, two] = comparisons;
  const answer = firstOnTimeSlots === 1 ? "One worker fits." :
    firstOnTimeSlots === 2 ? "Two workers needed." : "Run time alone is too long.";
  console.log(`${ms} ms. ${answer} Late reports with one worker ${one.late}/2, with two ${two.late}/2.`);
}

async function showSpacing({ first, second, size }, ms) {
  const tooLong = [first, second].filter(runMs => runMs > ms).length;
  // The second report waits max(0, first - gap), then runs. Both must fit in ms.
  const gap = tooLong ? 0 : Math.max(0, first + second - ms);
  const at = await size(ms, gap);
  const before = gap ? await size(ms, gap - 1) : null;
  if (at.lateEvenWithoutWaiting !== tooLong || at.firstOnTimeSlots !== (tooLong ? null : 1) ||
      (before && before.firstOnTimeSlots !== 2)) {
    return "Spacing check failed. No gap reported.";
  }

  console.log(`Rounded calculation times ${first} then ${second} ms. Each report has ${ms} ms from its own arrival.`);
  if (tooLong) {
    const which = tooLong === 2 ? "Both reports need" : `The ${first > ms ? "first" : "second"} report needs`;
    console.log(`No gap works. ${which} a shorter calculation even with a dedicated worker.`);
  } else {
    if (gap) {
      console.log(`Minimum gap ${gap} ms between arrivals for one worker. At ${gap - 1} ms the second report is late.`);
    } else {
      console.log("Minimum gap 0 ms. One worker fits both even if they arrive together.");
    }
    const wait = first - gap;
    console.log(`The second report waits ${wait} ms and runs for ${second} ms. Total time from arrival ${wait + second} ms.`);
  }
  console.log("This estimate covers two reports. It assumes an idle worker, arrival order and repeatable times.");
  console.log("Excludes startup, saving, retries and contention.");
}

async function askDeadlines(pair) {
  const prompt = () => process.stdout.write("New deadline in ms (1–86400000), or Enter to stop > ");
  prompt();
  let line = "";
  for await (const chunk of process.stdin) {
    for (const byte of chunk) {
      if (byte === 10) {
        if (!line) return;
        const ms = deadline(line);
        if (!ms) return false;
        await compare(pair, ms);
        prompt();
        line = "";
      } else if (byte < 48 || byte > 57 || line.length === 8) {
        return false;
      } else {
        line += String.fromCharCode(byte);
      }
    }
  }
  if (line) return false;
}

async function main(args) {
  const ask = args[0] === "--ask";
  const mcp = args[0] === "--mcp";
  const spacing = args[0] === "--spacing";
  const usage = args.includes("--spacing") ? SPACING_USAGE : USAGE;
  if (ask || mcp || spacing) args.shift();
  if (args.length > (ask ? 0 : 1) || (args.length && !deadline(args[0]))) return usage;
  const pair = await openPair(await readSummary(ask));
  if (!pair) return INVALID;
  const ms = args.length ? deadline(args[0]) : pair.deadlineMs;
  if (spacing) return showSpacing(pair, ms);
  const { first, second } = pair;
  if (mcp) {
    const jobs = [first, second].map(runMs => ({ arrivalMs: 0, runMs }));
    console.log(JSON.stringify({ source: "timings", deadlineMs: ms, maxWorkers: 2, jobs }));
    return;
  }
  const sum = first + second;
  const limit = sum > MAX_MS ? " (above the planner limit)" : "";
  console.log(`Two arrivals at 0 ms. Rounded calculation times ${first} and ${second} ms.`);
  console.log(`One worker needs at least ${sum} ms${limit}. Two need ${Math.max(first, second)} ms.`);
  console.log("Estimate only. Excludes startup, saving, retries and contention.");
  await compare(pair, ms);
  if (ask && await askDeadlines(pair) === false) return "Enter only a whole deadline from 1 to 86400000 ms.";
}

for (const stream of [process.stdout, process.stderr]) {
  stream.on("error", () => { process.exitCode = 1; process.stdin.destroy(); });
}
const error = await main(process.argv.slice(2)).catch(() => INVALID);
if (error) {
  console.error(error);
  process.exitCode = 1;
}
