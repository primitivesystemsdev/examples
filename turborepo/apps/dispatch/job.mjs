import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const id = "shift-1";
const action = process.argv[2];

// The worker runs in a separate process. Only the fixed ID and state enter
// the task log. Read the actual plan outside Turbo with npm run result.
try {
  if (!["request", "confirm", "work-checked"].includes(action)) throw Error();
  if (action === "request" && existsSync("first-job/requests.sqlite")) {
    throw Error();
  }
  const output = execFileSync(process.execPath, ["first-job/worker.mjs", action, id], {
    input: readFileSync("orders.json"),
    env: {},
    stdio: "pipe"
  });
  const receipt = JSON.parse(output.toString());
  // confirm can return conflict even when the worker exits successfully.
  if (receipt.id !== id || !["pending", "succeeded"].includes(receipt.status)) {
    throw Error();
  }
  console.log(id, receipt.status);
} catch {
  console.error("Could not confirm shift-1. Keep the original files and queue. Do not save again.");
  process.exitCode = 1;
}
