// Select the review shown in this session without putting its request key in the page.
import { spawnSync } from "node:child_process";
import { localQueue } from "./queued.mjs";
import { input } from "./src/lib/notes.mjs";
import { pickupCode } from "./src/lib/report.mjs";

const [code] = process.argv.slice(2);
if (process.argv.length !== 3 || !/^[a-f0-9]{64}$/.test(code))
  throw new Error("Copy the command from the pending SQLite review.");

function worker(args, bytes) {
  const result = spawnSync(process.execPath, ["first-job-links/worker.mjs", ...args], {
    cwd: import.meta.dirname, input: bytes, encoding: "utf8", timeout: 120_000,
  });
  if (result.status !== 0)
    throw new Error("Check the original app, edition and disk. Refresh the review before retrying.");
  return JSON.parse(result.stdout);
}

const { target, version } = await localQueue();
let after;
for (;;) {
  const { ids, more } = worker(after ? ["pending", "--after", after] : ["pending"]);
  const id = ids.find(id => pickupCode(target, id) === code);
  if (id) {
    const saved = worker(["work-checked", id], JSON.stringify({ input, sourceDigest: version }));
    if (saved.id !== id || saved.status !== "succeeded") throw new Error("Check the original review.");
    console.log("Review saved. Restart Astro and check status in the same session.");
    break;
  }
  if (!more) throw new Error("No matching pending review. Check status in the original session.");
  after = ids.at(-1);
}
