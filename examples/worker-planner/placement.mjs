const GUIDE = "https://github.com/primitivesystemsdev/examples/blob/main/docs/first-worker.md#";
const YES_NO = [true, false];

// Every fact is required. The caller states them. Nothing here inspects a project.
const FACTS = {
  mayRunInRequest: YES_NO, // Fits the request budget and may stop with the request.
  existingQueueMeetsDeadline: YES_NO, // False if there is no queue.
  mayRunInBrowser: YES_NO, // Safe in the browser. May stop with the tab.
  sharedPrivateDisk: YES_NO, // App and worker share private, persistent local disk.
  calculation: ["standalone_typescript", "other"], // Standalone: no network, files, native code or side effects.
  jobSize: ["small", "large", "unknown"], // Small includes request wrappers, result size and runtime.
  data: ["non_sensitive", "sensitive", "unknown"],
};
const KEYS = Object.keys(FACTS);

// How to establish each fact. Names and allowed values come from FACTS.
const DESCRIPTIONS = {
  mayRunInRequest: "Check the host's request timeout and time the largest expected job. True only if it finishes well inside the request budget and is safe to stop with the request.",
  existingQueueMeetsDeadline: "Check for a queue already in use and its usual wait plus run time. True only if it meets the deadline. False if there is no queue.",
  mayRunInBrowser: "Check the job's imports and who may see its code and data. True only if both are safe to send to the user, the computation is browser-compatible and it may stop with the tab.",
  sharedPrivateDisk: "Check the deployment config. True only if the app and worker run on the same machine and can both write to the same private directory on persistent local disk.",
  calculation: "Check the function and its imports. standalone_typescript means self-contained with JSON input and output, and no network, filesystem, native dependencies or side effects. other means anything else.",
  jobSize: "Measure the largest expected job. small means a serialized request of at most 256 KiB including wrappers, a result of at most 64 KiB and comfortably under one hour per attempt. large means any of these limits is not met. Use unknown if not measured.",
  data: "Ask whoever is responsible for the data how it is classified. Use unknown if that is unclear. Give only this label, never the data.",
};
const INVALID_INPUT =
  `Invalid input. Provide exactly these fields: ${KEYS.map((key) => `${key} (${FACTS[key].join(", ")})`).join("; ")}.`;

const RECOVER = "If a save is uncertain, skip setup and do not resubmit. Check the original owner, ID and input in the original store and stop. ";

const ROUTES = {
  inline: {
    reason: "Keep the work in the request. It fits the time budget and can stop with the request.",
    nextCheck: "Run your largest expected input locally while a second request is in flight. Both should finish on time.",
    guide: "would-a-worker-thread-be-enough",
  },
  existing_queue: {
    reason: "Keep the queue you already run. It meets the deadline.",
    nextCheck: "In local development, stop the worker, save one synthetic job and start the worker again. It should finish the job without a second submission.",
    guide: "choose-where-the-job-runs",
  },
  browser: {
    reason: "Use a Web Worker in the browser. Closing the tab can stop the work. Confirm the user may see both the code and the data.",
    nextCheck: "Run it locally with synthetic data, close the tab midway and reopen the page. Check that starting over is acceptable and gives the expected result.",
    guide: "where-will-the-worker-run",
  },
  local_worker: {
    reason: "The app and a separate worker need the same machine and a private directory on persistent local disk that both processes can write to. The request and owner must be saved before returning 202.",
    nextCheck: RECOVER + "For a new trial with approval, save one synthetic job locally, stop the app and start the worker. Restart the app and expect one result under the original ID.",
    guide: "where-will-the-worker-run",
  },
  database_queue: {
    reason: "A durable database holds the request and its owner. A separate worker claims jobs from that table. Check that the worker can handle the data, size and dependencies.",
    nextCheck: RECOVER + "For a new trial with approval, save a synthetic job in a local test database. Stop the app, run a worker and check that only the owner can read the result.",
    guide: "will-the-job-finish-if-the-customer-never-retries",
  },
  compare_hosted: {
    reason: "Compare a hosted Primitive job with a worker that polls your database. You have a small, non-sensitive TypeScript calculation. " +
      "For recovery after a 202, keep the owner, request ID and input in durable storage. Serverless scratch space can disappear between requests. " +
      "Uploading code or data needs separate approval.",
    nextCheck: RECOVER + "For a new trial with approval, review the function and its imports locally. " +
      "Get separate approval to run the same synthetic input locally in the app and in a standalone process. " +
      "Compare results and check current limits and price before choosing a host.",
    guide: "take-the-finished-calculation-to-a-serverless-app",
  },
};

