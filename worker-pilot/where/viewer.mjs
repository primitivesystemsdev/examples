import { choose } from "../../examples/worker-planner/placement.mjs";

const element = id => document.getElementById(id);
const example = element("example");
const report = {
  existingQueueMeetsDeadline: false,
  mayRunInRequest: false,
  mayRunInBrowser: false,
  sharedPrivateDisk: true,
  calculation: "standalone_typescript",
  jobSize: "small",
  data: "non_sensitive",
};
const fields = Object.keys(report);
const examples = {
  report,
  stateless: { ...report, sharedPrivateDisk: false },
  // Same facts as the CLI's Lambda demo. Only the preset name adds the Lambda steps.
  lambda: { ...report, sharedPrivateDisk: false },
  queue: { ...report, existingQueueMeetsDeadline: true },
  browser: { ...report, mayRunInBrowser: true, sharedPrivateDisk: false },
  private: { ...report, sharedPrivateDisk: false, data: "sensitive" },
  orders: { ...report, sharedPrivateDisk: false, calculation: "other", jobSize: "unknown", data: "sensitive" },
  // Same facts as live orders. Only the preset name adds the frozen statement steps.
  statement: { ...report, sharedPrivateDisk: false, calculation: "other", jobSize: "unknown", data: "sensitive" },
  short: { ...report, mayRunInRequest: true },
};
const choices = {
  existing_queue: ["Reuse the queue", "Check your queue"],
  inline: ["Keep it in the request", "Check the request budget"],
  browser: ["Use a Web Worker", "Try a stock forecast"],
  local_worker: ["Run a local worker", "Try a local queue"],
  database_queue: ["Use a database queue", "Test job pickup"],
  compare_hosted: ["Compare two worker options", "Check the hosted limits"],
};

// Paths that save a request show this before the first check.
const lostReply = "If a save may have happened, stop before setup or pickup. Check the original ID and input read-only. Never submit it again to find out.";
const plans = {
  existing_queue: {
    steps: "Use the queue as it runs today. Identify the producer and handler for a similar job.",
    recovery: lostReply,
    proof: "Give a read-only query to check the job finished after the worker restarted. Include the expected result.",
  },
  inline: {
    steps: "Show how to keep this work in the request. Check its deadline and cancellation behavior. Add no queue or worker.",
    proof: "Show how to time both requests and compare each one with the limit. Both must return the expected answer on time.",
  },
  browser: {
    steps: "Plan one Web Worker. Identify its module and messages, what the user can see and what closing the tab interrupts.",
    proof: "Show how to compare the result after reopening the page with a known answer for the same synthetic input. The page must respond to clicks while the worker runs.",
  },
  local_worker: {
    steps: "Use a separate worker process on the same host. Name the save route, private queue directory, start command and effects a crash could repeat.",
    recovery: lostReply,
    proof: "Show how to read this one request by its original ID and owner after the app restarts. The result must match a known answer for the synthetic input.",
  },
  database_queue: {
    steps: "Plan a worker that claims jobs from the project’s database. Name the save route, owner field, claim query and effects a crash could repeat. Stop if there is no durable database.",
    recovery: lostReply,
    proof: "Show how to read this one request by its original ID after the app restarts. Its owner must see the expected result. A second test account must be refused.",
  },
  compare_hosted: {
    steps: "Show a comparison that stays on this machine. Use example names and synthetic JSON. Explain how each option keeps the owner and request ID after restart.",
    recovery: `${lostReply} Do the same for an uncertain approval or submission. Only its original owner should check.`,
    proof: "Show how to time both versions. Their outputs must match the same known answer. " +
      "Limit this to one small synthetic input and one local run of each version. Do not download anything for it by default. " +
      "Flag numbers beyond plus or minus 1 billion, such as millisecond timestamps. They can work locally and fail hosted preparation. Stop after the comparison.",
  },
};

const manualCopy = "Select the prompt below and copy it.";
function supportsCopy() {
  try {
    return typeof globalThis.navigator?.clipboard?.writeText === "function";
  } catch {
    // A browser can also restrict access to the clipboard object itself.
    return false;
  }
}
const canCopy = supportsCopy();
let copying = false;
// The last successful copy. Keep it in memory only and never read the clipboard.
let copied;

const cli = "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.49.0";
// Keep new reports on one release from the input check through the comparison.
const compareCli = "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.82.0";

