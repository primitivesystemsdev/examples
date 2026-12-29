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
  queue: { ...report, existingQueueMeetsDeadline: true },
  browser: { ...report, mayRunInBrowser: true, sharedPrivateDisk: false },
  private: { ...report, sharedPrivateDisk: false, data: "sensitive" },
  orders: { ...report, sharedPrivateDisk: false, calculation: "other", jobSize: "unknown", data: "sensitive" },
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
    steps: "Plan a comparison that stays on this machine. Name the function, JSON input and standalone script. Explain how each option keeps the owner and request ID after restart.",
    recovery: lostReply,
    proof: "Show how to time both versions. Their outputs must match the same known answer.",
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

const cli = "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.49.0";
// The local comparison pins a later release for --check-stage.
const compareCli = "npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.59.0";

function showComparison() {
  const seconds = element("report-limit").value === "180" ? 180 : 120;
  element("trial-review").hidden = seconds !== 120;
  const input = `--timeout-seconds ${seconds} < sample.json`;
  // Set stage last so a failure can't leave an earlier path for the comparison.
  const review = [
    `${compareCli} --check-stage report-1 measure "$review" ${input} &&`,
    'printf "%s\\n" "$review" && cat "$review/jobs/"* &&',
    "stage=$review",
  ];
  element("stage").textContent = [
    "unset stage &&",
    'scratch=$(mktemp -d "${TMPDIR:-/tmp}/bring-job.XXXXXXXX") &&',
    'review="$scratch/review" &&',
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
    "Plan one job for this project in at most five steps. Start by reading the relevant code and naming the files involved.",
    JSON.stringify(facts, null, 2),
    `The first-worker chooser suggests ${path}. ${reason}`,
    "If available, cross-check with either primitive_choose_worker in OpenCode or choose_worker_placement in Worker Planner. Flag any disagreement before proceeding.",
    steps,
    recovery,
    `Propose this local check without running it.\n${nextCheck}`,
    proof,
    `Guide\n${guide}`,
    path === "compare_hosted" && `If you need a sample, propose the offline stock comparison in the linked workspace. For a lost reply there, use the original apps/web. Check demo-1 with node demo.mjs read compare. Only route-demo-1 uses GET. Stop if unsure.\n${element("workspace-guide").href}`,
    !query.hidden && `For your own TypeScript query on live PostgreSQL tables\n${query.href}`,
    "Use synthetic input only. Leave credentials, real records, hosting and deployment alone. Keep the check free. Ask before making changes, installing anything or sending data elsewhere.",
  ].filter(Boolean).join("\n\n");
}

function resetCopy() {
  element("copy-prompt").disabled = !canCopy;
  element("copy-status").textContent = canCopy ? "" : `The copy button isn’t available in this browser. ${manualCopy}`;
}

async function copyPrompt() {
  const status = element("copy-status");
  // Allow one write at a time so an older one can't replace a newer one.
  if (copying) {
    status.textContent = "Still copying. Wait for this copy to finish.";
    return;
  }
  const text = element("prompt").textContent;
  copying = true;
  status.textContent = "Copying the prompt.";
  try {
    await navigator.clipboard.writeText(text);
    status.textContent = element("prompt").textContent === text
      ? "Prompt copied. Paste it into your coding agent."
      : "Your answers changed during the copy. Copy the prompt again.";
  } catch {
    status.textContent = `Couldn’t copy the prompt. ${manualCopy}`;
  } finally {
    copying = false;
  }
}

function refresh() {
  const facts = Object.fromEntries(fields.map(key => {
    const value = element(key).value;
    return [key, value === "true" ? true : value === "false" ? false : value];
  }));
  const choice = choose(facts);
  const { path, reason, nextCheck, guide } = choice;
  const [title, label] = choices[path];
  element("verdict").textContent = title;
  element("reason").textContent = reason;
  element("check").textContent = nextCheck;
  element("guide").textContent = label;
  element("guide").href = guide;
  const compare = path === "compare_hosted";
  element("compare-local").hidden = !compare;
  element("trial-receipt").hidden = !compare;
  element("trial-cost").hidden = !compare;
  element("trial").hidden = !compare;
  element("rehearsal").hidden = !compare;
  element("handoff").hidden = path !== "local_worker";
  // The import example keeps its files and SQLite databases on one machine.
  element("csv-import").hidden = path !== "local_worker";
  const localTypeScript = path === "local_worker" && facts.calculation === "standalone_typescript";
  element("local-function").hidden = !localTypeScript;
  element("workspace-worker").hidden = !localTypeScript && !compare;
  element("workspace-title").textContent = compare ? "Compare a stock forecast offline" : "Try a Fetch route in a workspace";
  element("workspace-compare").hidden = !compare;
  element("workspace-route").hidden = !localTypeScript;
  element("postgres-query").hidden =
    path !== "database_queue" || facts.calculation !== "other" || facts.jobSize === "large";
  element("postgres").hidden = path !== "database_queue";
  element("postgres-setup").hidden = path !== "database_queue";
  element("drizzle-worker").hidden = path !== "database_queue";
  element("drizzle-pg-boss").hidden = path !== "existing_queue";
  element("cherry-disk").hidden = path !== "database_queue";
  element("cherry-prompt").textContent = path === "database_queue" ? [
    "Call only choose_worker_placement on Worker Planner with these facts. Stop if unavailable. Don’t read files, run commands or start jobs.",
    JSON.stringify(facts),
    "Call it again changing only sharedPrivateDisk to true. Show both paths and explain what must survive a restart.",
  ].join("\n") : "";
  element("summary").textContent = title;
  element("prompt").textContent = promptFor(facts, choice);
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

element("copy-prompt").addEventListener("click", copyPrompt);
element("report-limit").addEventListener("change", showComparison);
showComparison();
example.addEventListener("change", () => {
  showExample(example.value);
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
