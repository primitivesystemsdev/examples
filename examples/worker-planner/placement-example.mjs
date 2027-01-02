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
  before: "Keep any existing postgres-worker/ and skip setup. For a first worker, ask before downloading or running the CLI. " +
    "Use the trusted Next.js 16 TypeScript App Router package serving the signed-in page, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. " +
    "The plan reads names only and writes no project files.",
  plan: `${cli("0.92.1")} --plan-next-report --json`,
  refused: "Require one JSON object with schemaVersion 1, stop true and setupAuthorized false. Stop on errors, missing or inconsistent fields, or any other result. " +
    "On exit 2, ok false, REFUSED_*, REVIEW_BY_HAND or workerStatus unknown, stop and read message. Never move or delete files to get a plan.",
  found: "Exit 0 can mean an existing worker. On REVIEW_EXISTING_WORKER or workerStatus existing, keep the original worker, database and route. Skip setup.",
  missing: "Only on exit 0 with ok true, nextStep REVIEW_BEFORE_SETUP and workerStatus missing, review route, panel, client, access and every review item. " +
    "Check code against reportPath. PLAN_REPORTS uses /reports. PLAN_API_REPORTS keeps the page and uses /api/reports. " +
    "For app/(dashboard)/reports/page.tsx alongside app/(marketing)/feed.xml/route.ts, expect PLAN_API_REPORTS. Stop on a mismatch. " +
    "Check rewrites, middleware, permissions and existing callers. Ask separately before creating inactive templates. " +
    "https://github.com/primitivesystemsdev/examples/blob/422754104dae0df7c689f46cec90ccb4b0da0347/examples/first-worker-package/README.md#add-a-background-worker-to-nextjs",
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

const readings = "https://github.com/primitivesystemsdev/examples/blob/5271473f691507f1d05b9ce0a156b50e9afcb824/python/postgres_reports/readings/";

export const fastapiCsv = {
  existingJob: "If a save may have succeeded, skip this trial and never POST again to check. " +
    "As the original owner, use GET /exports/{key} with the exact original ID on the original app and database. Do not paste the ID here. " +
    "If pending, check the original worker. Stop on an error, mismatch or 404, which can mean lost access or a missing record.",
  before: "For a new synthetic trial, ask permission to use a checkout at the revision linked below, download packages, " +
    "create and drop a test schema and let the test run one short-lived worker. Use macOS or Linux, Python 3.11+ with SQLite and uv.",
  review: `Read ${readings}RAILWAY.md#check-pickup-locally and review ${readings}test_live_service.py before running it.`,
  setup: "In python/ of that checkout, privately set TEST_REPORT_DSN for this test only. Use a disposable PostgreSQL database " +
    "and a role that can create and drop a schema. Never use an app database or paste the connection string here. With approval, run the test once.",
  test: "uv run --isolated --no-project --with fastapi==0.168.3 --with httpx==0.29.0 --with 'psycopg[binary]==3.3.11' " +
    "python -EB -m unittest -v postgres_reports.readings.test_live_service",
  expected: "Expect test_build_expire_and_stop to pass. A skipped test verifies nothing. It checks all 1,001 rows through fresh FastAPI instances, " +
    "then checks that expiry deletes the parts and keeps the receipt, and that the worker stops on SIGTERM.",
  limits: "Use synthetic data only. HTTP calls stay in memory, so a pass does not test your sign-in, data or a deployed worker. " +
    "A hard stop can leave the test schema behind. Exports above 200,000 rows end as too_large. Downloads close 24 hours after completion.",
  next: `Optional after a pass. ${readings}RAILWAY.md#make-a-worker-directory shows how to stage worker files for Railway. ` +
    "Ask before copying files, then stop. Starting or deploying the service needs separate approval because it can act on every owner's requests.",
};

