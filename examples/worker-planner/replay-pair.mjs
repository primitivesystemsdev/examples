// Replay only the aggregate produced by --size MS 2 --trial-arrivals 0,0.
import { fstatSync, readSync } from "node:fs";
import { addAbortSignal } from "node:stream";
import { runSizing } from "../../worker-pilot/size.mjs";

const MAX_MS = 86_400_000;
const MAX_BYTES = 512;
const USAGE = "Use node replay-pair.mjs [--mcp] [DEADLINE_MS] < pair.json or node replay-pair.mjs --ask 3< pair.json";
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
  const rows = Buffer.from(`0,${first}\n0,${second}\n`);
  const size = ms => runSizing([String(ms), "2"], [rows]);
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
  if (ask || mcp) args.shift();
  if (args.length > (ask ? 0 : 1) || (args.length && !deadline(args[0]))) return USAGE;
  const pair = await openPair(await readSummary(ask));
  if (!pair) return INVALID;
  const ms = args.length ? deadline(args[0]) : pair.deadlineMs;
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