// Use the same literal example on screen and in the optional agent prompt.
const entryCommand = `${compareCli} --check-entry './src/report.mts#buildReport'`;
// This check reads only the fixed sample from stdin.
const inputCommand = `printf '%s\\n' '{"units":[3,5]}' | ${compareCli} --check-stage-input`;

// Never carry a setup or pickup choice over to another report.
const reportStep = element("report-step");
function showReportStep() {
  const step = reportStep.value;
  element("report-new").hidden = step !== "new";
  element("report-save").hidden = step !== "new" && step !== "ready";
  element("report-run").hidden = step !== "pending";
  element("report-confirm").hidden = step === "succeeded";
  element("report-result").hidden = step !== "succeeded";
}

function showComparison() {
  const seconds = element("report-limit").value === "180" ? 180 : 120;
  element("trial-review").hidden = seconds !== 120;
  const input = `--timeout-seconds ${seconds} < sample.json`;
  // Set stage last so a failure can't leave an earlier path for the comparison.
  const review = [
    `${compareCli} --check-stage report-1 measure "$review" ${input} &&`,
    'cat "$review/jobs/"* &&',
    "stage=$review",
  ];
  element("stage").textContent = [
    "unset stage &&",
    'scratch=$(mktemp -d "${HOME:?}/bring-job.XXXXXXXX") &&',
    'review="$scratch/review" &&',
    'printf "%s\\n" "$review" &&',
    `${compareCli} --stage-job report-1 measure "$review" ${input} &&`,
    ...review,
  ].join("\n");
  element("return-stage").textContent = [
    "unset stage &&",
    'printf "Original review folder? " &&',
    'IFS= read -r review && test -n "$review" &&',
    ...review,
  ].join("\n");
  element("compare").textContent = `${compareCli} --compare-job "\${stage:?}" ${input}`;
}

function promptFor(facts, { path, reason, nextCheck, guide }) {
  const { steps, recovery, proof } = plans[path];
  const query = element("postgres-query");
  return [
    path === "compare_hosted"
      ? "Give at most five steps. Do not run commands, read project files or ask for source code."
      : "Plan one job for this project in at most five steps. Start by reading the relevant code and naming the files involved.",
    JSON.stringify(facts, null, 2),
    `The first-worker chooser suggests ${path}. ${reason}`,
    "If available, cross-check with either primitive_choose_worker in OpenCode or choose_worker_placement in Worker Planner. Flag any disagreement before proceeding.",
    steps,
    recovery,
    path === "compare_hosted" && !nextCheck.includes("--check-entry") && [
      "First, show this command. Use npm 11 with Node 24.24+ on 24.x or 26.15.1+ on 26.x. Ask before any npm download or file read.",
      "The developer substitutes the path and export in their app package. For a saved first-job/ omit the quoted argument. For first-job-v2/ replace it with --name v2.",
      entryCommand,
      "Stop unless Static ESM link passed. This links the file without running it. The developer must still review the function.",
    ].join("\n"),
    path === "compare_hosted" ? `Then describe this test for the developer to run after approval.\n${nextCheck}`
      : `Propose this local check without running it.\n${nextCheck}`,
    proof,
    `Guide\n${guide}`,
    path === "compare_hosted" && `If you need a sample, propose the offline stock comparison in the linked workspace. For a lost reply there, use the original apps/web. Check demo-1 with node demo.mjs read compare. Only route-demo-1 uses GET. Stop if unsure.\n${element("workspace-guide").href}`,
    !query.hidden && `For your own TypeScript query on live PostgreSQL tables\n${query.href}`,
    "Use synthetic input only. Leave credentials, real records, hosting and deployment alone. Keep the check free. Ask before making changes, installing anything or sending data elsewhere.",
  ].filter(Boolean).join("\n\n");
}

// Keep these in sync with lambdaForecast in placement-example.mjs. The links are in the template.
const lambdaSha = "ee94d211a4cff3eb3eceb2d15636f1b58abf35789eff95734920e4994bc3c314";
const lambdaReason = "This preset assumes a 90-second synthetic stock forecast outlasted an API Gateway request. ";
const lambdaCheck = "Missing a reply? In the original app, check the same report as the original owner with GET /reports/{id}. " +
  "Never repeat the POST. Stop on an error, 404 or 409 unknown. For new work, use the offline trial below.";