export const niceguiInvoice = {
  existingJob: "Already chose Save request or missed the reply? Skip setup and do not save again. " +
    "In the original folder with the original matches.db, reopen the same account and choose Check again for match-125. " +
    "If the page is closed, reconnect to the original app. Only start a stopped server. Use the command below for North or replace north with south. Opening the page never submits work. " +
    "Stop on an error, a mismatch, a missing database or No saved request. For any other job, check its exact ID in the original app and stop.",
  confirm: ".venv/bin/python invoice.py serve matches.db north",
  before: "For a new synthetic trial, ask permission to download files and packages into a fresh private folder and run a local app and worker. " +
    "Use macOS or Linux, Python 3.14 and uv on one machine with a private persistent disk.",
  review: "Download the archive and its checksum from https://github.com/primitivesystemsdev/examples/releases/tag/nicegui-invoice-69663cf1 " +
    "and verify the archive before extracting. The SHA-256 of nicegui-invoice.zip must be e458106543a1f7435aec03bff68948142519e363a0471d4e31d6e44cb13f0803. Stop on a mismatch. In the extracted app folder, review README.md, pyproject.toml, uv.lock, invoice.py and match.py. " +
    "The next command is for a new queue only. Stop if matches.db exists or any step fails.",
  setup: "[ ! -e matches.db ] && uv sync --locked --no-build --python 3.14 && .venv/bin/python invoice.py init matches.db",
  save: "Start North with the serve command above, open http://127.0.0.1:8080/ and choose Save request once. " +
    "If the reply is lost, choose Check again. After Request saved appears, close the tab and stop the server with Ctrl+C.",
  pending: "After any interruption, check the same request first. Skip the worker if the answer is saved. " +
    "Only if pending, with approval and no active worker, run once from the same folder.",
  run: ".venv/bin/python invoice.py work matches.db north",
  expected: "Expect Saved the match. Serve North again and expect a minimum of two invoices, 50¢ and 75¢. The CSV should end with 7,125,50 75 35,2.",
  next: "To check the second account, stop the server and serve south with the same matches.db. Expect No saved request, even though both accounts use match-125. " +
    "Save once, run the worker once with south in another terminal and choose Check again. Expect three invoices, 25¢, 40¢ and 60¢. North should still show two.",
  limits: "Use only the supplied synthetic data. North and South are not real sign-ins. Anyone who can reach the port acts as the selected account, so keep it on loopback. " +
    "A real app must authenticate and check access on every read, save and download. A calculation can run twice after an interruption, so keep it free of external writes.",
};

export const lambdaForecast = {
  existingJob: "Existing job? Check it before anything else and skip this trial. As the original owner, use only GET /reports/{id} " +
    "with the original ID in the original authorized app. Never POST again. Do not paste the ID here. " +
    "Stop on an error, 404 or 409 unknown. None proves a new submission is safe.",
  before: "For a new synthetic trial, ask permission before downloading the ZIP, installing packages and running the tests. " +
    "Use macOS or Linux, Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11.",
  review: "With approval, download https://github.com/primitivesystemsdev/examples/releases/download/lambda-forecast-f91d82dc/lambda-forecast.zip " +
    "and verify SHA-256 ee94d211a4cff3eb3eceb2d15636f1b58abf35789eff95734920e4994bc3c314 before extracting. Stop on a mismatch. " +
    "Extract into a new private folder and open lambda-forecast/. Review README.md, package.json and package-lock.json before installing. " +
    "Run both commands below from lambda-forecast/. Only installation needs npm access. Read the pinned guide at " +
    "https://github.com/primitivesystemsdev/examples/blob/f91d82dc49c53a02f836486612ca219be9c599cc/examples/lambda-forecast/README.md",
  setup: "npm ci --ignore-scripts --no-audit --no-fund --no-workspaces",
  test: "node --test --test-concurrency=1 examples/lambda-forecast/*.test.mjs",
  expected: "Expect 14 tests to pass offline. After a lost 202, one read recovers 379 stockouts in 1,000 years without a new submission. " +
    "If the run ID is missing, the read returns 409 unknown.",
  limits: "Use no AWS or service credentials and deploy nothing. The tests replace network calls, so a pass does not prove a live API, sign-in, table or hosted job. " +
    "Stop after the tests. Hosting is not part of this trial and needs separate approval.",
};

const functionCli = cli("0.82.1");
const reportFunction = "'./src/report.mts#buildReport'";

