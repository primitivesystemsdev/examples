# How do I add a first background worker to a web app?

**90-second report, 10-second request?** Save the owner, a stable request ID and the approved input before returning HTTP 202. A separate worker can finish after the app exits. Check access again when someone reads the result.

**Already submitted or unsure?** Skip setup and retries. [Restoring SQLite?](#did-my-request-save) Check for orphaned journal files before opening the queue. Check the same owner, ID, revision and input in the original store. Use the [Node queue](#did-my-request-save), [invoice POST confirmation](#recover-a-lost-http-reply), [FastAPI receipt](../python/first_worker/app_jobs/README.md#check-a-saved-report-after-a-500), [Python ZIP](../python/own_calculation/ZIP.md#already-started-or-lost-the-reply), [checkout receipt](../python/own_calculation/README.md#check-the-receipt) or [hosted records](../examples/bring-a-job/TERMINAL.md#read-the-original-records). Stop on uncertainty. Never resubmit to check.

| Your setup | First step |
| --- | --- |
| A queue already meets the deadline, including wait time | Keep it. [Check that one job finishes without a second request](#will-the-job-finish-if-the-customer-never-retries). |
| One standalone TypeScript report and no queue yet | [Compare a result you can check by hand](standalone-report.md) before choosing a worker. |
| Python or FastAPI on one persistent disk | [Try a Python worker](#try-a-python-worker) with SQLite. Use BackgroundTasks for short callbacks you can afford to lose. |
| Node.js on one persistent disk | [Try a JavaScript function](#check-a-javascript-function-before-setup), [use your TypeScript report](#try-the-report-in-your-app) or [start with an invoice](#start-without-a-function). |
| Multiple hosts or temporary disk | Share a durable queue. For PostgreSQL try [FastAPI](../python/postgres_reports/README.md) or [TypeScript](#preview-a-live-query). For a small, non-sensitive, standalone TypeScript calculation, [compare Primitive locally](#try-your-90-second-report-on-primitive). |

Use SQLite only if both processes can write to one private directory on the same machine’s persistent disk. [Unsure where to run?](#where-should-a-90-second-report-run) For a new trial, use synthetic data and get permission for downloads, file changes and execution.

## Check a JavaScript function before setup

Already submitted or unsure? [Check the original request](#did-my-request-save). This trial uses a fresh queue.

Use your own path and export in both commands. Suppose `src/report.js` is an ES module that adds up boxes.

```js
export function buildReport({ boxes }) {
  return { cartons: boxes.reduce((sum, n) => sum + n, 0) };
}
```

**CommonJS?** Omit `export` before `function` and add `exports.buildReport = buildReport;` below it. For `report.cjs`, use `'./src/report.cjs#buildReport'` in both commands. Keep your package type unchanged. [Try a complete CommonJS example](javascript-job.md). Both `.js` and `.cjs` need a named export Node can import. Avoid `#default` and modules that export a function called `then`.

**1. Check the input.** Choose a synthetic input and a known answer. With permission, save two new files in your private, writable app root. Keep existing files intact. Limit each file, the entry and the result to 256 KiB.

| File | Example |
| --- | --- |
| `sample.json` | `{"boxes":[3,5]}` |
| `expected.json` | `{"cartons":8}` |

Use macOS or Linux, Bash or Zsh and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Get approval to download and run the CLI with npm 11. Stop if the pinned version is unavailable.

Already have a reviewed `examples` checkout beside your app? To run offline, replace everything before `--try-function` in both commands with `node ../examples/examples/first-worker.mjs`.

```sh
npx --yes --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 \
  --try-function './src/report.js#buildReport' < sample.json
```

Require exit 0 and `"mode":"review"`. Check `inputBytes` and match `entrySha256` to your file. The CLI hasn’t loaded the export. The digest covers only the entry. Review the code, imports and nearest `package.json`. Stop if anything changes.

**2. Check the answer.** Ask separately before running trusted code with your permissions. Use a pure function that logs nothing. The `--offline` flag applies only to npm. The trial creates a temporary SQLite queue inside your app and removes it on normal exit.

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 \
  --try-function './src/report.js#buildReport' --run-trusted --timeout-ms 120000 --expect-file expected.json < sample.json
```

Look for exit 0, `"before":"pending"`, `"after":"succeeded"` and `"resultMatches":true`. A wrong answer exits 1 with empty stdout. Stop on any error.

Leave a small sum inline. To keep requests across restarts, [plan a local worker](#try-the-report-in-your-app) with the same quoted path and export. Hosted staging needs standalone TypeScript.

## Try a Python worker

Run the [offline forecast](worker-start.md#try-a-python-worker) with SQLite and Python 3.11+. A fresh process should find 49,415 stockouts.

## Start without a function

On macOS or Linux, [generate a Node invoice worker](worker-start.md#start-without-a-function) in a new private folder. Keep any existing queue.

### Save an invoice request

Save three amounts once. Close the terminal and [confirm the same bytes](worker-start.md#save-an-invoice-request) before pickup. Expect 250 cents.

### Recover a lost HTTP reply

[Confirm the original invoice](worker-start.md#recover-a-lost-http-reply) as the same owner. A GET by ID alone can’t tell you which amounts were saved.

### Serve the invoice from your app

[Connect the invoice handler](worker-start.md#serve-the-invoice-from-your-app) to your router. Get the owner from the session on every request.

### Run it from your development tools

No stdin? [Pass the original file](worker-start.md#run-it-from-your-development-tools) to a worker generated by 0.26.0 or later.

## Try the report in your app

**Already tried to save?** Skip downloads, setup and resubmission. [Resume the saved report](#resume-a-saved-report) with its original ID.

**If `first-job/` exists, keep it and skip setup.** For a new report, record `pwd -P` in a private, writable app folder on persistent disk. Use macOS or Linux, Bash or Zsh, Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. Pick a pure JavaScript or TypeScript export and synthetic `sample.json` with a known answer. Use your path and export wherever commands show `'./src/report.mts#buildReport'` and check for the same value in `argv`.

<details>
<summary>No function yet? Create two small files</summary>

With permission to write files, save this as a new `src/report.mts`. Keep any existing file.

```ts
export function buildReport({ boxes }: { boxes: number[] }) {
  if (!Array.isArray(boxes) || !boxes.every(n => Number.isSafeInteger(n) && n >= 0)) {
    throw new Error("Expected boxes to be a list of nonnegative whole numbers.");
  }
  return { cartons: boxes.reduce((sum, n) => sum + n, 0) };
}
```

Save this as a new `sample.json` in the app directory.

```json
{"boxes":[3,5]}
```

The answer should be `{"cartons":8}`. Keep a sum this small inline in a real app.

</details>

**Review the input.** Get approval to download and run the CLI. This checks the path and input without loading the app. Keep the same quoted export and sample. Run each step separately.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --try-function './src/report.mts#buildReport' < sample.json
```

Require `"mode":"review"`. Check `inputBytes` and match `entrySha256` to the reviewed source. That digest covers only the entry file. [Rejected input?](check-job-input.md#recover-a-rejected-function-sample)

**Save the plan.** Ask to write a new private `worker-plan.json`. Keep it out of Git. Preserve stdout exactly, including the final newline. On any error, stop and keep all files.

```sh
(umask 077 && set -C && npx --yes --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 --plan-function './src/report.mts#buildReport' > worker-plan.json) && cat worker-plan.json
```

Require `schemaVersion: 1`, `stop: true`, `setupAuthorized: false`, the same `entrySha256` and this `argv`.

```json
["--init","--from","./src/report.mts#buildReport"]
```

Review each path, byte count and SHA-256 in `files`. Never run `argv` automatically. Stop if `first-job/` appears. If the source changes first, review a fresh plan under a new name. Get separate setup approval.

```sh
npx --workspaces=false --ignore-scripts --offline @primitivesystemsdev/first-worker@0.104.0 --init --from './src/report.mts#buildReport'
```

**Check the inactive worker.** Skip setup’s `demo-1`. Before editing or running anything in `first-job/`, compare it with the saved plan.

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 --check-function-setup './src/report.mts#buildReport' < worker-plan.json
```

Require exit 0 and exactly this JSON.

```json
{"schemaVersion":1,"stop":true,"setupAuthorized":false,"planMatches":true,"checkedFiles":12}
```

On mismatch, stop. Keep the plan and folder. Check the CLI version, export, original plan bytes and any extra or changed files. Leave the worker inactive until you can explain the difference.

Match `spec` and `sha256` in `first-job/job.json` to the reviewed export and digest. Review imports and dependencies separately. Get permission to [load the module and its imports](../examples/first-worker-package/README.md#check-the-module-and-save-one-report) with your privileges.

```sh
node first-job/worker.mjs check-module
```

Require exit 0 and `{"status":"loaded"}`. With approval, save once in the fresh queue with no worker running.

```sh
node first-job/worker.mjs request report-1 < sample.json
```

Wait for the save process to exit, then close the terminal.

### Resume a saved report

Check `pwd -P` against the saved app path and verify the original disk. Skip `--check-function-setup`. It expects an inactive worker and rejects the `requests.sqlite` file a save creates.

Keep the original worker path, ID and exact input bytes, including any final newline. Stop if unsure. Two IDs can match the same file. If you saved `demo-1`, for example, replace `report-1` in **every** command.

In each new shell, confirm again even if the last receipt said `pending`. Run this read-only check alone (0.11.0+).

```sh
node first-job/worker.mjs confirm report-1 < sample.json
```

Require the original ID and a JSON status of `pending` or `succeeded`. Stop on errors or `conflict` even at exit 0. For status alone, stop here. Before 0.21.0, follow the [older commands](worker-function.md#older-workers).

- `succeeded` — Skip pickup and read the answer with `result-checked`.
- `pending` — If a worker is running, wait for it and its child to exit and confirm again. With approval, pick up once only if still pending and no worker or child is active.

```sh
node first-job/worker.mjs work-checked report-1 --timeout-ms 120000 < sample.json
```

After an error, timeout or lost reply, confirm again before considering another pickup. Only after `succeeded`, read the result and compare it with the known answer (`{"cartons":8}` for the sample).

```sh
node first-job/worker.mjs result-checked report-1 < sample.json
```

**Standalone TypeScript and no persistent host?** [Preview a Primitive job from `report-1`](#check-report-1-before-staging) without running the calculation again.

**Next request?** [Connect the route](#return-202-from-a-node-route) or try the two terminals below.

<details>
<summary>Wait for one more request</summary>

Use a fresh `report-2` ID with no pending jobs or active worker. Get approval for any incoming job before waiting up to a minute.

```sh
node first-job/worker.mjs serve --timeout-ms 120000 --max-jobs 1 --idle-timeout-ms 60000
```

After `Ready.`, submit once from a second terminal in the same folder.

```sh
node first-job/worker.mjs request report-2 < sample.json
```

After the worker exits, check the receipt, even if the save reply was lost.

```sh
node first-job/worker.mjs confirm report-2 < sample.json
```

If the wait expired, never resubmit. Only for a matching `pending` receipt, with approval and no worker or child active, run `node first-job/worker.mjs work-checked report-2 --timeout-ms 120000 < sample.json` once. After an interruption, confirm again. Read the answer only after `succeeded`.

```sh
node first-job/worker.mjs result-checked report-2 < sample.json
```

To process more jobs, [keep the worker running](../examples/own-function/CONTINUOUS.md#keep-the-worker-running) on the same machine.

</details>

<details>
<summary>Your own function, Next.js or hosting</summary>

- **Your own function.** Use the same quoted path and export in every command and expect them in `argv`. Include extensions in relative imports. Use `.mts` for ESM TypeScript inside a CommonJS package. Allow 120 seconds for a 90-second report.
- **[Next.js route folders](../examples/first-worker-package/README.md#nextjs-route-folders).** Quote the full path, for example `'./app/(dashboard)/reports/[id]/report.mts#buildReport'`. Replace `./app/` with `./src/app/` if needed.
- **Considering hosting for standalone TypeScript?** [Check for runtime imports](../examples/first-worker-package/README.md#can-this-function-run-on-its-own) and [check input limits before saving](#try-your-90-second-report-on-primitive). A [paid Next.js run](../examples/next-hosted-report/README.md) needs separate approval.

</details>

<details>
<summary>Time the function without keeping a worker</summary>

Review the function and imports. Ask separately to download and execute with your permissions. Timing and pickup each run the calculation.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --try-function './src/report.mts#buildReport' --run-trusted --timing --timeout-ms 120000 < sample.json
```

Expect `"after":"succeeded"` and check `result`. `calculationMs` includes waits. Above 10,000 ms the calculation alone missed the deadline. A clean run removes its temporary queue. Keep interrupted `.first-worker-try-*` folders private. Never look up `try-1` in another queue.

</details>

## Where should a 90-second report run?

[Check seven facts](worker-placement.md#where-should-a-90-second-report-run) before picking a host. Does the report need live rows, or can the app save the input up front?

### Preview a live query

A customer closes the tab after ten seconds. The report takes ninety and needs current rows. With no existing queue or private shared disk, where should the work go?

**Already tried a save?** [Check the same request](../examples/postgres-report/README.md#check-the-request) first. If a deployment stopped partway through, [check the stopped files](../examples/postgres-report/README.md#check-a-worker-after-an-interrupted-deploy) before running code from that folder.

For a new report, use Node 24.24+ on 24.x or 26.15.1+ on 26.x with npm 11. With permission, try this sample. npm can download the CLI.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.77.0 --where --demo query
```

Look for `database_queue`. The preview uses sample facts. It doesn't inspect your app, create a worker or open a database. Keep any queue that meets the deadline.

**No query file yet?** Keep any existing `postgres-worker/` and skip setup. For a new trial, ask before creating files. Run this once in an empty private folder.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.77.0 --init --postgres --bills
```

Stop on error. Review `postgres-worker/server/query.mts`. With approval, follow **Prepare a disposable database** in `postgres-worker/README.md`. Alice’s saved count should be two. For an existing query, [use your own file](../examples/postgres-report/README.md#use-a-local-file) instead.

## Start a worker before the first request

[Run the waiting worker demo](worker-start.md#start-a-worker-before-the-first-request) with GitHub CLI. Check that the worker was ready before the app saved `wait-1`.

## Try a worker without cloning this repository

[Replay a crash with npm](worker-start.md#try-a-worker-without-cloning-this-repository). Reusing the ID leaves one record. Changing it leaves two identical CSVs.

### Recover a lost reply with GitHub CLI

[Simulate a lost reply](worker-start.md#recover-a-lost-reply-with-github-cli) in a temporary queue. For a real hosted job, [read the original records](../examples/bring-a-job/TERMINAL.md#read-the-original-records).

## Where will the worker run?

A browser worker can stop with the tab. Only send code and data the user may see. [Compare a browser worker, private disk and PostgreSQL](worker-placement.md#where-will-the-worker-run) for your stack.

### Finish a CSV after closing an Expo Web tab

Leave Expo running and [finish November in Node](worker-placement.md#finish-a-csv-after-closing-an-expo-web-tab). If the reply disappears, choose **Check saved request**.

## Move a TypeScript function out of the request

[Wrap an existing export](worker-function.md#move-a-typescript-function-out-of-the-request) and check its saved answer before changing a route. Keep the original code for pending jobs.

### Start a report inside your app without cloning

[Try 20 synthetic timings](worker-function.md#start-a-report-inside-your-app-without-cloning) in a new folder. The 95th percentile should be 260 ms, with two requests over budget.

### Try your function before setup

[Try a reviewed standalone report](worker-function.md#try-your-function-before-setup) that takes under 30 seconds with GitHub CLI. The whole module runs with your permissions.

### Can the function run on its own?

[Check the named export](worker-function.md#can-the-function-run-on-its-own) without evaluating the module. Keep runtime imports in the app for the local worker.

### Save and finish one request

[Create one worker](worker-function.md#save-and-finish-one-request) in the package that owns your function. Keep the path, ID and input for the next terminal.

### Check the module and save a request

[Review and load the module](worker-function.md#check-the-module-and-save-a-request) with permission. Choose either `sample-1` or `demo-1`. Using both creates two jobs.

#### Save an existing function’s CSV

[Save the text result](worker-function.md#save-an-existing-functions-csv) to a new file. Redirecting the JSON output adds quotes.

#### Recover the Agent Skill Exchange CSV

[Check `report-1` in the original folder](worker-function.md#recover-the-agent-skill-exchange-csv) using the steps for your version. Skip setup and submission.

##### Optional file for the 0.3.0 Agent Skill Exchange exercise

Only for the completed sample, [check every character](worker-function.md#optional-file-for-the-030-agent-skill-exchange-exercise) before writing `slow.csv`. This version can’t confirm input.

### Return 202 from a Node route

[Authorize the owner and save the approved revision](worker-function.md#return-202-from-a-node-route) before replying. Check access again when serving the result.

#### Did South’s request save?

A 503 can follow a successful save. [Check both shop keys and inputs](worker-function.md#did-souths-request-save) on the original disk before doing anything else.

### What if the app loads the module but Node can't?

Node can miss a bundler alias. Keep pending jobs intact and [try a relative import in a new worker](worker-function.md#what-if-the-app-loads-the-module-but-node-cant).

### Take the finished calculation to a serverless app

Keep SQLite on the development machine. [Compare a standalone copy locally](worker-hosting.md#take-the-finished-calculation-to-a-serverless-app) before approving any upload.

#### Compare sample-1 locally

Use the original ID and bytes. [Review the three staged files](worker-hosting.md#compare-sample-1-locally) before running the copy.

#### If a match shows hostedTrialIssue

Stop even on exit 0. [Check for a null result or an artifact reference](worker-hosting.md#if-a-match-shows-hostedtrialissue) before building.

#### Stage and compare with GitHub CLI

[Stage the saved request](worker-hosting.md#stage-and-compare-with-github-cli) and keep the private path so you can check the same copy after an interruption.

##### Compare the staged job

[Run only reviewed code](worker-hosting.md#compare-the-staged-job). Require the expected job name, a local match and no warning.

#### Did GitHub CLI finish staging?

Wait for staging to stop. [Check all five files](worker-hosting.md#did-github-cli-finish-staging) against the original request without running the copy.

### Check the cost before uploading a job

[Check one reservation against a budget](worker-hosting.md#check-the-cost-before-uploading-a-job) using the saved validation and dry run. Keep the same timeout.

### Try your 90-second report on Primitive

[Compare locally with a 120-second limit](worker-hosting.md#try-your-90-second-report-on-primitive) with synthetic input. Allow up to 256 KiB for the wrapped input and 64 KiB for the inline answer.

#### Check report-1 before staging

**Possibly submitted to Primitive?** [Read the original records](../examples/bring-a-job/TERMINAL.md#read-the-original-records) only. Already staged? [Check that copy](#check-the-existing-stage).

For a JavaScript entry, keep the worker local. `--plan-stage` needs a standalone `.ts` or `.mts` file.

Once [the answer matches](#resume-a-saved-report), keep the original folder, disk, ID and exact synthetic input. Use a trusted worker generated by 0.20.0 or later. Its `confirm` and `result-checked` commands run with your permissions. For `first-job-v2/`, insert `--name v2` before `--timeout-seconds`.

Ask before running `npx`. npm may download the CLI and write logs and cache files. Leave output on screen. Shell redirection with `>` can overwrite files even on failure.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --plan-stage report-1 measure --timeout-seconds 120 < sample.json
```

Require exit 0 and one JSON plan with `schemaVersion: 1`, `timeoutSeconds: 120`, `stop: true`, `stagingAuthorized: false` and `submissionAuthorized: false`. Expect `inlineBytes: 13` for `{"cartons":8}`. Review all five paths, sizes and SHA-256 digests.

**Stop here.** On failure or mismatch, preserve the files. Don’t stage or resubmit.

Planning checks input shape, static imports and the saved answer without staging or uploading. Review dynamic imports and side effects yourself. Get separate approvals to [stage `measure`](worker-hosting.md#try-your-90-second-report-on-primitive), deploy and submit a paid run.

#### Check the existing stage

Before building, [verify the same stage](worker-hosting.md#check-the-existing-stage). Already submitted? [Read the original records](../examples/bring-a-job/TERMINAL.md#read-the-original-records) only.

#### Compare one hosted answer

[Start from the local match](worker-hosting.md#compare-one-hosted-answer). Get separate approvals to upload code and to send the input and spend credit.

### Decide whether to move this calculation

[Check the limits and rehearse a lost reply](worker-hosting.md#decide-whether-to-move-this-calculation). Keep live database reads in your app.

#### Check a development project before uploading

A cost check can pass without a destination. [Check the workspace, project and deployment access](worker-hosting.md#check-a-development-project-before-uploading).

### Did my request save?

**Restoring a local queue?** Stop the app and workers first. If a `-journal`, `-wal` or `-shm` file remains without its `requests.sqlite` or `first-export.sqlite`, keep the files together and find the original queue or a consistent backup. New workers from first-worker 0.42.1 on npm or gh-first-worker v1.15.0 stop in this case. Older copies stay unchanged. An empty folder can still start a new queue.

To check only, use `confirm` on a function or invoice worker generated by 0.11.0 or later. It never submits a request or runs your function. Check the original path with `pwd -P` and verify the original disk. Two queues can have the same ID and input.

Use the saved ID and original file. The raw bytes must match, including whitespace and the final newline. Pick one command and run it alone.

Saved `report-1` above? [Check it directly](#resume-a-saved-report). Otherwise, from the app package, replace `sample-1` with your saved ID. For a named worker, use its original directory instead of `first-job/`.

```sh
node first-job/worker.mjs confirm sample-1 < sample.json
```

Already inside the original trusted `invoice-worker/` or `forecast-worker/`? Skip setup. A nested copy starts a separate queue. For the terminal sample, run `node first-job/worker.mjs confirm demo-1 < sample.json` there. For an editor task or HTTP request, check its own receipt instead.

From the parent folder instead, use the command below for the invoice. For a forecast, use `./forecast-worker/` in both paths.

```sh
node ./invoice-worker/first-job/worker.mjs confirm demo-1 < ./invoice-worker/sample.json
```

Read the JSON before doing anything else. Never chain another command to `confirm` with `&&`. An ID-only `status` lookup cannot compare input.

| Reply for the expected ID | What to do |
| --- | --- |
| `pending` | The bytes and job definition match. Wait if another worker might be running. |
| `succeeded` | The request matches. Skip pickup. |
| `conflict` | The bytes or job definition differ. **Stop, even though the exit code is 0.** |
| Missing ID, wrong ID or any error | Stop. No match is confirmed. Never resubmit to find out. |

For confirmation alone, finish here. For [`report-1`](#resume-a-saved-report) or [the terminal invoice](worker-start.md#save-an-invoice-request), follow the steps for that ID.

For another CLI job on 0.20.0+, keep the command that matched. Change only `confirm` to `result-checked` for a completed result. For `pending`, with approval and no active worker or child, change only `confirm` to `work-checked` for one untimed pickup. [Need a deadline?](worker-function.md#run-a-15-minute-calculation) Stop on failure. After an interruption, confirm again.

Check the original `first-job/requests.sqlite` or the volume mounted at `first-job/state/` with `--separate-state`. Restore the original queue and code if needed. Never prepare a new queue to recover an ID. A match covers only one request.

From Node, authorize the caller and use `const reply = await readJobStatusChecked(id, bytes)` from `./first-job/client.mjs`. Continue only if `reply.ok` is true. Here a conflict is `{ ok: false, outcome: "conflict" }`. Stop on that or `unknown`. [See the complete check](../examples/first-worker-package/README.md#did-my-request-save).

Does your app already store the approved input? [Check a report after the browser closes](../examples/own-function/README.md#when-the-input-already-lives-on-your-server). The GET handler looks up the original bytes on the server and checks access again before showing the result.

A newer CLI leaves existing workers unchanged. If the generated guide lacks `work-checked`, keep the original worker, queue and instructions. Before 0.11.0 there is no `confirm`. Repeating a request can create work. Don't use it as a check.

### Queue it from your server

[Pass the saved ID and input bytes](worker-function.md#queue-it-from-your-server) to the client. On `unknown`, check the original request without submitting.

### Keep the worker running beside your app

[Start one worker per queue](worker-function.md#keep-the-worker-running-beside-your-app) on the same private disk. If it stops, check the pending jobs before restarting.

### Run a 15-minute calculation

Stop other workers and [confirm one saved request](worker-function.md#run-a-15-minute-calculation). The example allows 20 minutes including startup.

#### Older workers

A CLI update leaves generated files unchanged. [Check which versions support both an input check and a timeout](worker-function.md#older-workers).

#### Run the whole queue

[Start the loop](worker-function.md#run-the-whole-queue) only when all pending and incoming jobs can run. The oldest goes first.

### Run an edited or second function

[Give new code its own queue](worker-function.md#run-an-edited-or-second-function). Keep the old entry, imports and storage together until pending work finishes.

#### Stage and compare a named worker

[Use the original worker name](worker-function.md#stage-and-compare-a-named-worker). Both queues can hold a request called `sample-1`.

## Start a new Node.js project on GitHub

[Use the Node template](worker-apps.md#start-a-new-nodejs-project-on-github) to save November once and verify the file after reopening the project.

## Add a local worker to an existing app with shadcn

[Choose a report or CSV worker](worker-apps.md#add-a-local-worker-to-an-existing-app-with-shadcn). Already installed? Check the original app and database before making changes.

### Finish the saved export

[Read the original ID and month](worker-apps.md#finish-the-saved-export) in the app root. Verify any existing file before considering another save.

## What if the request is a file upload or a webhook?

[Check file bytes or the original delivery](worker-apps.md#what-if-the-request-is-a-file-upload-or-a-webhook). Upload names can change between attempts.

## Queue a report from a React Router action

[Bookmark the palette report](worker-apps.md#queue-a-report-from-a-react-router-action), stop the dev server and run the worker. Expect 22 proposed changes after restart.

## Run a monthly export in Solid 2

[Close the tab while November is pending](worker-apps.md#run-a-monthly-export-in-solid-2). Finish the export in another terminal and reopen the same session.

## Run the worker from Nx Console

Still seeing `pending`? [Disable caching for status checks](worker-apps.md#run-the-worker-from-nx-console). SQLite can change without a source edit.

## Keep a worker you can edit

In a fresh app, [queue two exports and finish just November](worker-csv.md#keep-a-worker-you-can-edit). For a restored folder, [check the saved row](#save-a-csv-from-an-older-starter) first.

### Check the November total in Python

[Check 100,000 rows](worker-csv.md#check-the-november-total-in-python) against an independent total. The sample ledger shows 49,796,904 cents.

#### Check the original Claude Code Templates export

Keep the original directory intact. [Run the verified reader from a separate folder](worker-csv.md#check-the-original-claude-code-templates-export).

### Return a saved CSV from Node

Check access first. [Pass both ID and month](worker-csv.md#return-a-saved-csv-from-node) to the helper so it verifies the approved month too.

### Save a CSV from an older starter

Stop the app and workers. [Read the saved row without running the worker](worker-csv.md#save-a-csv-from-an-older-starter) before pickup. An older worker can overwrite restored data.

## Would a worker thread be enough?

[Measure the main thread’s response time](worker-placement.md#would-a-worker-thread-be-enough). If the file must survive an app restart, save the request first.

## Will the job finish if the customer never retries?

Already sent it? Skip setup. Confirm [the query ID and input](../examples/postgres-report/README.md#check-the-request) or [the request ID and month for monthly orders](../examples/postgres-worker/route.md). For an approved statement, save the original rows. If later edits should count, [preview a query](#preview-a-live-query) or [run your slow query on live PostgreSQL](../examples/postgres-report/README.md#use-your-own-tables). In a new trial, [test pickup after the caller exits](worker-placement.md#will-the-job-finish-if-the-customer-never-retries) without retrying.

### Did my node-cron task save the request?

A timeout can follow a successful save. Pause the scheduler and worker, then [check the original input and ID](worker-placement.md#did-my-node-cron-task-save-the-request).

## See what happens when the worker stops

[Compare two retries](worker-placement.md#see-what-happens-when-the-worker-stops) after the worker saves the CSV but loses the reply. Count records even if both files match.

## Pick an app

[Try a report in Next.js, FastAPI, Slack or another app](worker-apps.md#pick-an-app) and check who can read it after a restart.

## Choose where the job runs

Keep a queue that meets the deadline. [Test pickup without a retry](#will-the-job-finish-if-the-customer-never-retries). For a small, non-sensitive snapshot, [check the TypeScript limits and input](worker-placement.md#choose-where-the-job-runs) before considering Primitive.
