// Fixed instructions only. Nothing here runs, and no caller input is interpolated.
// Key order is reading order: describeExample prints the values as they appear.
const cli = version => `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@${version}`;
const forecastCli = cli("0.64.0");
const worker = action => `node forecast-worker/first-job/worker.mjs ${action} demo-1 < forecast-worker/sample.json`;
const permission = "For a new demo, ask permission to create an empty private folder, download the CLI, run these commands and run the generated code. " +
  "Use that folder for every command, with Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11.";

const forecast = {
  existingJob: "Existing job? Skip setup. Check the original ID and input in the worker that saved it. " +
    "Already tried saving demo-1? Do not save it again. Use confirm below in the original folder with unchanged files. " +
    "Stop on an error, missing ID or conflict, even with exit 0.",
  before: `${permission} Use Bash or Zsh. Each npx command may download the CLI. The synthetic forecast simulates 10,000 months with 350 units in stock.`,
  setup: `${forecastCli} --init --forecast`,
  review: "Review forecast.ts, sample.json and first-job/job.json in forecast-worker/. Then save demo-1 once.",
  save: worker("request"),
  reopen: "Reopen the folder containing forecast-worker/ to confirm. A bare first-job/ can point to a different queue.",
  confirm: worker("confirm"),
  pending: "If succeeded, skip work-checked. If pending, wait for any active worker. Only if pending with no active worker, run work-checked once and confirm again even if work-checked fails. After an interruption, confirm first.",
  run: worker("work-checked"),
  succeeded: "Only after confirm reports succeeded, read the result.",
  result: worker("result-checked"),
  expected: "Expect 10,000 trials, 623 stockouts and a total shortfall of 9,774.",
};

const comparison = {
  ...forecast,
  beforeStage: "Once the result matches, stage a local copy. Stop if forecast-worker/review already exists or if staging fails. Never compare an old or partial copy.",
  stage: `(cd ./forecast-worker && ${forecastCli} --stage-job demo-1 measure review < sample.json)`,
  beforeCompare: "Read all three files in forecast-worker/review/jobs. Then compare locally. This uploads nothing.",
  compare: `${forecastCli} --compare-job forecast-worker/review < forecast-worker/sample.json`,
  match: "Expect mode local, matchesSavedResult true and job measure. Stop here. Hosting or uploading needs separate approval.",
};

export const savedBills = {
  existingJob: "Already tried saving? Skip setup and never repeat a save to check. Confirm the original owner, ID and input in the original app. " +
    "For this trial only, keep saved-report-demo/ and run node installed.mjs confirm in the original saved-bills folder. Stop on errors.",
  before: "For a new synthetic trial, ask permission to download, install and start one synthetic request in an empty private folder. Stop on errors. " +
    "Use macOS or Linux, Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11.",
  review: "Download saved-bills.zip from https://github.com/primitivesystemsdev/examples/releases/tag/saved-bills-8430bb14 " +
    "and verify SHA-256 36649b7189defec49ca263d57c135687bb0d6d735d507f70f2ee0be7d8003d56 before extracting. " +
    "Open saved-bills and review installed.mjs and package-lock.json. Only installation needs npm access.",
  setup: "npm ci --workspaces=false --ignore-scripts --no-audit --no-fund",
  save: "node installed.mjs start",
  reopen: "Expect pending. Even if the reply is lost, reopen the same folder and check first.",
  confirm: "node installed.mjs confirm",
  pending: "Skip pickup if succeeded. Only for pending with now=2, review query.mts, schema.sql and queue.mjs under saved-report-demo/postgres-worker/server/. Get approval for one worker pass. Run one command at a time.",
  run: "node installed.mjs work",
  expected: "Run node installed.mjs confirm again. Expect succeeded with saved=2 and now=2. The README shows how a later payment changes only the fresh count.",
  limits: "This single-user PGlite trial uses local disk. Keep customer data out. Your app and worker still need the same PostgreSQL primary.",
};

const databasePreview = {
  existingJob: "Check for an existing job first. If you already tried saving one, skip setup. " +
    "Confirm the original ID and input in the original worker's database under the original owner.",
  before: "These commands only preview the sample orders route. Skip them for your own query. " +
    `${permission} This preview needs no database, service or pg package.`,
  setup: `${cli("0.52.0")} --init --postgres`,
  review: "Read the generated files in postgres-worker/. Then run the route test, which uses synthetic requests.",
  test: "node --test postgres-worker/server/route.test.mjs",
  expected: "Expect the tests to pass. They check that requests without an owner, wrong methods, unknown paths, non-JSON requests, invalid input and oversized bodies are rejected.",
  limits: "A pass does not save a job, run a worker or test a database, your sign-in, access to saved results or crash recovery.",
  next: "To save a test job, get separate approval for a disposable local database. For a new demo, follow README.md and SERVICE.md in postgres-worker/server/.",
};