// Checks an existing function in place. No step creates a worker.
export const typescriptFunction = {
  existingJob: "Could this report already have been submitted? Stop and skip every step below. " +
    "As the original owner, use only a read-only check in the original app with the original ID. Do not submit again. " +
    "Never send IDs, files, code, real inputs or secrets through this tool.",
  before: "Open the private app package on your development machine. " +
    "--run-trusted creates .first-worker-try-* here, so the package directory must be writable. Access to /tmp alone is insufficient. " +
    "Ask permission to download the CLI and run two local checks. " +
    "Each command may download it. --yes skips the npm prompt. Use Bash or Zsh, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x.",
  setup: `${reportFunction} and sample.json are only illustrations. Use your real local paths, a standalone TypeScript export and a synthetic, non-sensitive input you know. ` +
    "Write down the correct answer. Keep the entry, input and local JSON result within 256 KiB each.",
  checkInput: `${functionCli} --check-stage-input < sample.json`,
  inputResult: "Expect ok true. This checks input limits. It cannot check privacy or your function. " +
    "On any failure, stop. For JSON errors inspect the original bytes with --check-input. " +
    "For mismatched items, compare the item named in the error with item 1. Fix only a new sample and check again. Leave a top-level list unwrapped.",
  checkFunction: `${functionCli} --try-function ${reportFunction} < sample.json`,
  functionResult: "Expect mode review, entrySha256 and inputBytes. This never loads or runs your code. " +
    "It cannot check that the export exists or that imports work. Stop on any error. The digest covers only the entry.",
  review: "Review the function and all its imports. Does it need the network, files, secrets, native code, framework APIs or side effects? Stop. " +
    "Otherwise get separate explicit approval to run it. Review changes again before execution. " +
    "--run-trusted executes top-level code with your permissions. It uses a temporary local queue. A timeout cannot undo side effects.",
  run: `${functionCli} --try-function ${reportFunction} --run-trusted --timeout-ms 120000 < sample.json`,
  expected: "Use the same unchanged synthetic input. Expect before pending, after succeeded and one completed job. " +
    "Compare result with the answer you wrote down, then stop. Never use try-1 to recover a real job. A hard stop may leave .first-worker-try-* behind.",
  limits: "A local match does not test recovery, hosting or the hosted trial’s 64 KiB limit for a non-null inline result. " +
    "This check requires no worker setup, saved job, staging, upload, network job, account or spending. Ask separately before any of those.",
};

// A millisecond timestamp can be valid local JSON but exceed the hosted schema's range.
export const localTypescriptFunction = {
  ...typescriptFunction,
  existingJob: typescriptFunction.existingJob + " For a saved First Worker job, follow the original worker README's confirm step " +
    "on the same disk with the original ID and exact input bytes. Stop on conflict even at exit 0.",
  checkInput: `${functionCli} --check-input < sample.json`,
  inputResult: "Expect exit 0 and ok true. This checks JSON and the local input limit. " +
    "It cannot verify privacy, your function or hosted eligibility. Stop on any error. Keep the sample unchanged.",
};

// For the first saved report, leave the new worker inactive until its files match the reviewed plan.
const setupPackage = "@primitivesystemsdev/first-worker@0.100.0";
export const typescriptSetup = {
  existingJob: "Already tried saving, lost the reply or unsure? Skip setup. As the original owner, make only a read-only check in the original app and stop. " +
    "For First Worker, follow its README's confirm step on the original disk and queue with the same ID and exact input bytes. " +
    "Require that ID and pending or succeeded. Stop on conflict even at exit 0. Never resubmit to check. " +
    "If any queue or first-job/ exists, keep it and stop.",
  before: "Open the trusted app package on the private persistent disk shared with the worker. Use macOS or Linux, Bash or Zsh, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. " +
    `${reportFunction} illustrates an existing pure export. Keep paths, code, input and the plan private. ` +
    "These steps load no app code, submit no job and need no Primitive account.",
  beforePlan: "Ask separately to read local files, download and install First Worker 0.100.0, and write worker-plan.json at an unused private path. " +
    "Use 0.100.0 throughout. Stop if unavailable. --yes skips the npm prompt. Run one command at a time. " +
    "On error, interruption or a lost reply, stop and keep even partial files. Never repeat setup.",
  plan: `(umask 077 && set -C && npx --yes --workspaces=false --ignore-scripts ${setupPackage} --plan-function ${reportFunction} > worker-plan.json) && cat worker-plan.json`,
  review: "Keep the exact stdout including its final newline out of Git. Require exit 0, schemaVersion 1, stop true and setupAuthorized false. " +
    "Match entrySha256 to the SHA-256 of the reviewed source. Under files, review path, bytes and sha256 for all 12 files proposed in first-job/. " +
    'For this example require argv exactly ["--init","--from","./src/report.mts#buildReport"]. Review imports separately. Stop on any mismatch.',
  beforeSetup: "The plan grants no permission. Get separate explicit approval for setup and each proposed write. " +
    "Stop if first-job/ now exists. If the source changed, stop and ask to review a new plan under a fresh name.",
  setup: `npx --workspaces=false --ignore-scripts --yes ${setupPackage} --init --from ${reportFunction}`,
  beforeCheck: "Skip the printed demo-1 steps. Only after successful setup, leave the new default first-job/ inactive and check it offline with permission. " +
    "Use the same CLI version, export and original plan. Stop for an older, named, separate-state or active worker.",
  check: `npx --offline --workspaces=false --ignore-scripts ${setupPackage} --check-function-setup ${reportFunction} < worker-plan.json`,
  expected: 'Require exit 0 and exactly {"schemaVersion":1,"stop":true,"setupAuthorized":false,"planMatches":true,"checkedFiles":12}. ' +
    "On a mismatch keep the folder and plan untouched. Stop even on success, before edits, check-module or submission. " +
    "A match covers only the entry and generated files. Only after a match and fresh approval, follow the guide with synthetic sample.json.",
  guide: "https://github.com/primitivesystemsdev/examples/blob/6a98cc6f34ee6cbff1bad7c8516aa70de2202511/examples/first-worker-package/README.md#check-the-module-and-save-one-report",
};