function lambdaPrompt(facts, path, reason) {
  return [
    "Help me with one AWS Lambda stock report in at most five steps. Do not run commands, download files, send requests or read project files without my permission.",
    JSON.stringify(facts, null, 2),
    `The first-worker chooser suggests ${path}. ${reason}`,
    "First, ask whether a report may already exist. If so, or if a reply went missing, have me check it in the original app as the original owner. Use only GET /reports/{id} with the original ID. " +
      "Never repeat the POST. Stop on an error, 404 or 409 unknown. None proves a new submission is safe. Do not ask me to paste the ID here.",
    "If I already have a queue that meets the deadline, keep it and stop.",
    "Only if I confirm this is new work, describe the offline trial below. It needs no AWS account, credentials or deployment. " +
      "Ask for permission before downloading the ZIP, installing packages and running the tests.",
    `ZIP\n${element("lambda-zip").href}`,
    `SHA-256\n${lambdaSha}`,
    `Pinned source\n${element("lambda-source").href}`,
    "The SHA-256 must match before anyone extracts the ZIP. Stop on a mismatch. Review README.md, package.json and package-lock.json before asking to install.",
    "Expect 379 stockouts in 1,000 years after a simulated lost reply, with no new submission. A pass does not test a live API or hosted job. Stop there. Hosting needs separate approval.",
  ].join("\n\n");
}

// The statement is already approved, so its steps replace the live-order advice.
const statementSha = "958a1f12ab3971c79b31897722a319d5238488094533a664c7e1d08727587ac6";
const statementReason = "A later edit to a billing row must not change the approved PDF. ";
const statementCheck = "Not sure a save or submit worked? Check the original owner, account, revision and existing receipt first. " +
  "Stop if any are missing. Never resubmit. With a saved receipt, reopen the same account and revision link. " +
  "Check access again before returning the original PDF.";

function statementPrompt(facts, path, reason) {
  return [
    "Help a customer reopen the same approved PDF statement in this Next.js billing app after the tab closes. Give at most five steps. " +
      "Start by reading the relevant route, session and storage code and naming the files. " +
      "Do not change files, run commands, download anything or send data without my permission.",
    JSON.stringify(facts, null, 2),
    `The first-worker chooser suggests ${path}. ${reason}`,
    "First, ask whether a save or submit is uncertain. If so, have me check the original owner, account, revision and existing receipt read-only. " +
      "Stop if any are missing. Never resubmit. Do not ask me to paste customer details here.",
    "With a saved receipt, plan one signed-in GET link for that account and revision. It must return the original PDF and never start work. " +
      "Do not query live billing rows, recalculate totals or render a replacement. Stop if the saved file is missing, expired or different.",
    "Check access to every page again just before returning the file. Keep the response private and uncached.",
    "This example saves a simulated Primitive receipt in PostgreSQL. Use only synthetic data. " +
      "It does not approve sending my statement to any service.",
    `Pinned steps\n${element("statement-source").href}`,
    `ZIP\n${element("statement-zip").href}`,
    `SHA-256\n${statementSha}`,
    "Ask before downloading the ZIP. Its SHA-256 must match before anyone extracts it. Stop on a mismatch. Read statement-pickup/README.md, then ask before setup downloads packages with npm 11. " +
      "Expect six local checks to pass with PGlite and a simulated SDK. They need no account, submit nothing and do not test my app.",
    "Finish by proposing one synthetic test for my app. Change a billing row after approval, close the tab and reopen the link. " +
      "Expect the same PDF bytes. Then revoke access and expect no file.",
  ].join("\n\n");
}

