import { parseJobInput } from "../examples/check-job-input.mjs";
import { describeExample, lambdaForecast, pythonFunction, pythonGuide } from "../examples/worker-planner/placement-example.mjs";
import { choose, placementInputSchema } from "../examples/worker-planner/placement.mjs";

const MAX_BYTES = 4 * 1024;

// Keep the example in sync with the report preset in where/viewer.mjs.
const DEMO = {
  existingQueueMeetsDeadline: false,
  mayRunInRequest: false,
  mayRunInBrowser: false,
  sharedPrivateDisk: true,
  calculation: "standalone_typescript",
  jobSize: "small",
  data: "non_sensitive",
};

// Only this preset promises a specific database and a read-only TypeScript query.
// Piped facts with calculation "other" could describe a different kind of work.
function queryDemo() {
  const plan = choose({ ...DEMO, sharedPrivateDisk: false, calculation: "other", data: "sensitive" });
  return {
    ...plan,
    reason: "This 90-second sample needs live PostgreSQL rows after the tab closes. " +
      "The app has no queue or shared disk. " + plan.reason,
    nextCheck: "If a save is uncertain, skip setup. Recheck access and confirm the original owner, ID and input " +
      "with the same worker, schema and primary. Do not resubmit. " +
      "For a new trial in an empty private folder, ask before running First Worker with --init --postgres --bills. " +
      "Review postgres-worker/server/query.mts. Start at ‘Prepare a disposable database’ in postgres-worker/README.md. " +
      "Setup doesn't run your code or connect to PostgreSQL. Each attempt reads current rows. Check the result fits 64 KiB.",
    guide: "https://github.com/primitivesystemsdev/examples/blob/56ffaeda9bc0e33572aca7dd6cb044dc7f556d0d/examples/postgres-report/README.md",
  };
}

// Only this preset promises the packaged forecast and its known answer.
function forecastDemo() {
  const plan = choose({ ...DEMO, sharedPrivateDisk: false });
  return {
    ...plan,
    reason: "This sample assumes a 90-second standalone TypeScript forecast with small synthetic data. " +
      "It can't run inside a request or a browser. The app has no queue or shared disk. " + plan.reason,
    nextCheck: "If you saved this forecast before or lost a reply, skip setup. " +
      "Do not resubmit or restage. In the original forecast-worker/ folder, " +
      "check HTTP route-demo-1 with node route-demo.mjs read. " +
      "For terminal demo-1, use the original input with node first-job/worker.mjs confirm demo-1 < sample.json. " +
      "Stop on conflict or missing state. If demo-1 succeeded, check any existing copy with " +
      "--check-stage demo-1 measure review < sample.json. " +
      "For a new trial in an empty private folder, rerun First Worker with --init --forecast. " +
      "Review the files. Expect 623 stockouts in 10,000 simulated months and a match. Compare only on your machine. " +
      "Stop before deployment. Uploading code or data needs separate approval.",
    guide: "https://github.com/primitivesystemsdev/examples/blob/65ad843e3a363a602cd9cf9d3a0475c681d9f293/examples/first-worker-package/README.md#forecast-stock-for-a-serverless-app",
  };
}

// Only this preset promises the first-export starter and its November request.
function csvDemo() {
  const plan = choose({ ...DEMO, jobSize: "large" });
  return {
    ...plan,
    reason: "This sample assumes a local Node app on one persistent private disk with no queue. " +
      "A large synthetic CSV should finish after the request ends. It needs no live database. " + plan.reason,
    nextCheck: "If a save is uncertain, skip setup and do not resubmit. " +
      "Stop the app and workers. Keep first-export.sqlite and its matching SQLite files together in the trusted original folder. " +
      "Stop if the queue is restored or uncertain, or if -journal, -wal or -shm files remain. " +
      "If check-csv.mjs is missing, stop and follow " +
      "https://github.com/primitivesystemsdev/examples/blob/5ca2f28a0d7e288153de7266b41136d20d22560d/docs/first-worker.md#save-a-csv-from-an-older-starter instead. " +
      "Run node check-csv.mjs november 2026-11 first in that original folder. If it fails, stop. Do not fall back to status. " +
      "Then run node worker.mjs status november and require the same status, ID november and month 2026-11. " +
      "Stop on any error or mismatch. " +
      "If both report pending and no worker is active, run node worker.mjs work-checked november 2026-11 once with permission. " +
      "After pickup or a lost reply, repeat both exact checks in order. " +
      "If both report succeeded and the file might already exist, " +
      "use node save-csv.mjs --check november 2026-11 november.csv and stop. " +
      "Only if both report succeeded and no save was attempted, " +
      "save to an unused filename with node save-csv.mjs november 2026-11 november.csv. " +
      "For a new approved trial, run First Worker with --init and no other flags in an empty private folder. " +
      "Review the generated code. Run node worker.mjs request november 2026-11 from first-export/ once and then make the same checks.",
    guide: "https://github.com/primitivesystemsdev/examples/blob/2d901f87721efaf1c28bff29964a85e87a202a33/examples/first-worker-package/README.md#check-the-november-request",
  };
}

