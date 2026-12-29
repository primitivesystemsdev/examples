// Select the review shown in this session without putting its request key in the page.
import { spawnSync } from "node:child_process";
import { lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { localQueue } from "./queued.mjs";
import { input, revision } from "./src/lib/notes.mjs";
import { pickupCode, read } from "./src/lib/report.mjs";

function worker(args, bytes) {
  const result = spawnSync(process.execPath, ["first-job-links/worker.mjs", ...args], {
    cwd: import.meta.dirname, input: bytes, encoding: "utf8", timeout: 120_000,
  });
  if (result.status !== 0)
    throw new Error("Check the original app, edition and disk. Append --check before retrying.");
  return JSON.parse(result.stdout);
}

function findPending(target, code, run) {
  let after;
  for (;;) {
    const { ids, more } = run(after ? ["pending", "--after", after] : ["pending"]);
    const id = ids.find(id => pickupCode(target, id) === code);
    if (id) return id;
    if (!more) throw new Error("No matching pending review. Append --check or check the original session.");
    after = ids.at(-1);
  }
}

// Completed IDs disappear from "pending". Keep just the ID on private disk before
// starting work, so losing both the reply and the browser session is recoverable.
function receipt(directory, code, id) {
  const isShared = stat => process.platform !== "win32" && (stat.mode & 0o077);
  const file = join(directory, code);
  try {
    if (id) mkdirSync(directory, { recursive: true, mode: 0o700 });
    const dir = lstatSync(directory);
    if (!dir.isDirectory() || isShared(dir)) throw new Error();
    if (id) {
      try {
        writeFileSync(file, id, { flag: "wx", mode: 0o600, flush: true });
      } catch (error) {
        if (error.code !== "EEXIST") throw error;
      }
    }
    const entry = lstatSync(file);
    if (!entry.isFile() || isShared(entry) || entry.size !== 36) throw new Error();
    const saved = readFileSync(file, "utf8");
    if (!/^run_[a-f0-9]{32}$/.test(saved) || (id && saved !== id)) throw new Error();
    return saved;
  } catch {
    throw new Error("Could not verify the private pickup receipt. Check the original app directory and session.");
  }
}

export async function finishReview(args, jobs, run = worker, root = import.meta.dirname) {
  const [code, option] = args;
  if (!/^[a-f0-9]{64}$/.test(code) || !(args.length === 1 || (args.length === 2 && option === "--check")))
    throw new Error("Copy the command from the pending SQLite review. Append --check to read only.");

  jobs ??= await localQueue();
  const directory = join(root, ".link-review-receipts");
  const { target, version } = jobs;
  if (option === "--check") {
    const id = receipt(directory, code);
    if (pickupCode(target, id) !== code) throw new Error("Restore the original edition and worker.");
    const report = await read({ revision, target, run: id }, jobs);
    if (report.state === "done") return JSON.stringify({ pair: report.pair });
    if (report.state === "pending") return "Review pending. No work started by this check.";
    throw new Error("Could not verify the saved result. Check the original queue before continuing.");
  }

  const id = findPending(target, code, run);
  receipt(directory, code, id);
  const saved = run(["work-checked", id], JSON.stringify({ input, sourceDigest: version }));
  if (saved.id !== id || saved.status !== "succeeded") throw new Error("Check the original review.");
  return "Review saved. Append --check to read the result or restart Astro in the same session.";
}

if (import.meta.main) console.log(await finishReview(process.argv.slice(2)));