// The planner gets the seven labels and a fixed selector, never the function itself.
function functionPrompt(facts, path) {
  // Worker Planner 1.9.0 lists the selector but omits the local checklist.
  const local = path === "local_worker";
  return [
    "Help me check my own TypeScript function with my existing Worker Planner connection. Do not read files, run commands, install anything or start jobs.",
    "First, ask whether this report may already have been saved, approved or submitted. If so, or if I am unsure, stop before any call. " +
      "Have me check the original request or receipt read-only as its owner. Never submit again to find out.",
    "For new work, check that the input schema of choose_worker_placement lists typescript_function under exampleFor. " +
      "If the tool or value is missing, make no call. Point me to the source example below and stop.",
    `This checklist works with Worker Planner 1.13.0, 1.12.0, 1.11.2, 1.11.1, 1.11.0, 1.10.1${local ? " or 1.10.0" : ", 1.10.0 or 1.9.0"}.`,
    local && "Also confirm from the connection details that the planner is one of the listed versions. Do not infer this from the schema. Older versions can list typescript_function without supporting a shared private disk. " +
      "If the version is different, missing or uncertain, make no call. Point me to the source example below and stop.",
    `${local ? "If both checks pass" : "If it is listed"}, call choose_worker_placement once with exactly this JSON. Do not add includeExample, code, file paths, inputs or IDs.`,
    JSON.stringify({ ...facts, exampleFor: "typescript_function" }),
    `Expect ${path}. Show path, then example.existingJob, then the applicable steps. If path differs or example is missing, say so and stop without a second call.`,
    local && "For 1.10.0 or 1.10.1, skip the hosted input check in example.checkInput and point me to the local input check in the source example instead.",
    local && "If any check fails, do not change my answers or switch to a hosted option.",
    "Do not run any returned command. Stop and wait for my separate decision before any download, file read or run.",
    `Source example\n${element("function-source").href}`,
  ].filter(Boolean).join("\n\n");
}

// Matches the ZIP in python/own_calculation/README.md. The links are in the template.
const pythonSha = "e458b07f4e7c566346feae36a3af7cbdaecb4ab89567d66fd150190e8aaa477f";

function pythonPrompt(facts) {
  return [
    "Check where my standalone Python calculate(batch) could run. Do not read files, run commands, download, install or connect anything, or start jobs. " +
      "Never ask for or send code, file paths, inputs, results or IDs.",
    "First, ask whether a trial or job may already have started. If so, or if I am unsure, make no call. " +
      "Point me to the read-only check in the local reference, using the original files, and stop. Never suggest a rerun to find out.",
    "For new work, call choose_worker_placement only if all three are confirmed.\n" +
      "- I already approved and connected Worker Planner, and I allow this call.\n" +
      "- The connection details show version 1.13.0, 1.12.0, 1.11.2 or 1.11.1. Do not infer this from the schema.\n" +
      "- The input schema lists python_function under exampleFor.",
    "If any is missing or uncertain, make no call and do no setup. Show the local reference and stop. Otherwise, call it once with exactly this JSON.",
    JSON.stringify({ ...facts, exampleFor: "python_function" }),
    "Expect local_worker. Show path, then example with any recovery steps first. If path differs or example is missing, say so. " +
      "Do not change my answers, call again or run anything returned. Stop and wait for my decision.",
    `Local reference\n${element("python-source").href}`,
    `ZIP for new work only\n${element("python-zip").href}`,
    `SHA-256\n${pythonSha}`,
  ].join("\n\n");
}

const ordersCopy = { button: "copy-orders", prompt: "orders-prompt", status: "orders-status" };
const copyTargets = [
  ordersCopy,
  { button: "copy-prompt", prompt: "prompt", status: "copy-status" },
  { button: "copy-function", prompt: "function-prompt", status: "function-status" },
  { button: "copy-python", prompt: "python-prompt", status: "python-status" },
];

// A hidden source has no text, so its old copy counts as stale too.
function copyIsStale() {
  return Boolean(copied) && element(copied.target.prompt).textContent !== copied.text;
}

function showStaleCopy() {
  element("stale-copy").hidden = !copyIsStale();
}

function resetCopy(targets = copyTargets) {
  for (const { button, prompt, status } of targets) {
    const active = Boolean(element(prompt).textContent);
    element(button).disabled = !canCopy || !active;
    element(status).textContent = active && !canCopy ? `The copy button isn’t available in this browser. ${manualCopy}` : "";
  }
  showStaleCopy();
}

async function copyPrompt(target) {
  const source = element(target.prompt);
  const text = source.textContent;
  if (!canCopy || !text) return;
  const status = element(target.status);
  // Allow one write at a time so an older one can't replace a newer one.
  if (copying) {
    status.textContent = "Still copying. Wait for this copy to finish.";
    return;
  }
  resetCopy();
  copying = true;
  status.textContent = "Copying the prompt.";
  try {
    await navigator.clipboard.writeText(text);
    copied = { target, text };
    showStaleCopy();
    status.textContent = source.textContent === text
      ? "Prompt copied. Paste it into your coding agent."
      : "Your answers changed during the copy. Copy the prompt again.";
  } catch {
    status.textContent = `Couldn’t copy the prompt. ${manualCopy}`;
  } finally {
    copying = false;
    // A second button may have been pressed while this write was pending.
    for (const other of copyTargets) {
      if (other !== target) element(other.status).textContent = "";
    }
    if (!source.textContent) status.textContent = "";
  }
}