// A plan for an existing app. The generic database preview starts in an empty folder.
export const nextReport = {
  recovery: "Already tried saving? Skip planning and setup. Keep the original route and database. " +
    "As the same user in the same account, call await orderReport(id, month).confirm() with the original ID and month. " +
    "In the November demo leave the box unchecked and choose Check report. Never resubmit or paste IDs here.",
  before: "For a new report, ask before downloading or running the CLI. Use the trusted Next.js 16 TypeScript App Router package, " +
    "npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. The planner reads names only and writes no project files.",
  plan: `${cli("0.71.0")} --plan-next-report`,
  refused: "On REFUSED_* (exit 2), an error or unfamiliar output, stop. Do not run setup.",
  found: "If the Worker line says found, keep the worker and skip setup even with a route plan.",
  missing: "If the Worker line says missing with PLAN_REPORTS (/reports) or PLAN_API_REPORTS (/api/reports), " +
    "review rewrites, middleware and existing callers. Ask separately before creating inactive templates. " +
    "https://github.com/primitivesystemsdev/examples/blob/34aaa281caf3451b4cc0d8b3b7ed33d81fb505d8/examples/next-postgres/README.md#add-one-app-router-route",
};

const examplesRepo = "https://github.com/primitivesystemsdev/examples/blob/main/examples";
const latencyWorker = action => `node ../my-report/first-job/worker.mjs ${action} < ../my-report/sample.json`;

export const fastifyReport = {
  existingJob: "If a save may have succeeded, skip setup and never save again to check. " +
    "Use the original app, owner and approved snapshot. For this trial only, check build-1 in the original app directory with unchanged sizes.json.",
  check: "node approved.mjs check",
  before: "For a new synthetic trial, ask permission to create files, download packages and run local code. " +
    "Follow the approved build setup below with @primitivesystemsdev/first-worker@0.77.0. " +
    "The app imports @primitivesystemsdev/first-worker/fastify. Keep the app and worker on one private persistent disk.",
  guide: `${examplesRepo}/fastify-report/README.md#save-an-approved-build-report`,
  review: "No checkout? Get approved-build.zip and SHA256SUMS from https://github.com/primitivesystemsdev/examples/releases/tag/approved-build-ee2c25ce and verify the ZIP. " +
    "Follow the extracted README through setup. Review approved.mjs and the generated worker. Save once with approval. " +
    "The trial uses app.inject on /builds/report without opening a port. It ignores the POST reply and checks with GET.",
  save: "node approved.mjs save",
  pending: "Check first after any interruption. Stop on errors or uncertain status. Skip pickup if succeeded. " +
    "Only if pending, with approval and no active worker, run once from the same app directory.",
  run: "node first-job/worker.mjs work-checked build-1 < sizes.json",
  expected: "Check again with node approved.mjs check. Expect succeeded, deltaBytes 800, other_viewer_denied and revoked_during_read_denied. " +
    "The trial simulates sessions. A real app must verify ownership on every lookup and approval and CSRF on save.",
};

// First SvelteKit latency report. Recovery comes before setup in both plans.
export const svelteReports = {
  local_worker: {
    existingJob: "Already tried saving latency-1? Skip setup and do not save again. Choose Check result in the original app, " +
      "or run confirm below from app/ with unchanged files. If the original worker is report-worker/, use the guide's confirm command instead. " +
      "If pending, check for an active worker before pickup. If succeeded, skip the worker. Stop on an error, missing ID or conflict.",
    confirm: latencyWorker("confirm latency-1"),
    before: "For a new report, ask permission to create files, download packages and run the generated code. " +
      "Use synthetic data on one private machine with persistent local disk. Do not put this SQLite queue on a serverless host. " +
      "Follow the guide below through worker setup. It also covers existing apps.",
    guide: `${examplesRepo}/own-function/sv/README.md#start-a-new-app-with-a-report-page`,
    save: "Start Vite, open /my-report and choose Save request once. If the reply is lost, choose Check result instead of saving again. " +
      "After Saved appears, stop Vite. With no other worker running, run the next command once from app/.",
    run: latencyWorker("work-checked latency-1 --timeout-ms 60000"),
    check: "Restart Vite on the same host, open /my-report and choose Check result.",
    expected: "Expect 20 requests, a p95 of 260 ms and 2 over budget.",
  },
  compare_hosted: {
    existingJob: "Already tried to approve or submit a hosted report, or unsure? Skip the exercise. " +
      "Reopen the report only to check the original request. Do not submit again or change its ID or input.",
    originalCheck: "For a real check, sign in as the original user. Keep the app read-only and its key on the server. " +
      "Leave approval and submission to a separate operator.",
    before: "For a new synthetic exercise, ask permission to create a fresh examples checkout, install the SDK from the guide below and run one command. " +
      "Use no key and spend nothing. This permission does not cover an upload or a real job.",
    guide: `${examplesRepo}/sveltekit-hosted-report/README.md#try-a-lost-reply`,
    run: "node --no-global-search-paths examples/sveltekit-hosted-report/rehearse.mjs",
    expected: "Run it once from the checkout root. After the lost reply, expect pending, then 20 requests, p95 260 ms and 2 over budget. " +
      "Stop if it differs. A pass does not test a real hosted job.",
  },
};

// Other paths have no example.
export const placementExamples = {
  local_worker: forecast,
  database_queue: databasePreview,
  compare_hosted: comparison,
};

export function describeExample(example) {
  return Object.values(example).join("\n");
}
