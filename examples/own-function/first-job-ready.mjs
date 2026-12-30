// Check one saved request without submitting or running it.
// Keep this file beside your own trusted, generated first-job/ directory.
//
//   node first-job-ready.mjs ID < original.json
//
// Prints one word and exits with its code from the table below.
import { addAbortSignal } from "node:stream";

const exitCodes = { succeeded: 0, unknown: 1, pending: 2, conflict: 3 };
const maxBytes = 262144; // The limit in first-job/client.mjs.
const safeId = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

async function readInput() {
  if (process.stdin.isTTY) return;
  // Give up if a pipe never closes. A redirected file ends at once.
  addAbortSignal(AbortSignal.timeout(10_000), process.stdin);
  const chunks = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.length;
    if (size > maxBytes) return;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, size);
}

async function check(args) {
  try {
    if (args.length !== 1 || !safeId.test(args[0])) return "unknown";
    const input = await readInput();
    if (!input) return "unknown";
    const client = new URL("./first-job/client.mjs", import.meta.url);
    const { readJobStatusChecked } = await import(client.href);
    const reply = await readJobStatusChecked(args[0], input);
    const status = reply.ok ? reply.receipt.status : reply.outcome;
    return Object.hasOwn(exitCodes, status) ? status : "unknown";
  } catch {
    // Errors can contain private paths, so report only the generic word.
    return "unknown";
  }
}

// Importing this file does nothing. Node versions without import.meta.main are too
// old for the worker, so they still reach the check and fail instead of exiting 0.
if (import.meta.main !== false) {
  const status = await check(process.argv.slice(2));
  process.exitCode = exitCodes[status];
  // A closed output pipe must not print a stack trace or look like success.
  process.stdout.on("error", () => { process.exitCode = 1; });
  process.stdout.write(`${status}\n`);
}