// A plan belongs to one app. Never restore it from the URL or reuse it for another setup.
const ordersStart = element("orders-start");
const ordersPlan = element("orders-plan");
function showOrders() {
  const setup = ordersStart.value;
  const next = setup === "next" && !element("postgres-setup").hidden;
  const manual = setup === "tanstack" || setup === "node";
  if (!next) ordersPlan.value = "stop";
  const route = ordersPlan.value;
  const fit = next && /^(src\/)?app\/(api\/)?reports$/.test(route);
  element("orders-new").hidden = !next && !manual;
  element("orders-next").hidden = !next;
  element("orders-fit").hidden = !fit;
  element("orders-route").textContent = fit ? `${route}/[[...path]]/route.ts` : "";
  element("orders-manual").hidden = !manual;
  element("orders-tanstack").hidden = setup !== "tanstack";
  element("orders-node").hidden = setup !== "node";
  element("orders-test").hidden = !manual && !fit;
  element("orders-access").hidden = !fit;
  element("orders-driver").hidden = !manual;

  element("orders-check").hidden = !next;
  element("orders-prompt").textContent = next ? [
    "Check my Next.js 16 App Router plan for a PostgreSQL orders report. Do not read files, run commands, install, edit or submit anything.",
    "If a save is uncertain, stop and ask me to check the original ID and month as its owner. Stop on an existing postgres-worker/, any error or REFUSED_*.",
    fit
      ? `Ask me for the plan, worker state and Route only. Verify ${route.includes("/api/") ? "PLAN_API_REPORTS" : "PLAN_REPORTS"}. Require worker missing and Route ${element("orders-route").textContent}. Stop on any mismatch.`
      : "If I have not checked yet, explain this names-only check in my app package. Ask for approval before any npm download. I will run it myself and share only the plan, worker state and Route.",
    element("orders-command").textContent,
  ].join("\n\n") : "";
  resetCopy([ordersCopy]);
  if (next && copied?.target === ordersCopy && copyIsStale()) {
    element("orders-status").textContent = "Plan changed. Copy the prompt again before sharing.";
  }
}

