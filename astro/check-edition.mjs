// Run the reviewed calculation on this edition without opening SQLite.
import { spawnSync } from "node:child_process";
import { localQueue } from "./queued.mjs";
import { input, suggestion } from "./src/lib/notes.mjs";

const { version } = await localQueue();
const preview = spawnSync(process.execPath, ["first-job-links/worker.mjs", "preview"], {
  cwd: import.meta.dirname,
  input: JSON.stringify({ input, sourceDigest: version }),
  encoding: "utf8",
  timeout: 120_000,
  stdio: ["pipe", "pipe", "inherit"],
});
if (preview.status !== 0) throw new Error("Could not preview this edition. Stop before preparing the queue.");

// Check the same pair the form would display. Keep titles and tags out of the log.
let output;
try {
  output = JSON.parse(preview.stdout);
} catch {
  throw new Error("Expected only the link review result on stdout.");
}
const pair = suggestion(output);
const best = pair && { a: output.best.a, b: output.best.b, shared: pair.tags.length };
console.log(JSON.stringify({ count: output.count, best }));