export const pythonGuide = "https://github.com/primitivesystemsdev/examples/blob/ac1ce79f401b0971e35b54628e790f27b541ac34/python/own_calculation/README.md#start-with-the-source-zip";

// Recover from the original extraction or checkout. Only a new trial needs the ZIP.
export const pythonFunction = {
  existingJob: "Already started this trial, or unsure? Do not run it again. With permission to read the original files, run only the check below and stop. " +
    "Work beside the original trial.py in the extracted python-calculation-trial/ or the checkout's python/own_calculation/. " +
    "Set module, case_file and trial to the original absolute paths of the Python file, JSON case and trial folder. For an older checkout, case_file points to the file you used as case. " +
    "The check never imports your calculation. If it cannot confirm the trial, the outcome is unknown. Keep the folder and stop. " +
    "For a report saved in your app, GET its original URL as the original owner instead. Never send paths, code, input or credentials through this tool.",
  confirm: 'python3 -ISB trial.py check "${module:?}" "${case_file:?}" "${trial:?}"',
  before: "For a new synthetic trial, ask permission before downloading, installing, reading local files or running any code. " +
    "Use macOS or Linux, Bash or Zsh, shasum and a trusted CPython 3.11+ environment with SQLite, FastAPI, Pydantic 2 and HTTPX.",
  review: "Read the ZIP instructions at " + pythonGuide + " then download this file to a new private folder outside your app and source control.\n" +
    "https://primitivesystemsdev.github.io/examples/trials/e458b07f4e7c/python-calculation-trial.zip\n" +
    "In that folder, verify and extract once. Stop on any error. Stay in the extracted folder. Review README.md, trial.py and report_jobs/ before tests. " +
    "Missing packages? The guide's optional uv setup includes the tests. If you use it, skip the test command below and use ./.trial/env/bin/python for run only.",
  setup: "printf '%s  %s\\n' 'e458b07f4e7c566346feae36a3af7cbdaecb4ab89567d66fd150190e8aaa477f' python-calculation-trial.zip |\n" +
    "  shasum -a 256 -c - &&\n" +
    "  mkdir -m 700 calculation-lab &&\n" +
    "  python3 -ISB -m zipfile -e python-calculation-trial.zip calculation-lab &&\n" +
    "  cd ./calculation-lab/python-calculation-trial",
  test: "python3 -EsB -m unittest -v report_jobs.test_jobs",
  next: "Continue only if all eight tests pass. With approval, read your module and all its imports. " +
    "It needs a synchronous calculate(batch) that takes and returns a nonempty JSON object. " +
    "Stop if it uses relative imports, app startup code, writes, network calls or subprocesses. " +
    "Create a synthetic JSON case with only input and expected, each a nonempty object up to 64 KiB. Work out expected independently. " +
    "Set module and case_file to absolute file paths and trial to a new absolute folder path that does not exist. " +
    "Get separate approval to run the module. Its top-level code also runs, with your permissions and no sandbox. " +
    'Skip this line for your own function. Only for the included carton example, use these settings in the extracted folder.\nmodule="$PWD/cartons.py" case_file="$PWD/cartons.json" trial="$PWD/carton-trial"',
  run: 'python3 -IB trial.py run "${module:?}" "${case_file:?}" "${trial:?}"',
  expected: "Run once. Expect the elapsed time, then JSON that matches expected. The carton example gives 3 cartons and 11 empty slots. " +
    "Keep the original files and trial.json. After an error, timeout or lost reply, keep the folder and use only the check above.",
  limits: "This local trial uses simulated sign-in and temporary SQLite. It does not test your app's sign-in, validation or permissions. " +
    "It cancels after 120 seconds but cannot undo side effects. Keep the trial folder private because it holds your module and result. " +
    "Stop here. Wiring FastAPI needs separate approval.",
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