function refresh() {
  const facts = Object.fromEntries(fields.map(key => {
    const value = element(key).value;
    return [key, value === "true" ? true : value === "false" ? false : value];
  }));
  const choice = choose(facts);
  const { path, nextCheck, guide } = choice;
  const [title, label] = choices[path];
  // Any edited answer selects "custom" first, which clears the preset-only steps here.
  const lambda = example.value === "lambda";
  const statement = example.value === "statement";
  const reason = (lambda ? lambdaReason : statement ? statementReason : "") + choice.reason;
  element("verdict").textContent = title;
  element("reason").textContent = reason;
  const compare = path === "compare_hosted" && !lambda;
  const database = path === "database_queue" && !statement;
  const query = database && facts.calculation === "other" && facts.jobSize !== "large";
  let first = nextCheck;
  if (compare) {
    first = "Unsure if an approval, save or submission went through? Stop and check the original request as its owner. Don’t retry it. " +
      "For a new calculation, try the input check, check the export, then save one report on your development machine. No host or account needed.";
  }
  if (database) {
    const start = query
      ? "For live rows, use your own read-only query on the same primary. Retries can see changes. Keep results within 64 KiB."
      : "For a new worker, try sample orders in a disposable database. Check that only the owner can read the result.";
    first = `Confirm any uncertain save with the original owner, ID and input before setup. ${start}`;
  }
  if (lambda) first = lambdaCheck;
  if (statement) first = statementCheck;
  element("check").textContent = first;
  element("guide").textContent = lambda ? "Read the Lambda guide" : statement ? "Read the PDF pickup steps" : label;
  element("guide").href = lambda ? element("lambda-source").href : statement ? element("statement-source").href : guide;
  element("lambda-trial").hidden = !lambda;
  element("lambda-sha").textContent = lambda ? lambdaSha : "";
  element("statement-pickup").hidden = !statement;
  element("statement-sha").textContent = statement ? statementSha : "";
  element("input-check").hidden = !compare;
  element("input-command").textContent = compare ? inputCommand : "";
  element("entry-check").hidden = !compare;
  element("entry-command").textContent = compare ? entryCommand : "";
  // A local placement accepts any job, but the checklist has the same limits as a hosted one.
  const checklist = compare || (path === "local_worker" && facts.calculation === "standalone_typescript" &&
    facts.jobSize === "small" && facts.data === "non_sensitive");
  element("function-check").hidden = !checklist;
  element("function-prompt").textContent = checklist ? functionPrompt(facts, path) : "";
  const python = path === "local_worker" && facts.calculation === "other" && facts.jobSize === "small" &&
    facts.data === "non_sensitive" && facts.sharedPrivateDisk;
  element("python-trial").hidden = !python;
  element("python-sha").textContent = python ? pythonSha : "";
  element("python-prompt").textContent = python ? pythonPrompt(facts) : "";
  element("compare-local").hidden = !compare;
  element("trial-receipt").hidden = !compare;
  element("trial-cost").hidden = !compare;
  element("trial").hidden = !compare;
  element("rehearsal").hidden = !compare;
  element("handoff").hidden = path !== "local_worker";
  // The import example keeps its files and SQLite databases on one machine.
  element("csv-import").hidden = path !== "local_worker";
  const localTypeScript = path === "local_worker" && facts.calculation === "standalone_typescript";
  element("local-function").hidden = !localTypeScript && !compare;
  element("report-title").textContent = compare ? "Save or check one local report" : "Try your function or a sample CSV export";
  element("report-zip").hidden = !localTypeScript;
  element("report-connect").hidden = !localTypeScript;
  element("report-disk").hidden = !compare;
  element("report-checks").hidden = !compare;
  element("report-compare").hidden = !compare;
  reportStep.value = "check";
  showReportStep();
  element("workspace-worker").hidden = !localTypeScript && !compare;
  element("workspace-title").textContent = compare ? "Compare a stock forecast offline" : "Try a Fetch route in a workspace";
  element("workspace-compare").hidden = !compare;
  element("workspace-route").hidden = !localTypeScript;
  element("postgres-query").hidden = !query;
  element("postgres").hidden = !database;
  element("postgres-setup").hidden = !database;
  ordersStart.value = "check";
  showOrders();
  element("drizzle-worker").hidden = !database;
  element("drizzle-pg-boss").hidden = path !== "existing_queue";
  element("cherry-disk").hidden = !database;
  element("cherry-prompt").textContent = database ? [
    "Call only choose_worker_placement on Worker Planner with these facts. Stop if unavailable. Don’t read files, run commands or start jobs.",
    JSON.stringify(facts),
    "Call it again changing only sharedPrivateDisk to true. Show both paths and explain what must survive a restart.",
  ].join("\n") : "";
  element("summary").textContent = title;
  element("prompt").textContent = lambda ? lambdaPrompt(facts, path, reason)
    : statement ? statementPrompt(facts, path, reason) : promptFor(facts, choice);
  resetCopy();
  // choose() accepted only fixed values, so this JSON cannot contain a single quote.
  element("terminal").textContent =
    `printf '%s\\n' '${JSON.stringify(facts)}' | ${cli} --where`;
  element("expected").textContent = path;
}

function showExample(key) {
  if (!Object.hasOwn(examples, key)) return;
  example.value = key;
  for (const field of fields) element(field).value = String(examples[key][field]);
  refresh();
}

// A link can carry a preset, never someone's answers.
function linkPreset(key) {
  try {
    const url = new URL(location.href);
    url.hash = key;
    history.replaceState(null, "", url);
  } catch {
    // An offline file may not have access to the History API.
  }
}

for (const target of copyTargets) {
  element(target.button).addEventListener("click", () => copyPrompt(target));
}
reportStep.addEventListener("change", showReportStep);
ordersStart.addEventListener("change", showOrders);
ordersPlan.addEventListener("change", showOrders);
element("report-limit").addEventListener("change", showComparison);
showComparison();
example.addEventListener("change", () => {
  // "My own answers" keeps the facts but must drop any preset-only steps.
  if (example.value === "custom") refresh();
  else showExample(example.value);
  linkPreset(example.value === "custom" ? "" : example.value);
});
for (const field of fields) {
  element(field).addEventListener("change", () => {
    example.value = "custom";
    linkPreset("");
    refresh();
  });
}
window.addEventListener("hashchange", () => showExample(location.hash.slice(1)));
const initial = location.hash.slice(1);
showExample(Object.hasOwn(examples, initial) ? initial : "report");
element("chooser").hidden = false;