function check(condition) {
  if (!condition) throw new TypeError(INVALID_INPUT);
}

// Reads the property descriptor so that accessors are rejected, not run.
function readFact(input, key) {
  const property = Object.getOwnPropertyDescriptor(input, key);
  check(property?.enumerable && Object.hasOwn(property, "value"));
  check(FACTS[key].includes(property.value));
  return property.value;
}

function readInput(input) {
  try {
    check([Object.prototype, null].includes(Object.getPrototypeOf(input)));
    check(Reflect.ownKeys(input).length === KEYS.length);
    return Object.fromEntries(KEYS.map((key) => [key, readFact(input, key)]));
  } catch {
    // Drop the original error: a hostile object could put its own text there.
    throw new TypeError(INVALID_INPUT);
  }
}

// Preserve a working queue. Consider hosting only when the stated constraints fit.
function selectPath(facts) {
  if (facts.existingQueueMeetsDeadline) return "existing_queue";
  if (facts.mayRunInRequest) return "inline";
  if (facts.mayRunInBrowser) return "browser";
  if (facts.sharedPrivateDisk) return "local_worker";
  const canCompareHosted = facts.calculation === "standalone_typescript" &&
    facts.jobSize === "small" && facts.data === "non_sensitive";
  return canCompareHosted ? "compare_hosted" : "database_queue";
}

export function choose(input) {
  const facts = readInput(input);
  const path = selectPath(facts);
  const { reason, nextCheck, guide } = ROUTES[path];
  const decision = { path, reason, nextCheck, guide: GUIDE + guide };
  // A report may need the approved rows even when the underlying tables change.
  if (path === "database_queue" && facts.calculation === "other" && facts.jobSize !== "large") {
    decision.nextCheck = RECOVER +
      "For an approved statement, save an immutable snapshot of the owner, revision and ordered inputs before returning 202. " +
      "With approval, edit a synthetic draft after saving. Expect an unchanged PDF on retry. Recheck access to every page on download. " +
      "Only if later edits should appear, use the guide’s slow query link for a read-only TypeScript query on live PostgreSQL. " +
      "Use one primary. Retries can see newer rows. Keep results within 64 KiB. " +
      "With approval, save a synthetic request in a disposable database and change one matching row before pickup. " +
      "Stop the app and run the worker. Only the owner should see the updated result.";
  }
  return decision;
}

// Describes the parsed JSON that choose() accepts. Every call builds new objects.
export function placementInputSchema() {
  const properties = Object.fromEntries(KEYS.map((key) => {
    const values = FACTS[key];
    const type = values === YES_NO ? { type: "boolean" } : { type: "string", enum: [...values] };
    return [key, { ...type, description: DESCRIPTIONS[key] }];
  }));
  const workload = {
    mayRunInRequest: false, mayRunInBrowser: false, sharedPrivateDisk: false,
    calculation: "standalone_typescript", jobSize: "small", data: "non_sensitive",
  };
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    description: "Facts about the real app. Check its code and config locally or ask the developer. " +
      "If a fact is not known and has no unknown option, stop and ask. Do not guess. " +
      "Give only these fields, never source code or job data. " +
      "The examples are synthetic, not defaults. They differ only in whether an existing queue meets the deadline. " +
      "The CLI separately limits the JSON input to 4 KiB, which this schema does not check.",
    type: "object",
    properties,
    required: [...KEYS],
    additionalProperties: false,
    examples: [
      { ...workload, existingQueueMeetsDeadline: true }, // Keep the queue.
      { ...workload, existingQueueMeetsDeadline: false }, // Compare hosting.
    ],
  };
}

export function describePlacement({ reason, nextCheck, guide }) {
  return [reason, nextCheck, guide].join("\n");
}