// Only this preset assumes a timed-out API Gateway request and a larger forecast.
function lambdaDemo() {
  const plan = choose({ ...DEMO, sharedPrivateDisk: false });
  const { existingJob, before, review, setup, test, expected, limits } = lambdaForecast;
  return {
    ...plan,
    reason: "This synthetic demo assumes a larger 90-second standalone TypeScript stock forecast outlasted " +
      "an API Gateway HTTP API request. The report may already be saved. The input is small and non-sensitive. " +
      "The app has no queue or shared disk. The supplied 1,000-year example is fast enough to run inline. " + plan.reason,
    // Recovery stays first. Separate lines keep punctuation out of the commands.
    nextCheck: [
      existingJob,
      "For a new trial, ask permission to rehearse offline from the pinned source. " +
        "It needs no AWS, access keys, uploads or paid job.",
      before, review, setup, test, expected, limits,
    ].join("\n"),
    guide: "https://github.com/primitivesystemsdev/examples/blob/f91d82dc49c53a02f836486612ca219be9c599cc/examples/lambda-forecast/README.md",
  };
}

// Only this preset identifies the calculation as Python. A piped "other" could be anything.
function pythonDemo() {
  const plan = choose({ ...DEMO, calculation: "other" });
  return {
    ...plan,
    reason: "This sample assumes a slow Python calculate(batch), small synthetic input, shared private disk and no existing queue. " + plan.reason,
    nextCheck: describeExample(pythonFunction),
    guide: pythonGuide,
  };
}

async function readFacts(input = process.stdin) {
  if (input.isTTY) throw new Error("Pipe or redirect one JSON object to stdin, or use --schema or --demo.");

  const chunks = [];
  let size = 0;
  try {
    for await (const chunk of input) {
      // Decoded strings may already have lost invalid bytes.
      if (!(chunk instanceof Uint8Array)) throw new TypeError("Expected bytes");
      size += chunk.byteLength;
      // Leaving the loop destroys the stream, so a live pipe is not drained.
      if (size > MAX_BYTES) break;
      chunks.push(chunk);
    }
  } catch {
    // Drop the original error: it may contain paths or input data.
    throw new Error("Could not read JSON bytes from stdin. Check the source and try again.");
  }
  if (size > MAX_BYTES) throw new Error("Input exceeds 4 KiB. Provide only the placement facts.");

  try {
    return parseJobInput(Buffer.concat(chunks));
  } catch (error) {
    // Parser messages are fixed text. Keep the message and drop the cause.
    throw new Error(error.message);
  }
}

// The CLI can offer a timing trial without changing the published MCP server.
function placementForCli(facts) {
  const plan = choose(facts);
  if (plan.path !== "database_queue" || facts.calculation !== "standalone_typescript" ||
      facts.jobSize !== "unknown" || facts.data !== "non_sensitive") return plan;
  return {
    ...plan,
    nextCheck: "If a save is uncertain, skip setup and do not resubmit. Check the original owner, ID and input in the original store and stop. " +
      "For a new report, measure before setting up a queue. With approval, review the function and imports locally. " +
      "Get separate approval to use the guide’s --timing trial on synthetic input with a known answer. " +
      "Check the largest expected job, not just one sample. Small means up to 256 KiB of wrapped input, " +
      "up to 64 KiB of JSON output and comfortably under one hour per attempt. " +
      "If unsure, keep unknown. Recheck placement with labels only.",
    guide: "https://github.com/primitivesystemsdev/examples/blob/main/docs/first-worker.md#how-do-i-add-a-first-background-worker-to-a-web-app",
  };
}

export async function runPlacement(args, input) {
  if (Array.isArray(args)) {
    if (args.length === 0) return placementForCli(await readFacts(input));
    if (args.length === 1 && args[0] === "--schema") return placementInputSchema();
    if (args.length === 1 && args[0] === "--demo") return choose(DEMO);
    if (args.length === 2 && args[0] === "--demo" && args[1] === "query") return queryDemo();
    if (args.length === 2 && args[0] === "--demo" && args[1] === "forecast") return forecastDemo();
    if (args.length === 2 && args[0] === "--demo" && args[1] === "csv") return csvDemo();
    if (args.length === 2 && args[0] === "--demo" && args[1] === "lambda") return lambdaDemo();
    if (args.length === 2 && args[0] === "--demo" && args[1] === "python") return pythonDemo();
  }
  throw new Error("Pipe one JSON object with no other options, or use --schema, --demo, --demo query, --demo forecast, --demo csv, --demo lambda or --demo python.");
}
