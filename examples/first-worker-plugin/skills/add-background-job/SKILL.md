---
name: add-background-job
description: Add a first background worker for a slow TypeScript function, CSV or PostgreSQL report. Use for Node.js, Next.js, TanStack Start, FastAPI, Django, VS Code and lost replies.
---

# Add a first background worker

**Lost a reply or unsure?** [Check the original](#did-the-request-save). Skip setup, saves, staging and pickup.

Find the slow call, deadline and deployment. Explain the trade-offs. Check what the user approved before changing the app.

- Keep an existing queue if it meets the deadline. Check slow SQL first. Keep quick work inline.
- Keep live or sensitive data inside the approved system. See [PostgreSQL](#use-existing-postgresql) or [Python](#fastapi-or-django).
- For pure functions use SQLite if app and worker share a private, persistent disk on one host. [No shared disk?](#start-without-a-persistent-disk) No app? [Invoice](#try-a-restart-in-node) or [CSV](#try-a-csv-export).

Use synthetic data. Keep private data and keys out of chat, logs, Git and images. Check permission for downloads, writes, reads and execution. Ask separately before database changes, scheduling, upload, deployment or spend.

Use macOS or Linux, Bash or Zsh, Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. Local trials need no checkout or account. For package flags like `--init --example`, use the npx command below through `0.98.0` and replace the flags. Stop on errors.

## Use a function from the app

Pick a pure named export. Limit JSON input and output to 256 KiB each. Work can repeat. Exclude logging, email, payments, network calls and subprocesses. Timed jobs get an empty environment.

### Keep a worker

Record `pwd -P` in the trusted app package. Stop if `first-job/` exists. Prepare `sample.json` with a known answer. Never overwrite files. Quote your path and export, including Next.js paths like `'./app/(reports)/[id]/report.mts#buildReport'`. Use plain Node imports.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.98.0 --init --from './src/report.mts#buildReport'
```

Review generated files, `first-job/job.json`, entry and imports. This runs top-level code with your permissions.

```sh
node first-job/worker.mjs check-module
```

Require exit 0 and `{"status":"loaded"}`. With approval, save once.

```sh
node first-job/worker.mjs request demo-1 < sample.json
```

## Did the request save?

Wait for the save to finish. Use the same owner, approval, disk, ID and exact bytes including newlines. An ID grants no access. Keep SQLite sidecars. Stop on missing evidence, uncertain restore or mismatch.

Choose one check for [app](#connect-the-app), [invoice HTTP](#lost-the-http-reply), [VS Code](#lost-the-save-reply), [forecast](#check-a-saved-forecast), [CSV](#check-a-saved-csv), [Postgres](#use-existing-postgresql), [Python](#fastapi-or-django), [hosted](#recover-a-terminal-trial) or CLI below.

### Which worker saved the request?

Trace the command to `job.json` and the mount, including `state/`. Use the same worker (e.g. `first-job-report/`), ID and file throughout. Older guides used `report-1`. Never save both. In each new terminal or tool call check `pwd -P` against the saved package path before using a relative command.

```sh
node first-job/worker.mjs confirm demo-1 < sample.json
```

Read `status`. Stop on `conflict` even at exit 0, wrong ID or unknown outcome. For status alone, stop here.

`pending` can mean running. Wait for any pickup and child to exit, then confirm again. Only if still pending with no active worker and pickup approved, run once for a 90-second job.

```sh
node first-job/worker.mjs work-checked demo-1 --timeout-ms 120000 < sample.json
```

Confirm again, even after a timeout or lost reply. Never retry automatically.

On `succeeded` skip pickup. Compare the saved answer with the expected result.

```sh
node first-job/worker.mjs result-checked demo-1 < sample.json
```

On this fresh trial `node first-job/worker.mjs summary` should show `{"pending":0,"completed":1}`.

### Older workers

Keep the original worker. Use stdin before 0.26.0. Omit the timeout on 0.20.x. Before 0.20.0 [check commands](https://github.com/primitivesystemsdev/examples/blob/028f06f6e9ec0e39e4c24de894373f957976d966/examples/first-worker-plugin/skills/add-background-job/SKILL.md#older-workers) first. Before 0.11.0 stop on uncertain saves.

## Connect the app

For a second test after `--init --from`, require a checked `demo-1`, matching counts and exclusive access. Use two terminals. After "Ready." submit `app-2` once. Already tried? Use only step 3.

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.98.0 --help app
```

Store owner, globally unique ID and exact validated JSON bytes per approval on the server before submission. Authorize each call. Never trust caller-supplied owner, key or bytes. Pick one path.

- From `./first-job/client.mjs` use `await requestJobChecked(id, bytes)` once with a Buffer. Return 202 only after a successful save. On refresh or lost reply use only `const job = await readJobChecked(id, bytes)`. Stop on `ok: false`. Test `"value" in job` since `null` counts. Validate and recheck access before sharing.
- Mount `createJobHandler({ lookup, selectResult })` from `./first-job/route.mjs`. In `lookup(request, action)` verify session and revision access plus approval and CSRF on save. Return `null` or stored `{ key, input }` with Uint8Array bytes. Validate and filter in `selectResult(value)`. Empty POST saves once. After a lost reply use only GET as owner. Expect 202 pending or 200 succeeded. Stop otherwise.

With approval for all jobs, supervise one separate `node first-job/worker.mjs serve --timeout-ms 120000`. Check failures before restarting. Test denial to a second owner. Report changes, results and gaps.

## Use existing PostgreSQL

Keep the primary, schema and worker. Interrupted deployment? Halt writes, pickup and restarts. Compare files with the approved copy before execution. Review affected results.

Lost reply? Reauthorize and check only.

- Use `confirm(pool, { owner, id, input })` for a custom query. In Next.js reopen the approved statement and choose **Check overdue bills**.
- For monthly orders use `await orderReport(id, month).confirm()`. Leave the box unchecked. Choose **Check report** in Next.js or **Check** in TanStack Start. Over HTTP POST the saved body only to the original `/reports/requests/confirm` or `/api/reports/requests/confirm`. Drizzle uses `confirmReport` with owner, draft ID and month.

Read live rows at pickup or snapshot at approval. Skip setup if `postgres-worker/` exists.

### Run your own PostgreSQL query

Use `--init --postgres --report './bills.mts#buildReport'`. Validate input and bind owner in every SELECT. Review the copy. Require `loaded` and expected schema from `node postgres-worker/server/report.mjs`. [Connect your tables](https://github.com/primitivesystemsdev/examples/blob/028f06f6e9ec0e39e4c24de894373f957976d966/examples/postgres-report/README.md#use-your-own-tables).

### Generate one worker

For monthly orders run `--plan-next-report --json` in the Next.js 16 TypeScript package serving the page. Stop on refusal or an existing worker, even at exit 0. Check rewrites. Only after `ok: true`, `workerStatus: "missing"`, `nextStep: "REVIEW_BEFORE_SETUP"` and separate approval, use `--init --postgres --nextjs --fit-app`. For TanStack Start on Node 24.24+ (24.x) use `--init --postgres --tanstack`.

### Connect one app route

Review and run `node --test postgres-worker/server/route.test.mjs` offline. Check rewrites and place templates at free paths. Set `authorizedReportOwner`, trusted `reportOrigin` and primary `pool` server-side. Persist ID and month before submitting. Test isolation.

### Run once or keep polling

Follow `postgres-worker/server/SERVICE.md` for a dedicated pool. With approval for any eligible report, `node postgres-worker/server/service.mjs --once` attempts one claim. Idle can exit 0. Confirm even after failure. Schedule or poll.

### Standalone PostgreSQL trial

Use `--init --postgres` and `postgres-worker/server/README.md` on disposable PostgreSQL 17. Expect two exceptions in five orders.

## FastAPI or Django

GET a saved FastAPI report as owner from the original URL and store. Match ID, revision and input digest. [Choose a template, PostgreSQL or SQLite](https://github.com/primitivesystemsdev/examples/blob/028f06f6e9ec0e39e4c24de894373f957976d966/examples/first-worker-plugin/skills/add-background-job/SKILL.md#fastapi-or-django). Verify downloads before extraction and test on disposable data. In Django enqueue after commit. `ImmediateBackend` runs inline.

For `calculate(batch)` use the [source ZIP](https://github.com/primitivesystemsdev/examples/blob/028f06f6e9ec0e39e4c24de894373f957976d966/python/own_calculation/README.md#start-with-the-source-zip). For saved cartons only run `python3 -ISB trial.py check cartons.py cartons.json carton-trial` in place.

## Try a CSV export

In a fresh private folder try 200 rows. Expect `"attempts":[42,0],"writes":1`. The queue disappears.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.98.0 --local-sample
```

For 100,000 rows use `--init` instead. Review and enter `first-export/`. Record `pwd -P`. Run `node worker.mjs request november 2026-11` once.

## Check a saved CSV

Wait for the original save to finish. Inside the original `first-export/` run `node check-csv.mjs november 2026-11` with the saved pair. Stop on missing checker or uncertain restore. Only if pending, never restored and approved, run `node worker.mjs work-checked november 2026-11` once and recheck.

After success on a disk with hard links, use `node save-csv.mjs november 2026-11 november.csv` once. Existing file or lost reply? Insert `--check` before the ID and require `verified`.

### Save a function’s CSV

For string results use `node first-job/save-text.mjs demo-1 sample.json report.csv` with the actual ID and file. Same `--check` rule (0.47.0+).

## Try a restart in Node

Use `--init --example` in a new private folder outside the app. Review and enter `invoice-worker/`. Record `pwd -P` and verify it on every call. Follow [Keep a worker](#keep-a-worker) from `check-module` with the sample. Expect `{"count":3,"total":250}` in cents.

## Connect the invoice handler

Pass the unread Request and session user ID to `handleInvoiceRequest` in `invoice-worker/route.mjs`. Protect both POSTs against CSRF. See `route.md` for `POST /invoices`.

### Lost the HTTP reply?

As the same owner POST the original JSON only to `/invoices/requests/confirm`. On 200 verify Location and statusUrl match the original ID, then GET it. Stop otherwise. Never use that public ID in the CLI.

## Start in VS Code or with gh

### Check the extension

Check `gh extension list` for `primitivesystemsdev/gh-first-worker` v1.22.0. Skip unknown installs. Older versions support `demo` from v1.4.0 and `--wait` from v1.7.0.

### Run the invoice in VS Code

In a new private folder use `gh first-worker invoice --vscode`. Review tasks and files before trusting `invoice-worker/`. Run `primitive-preview` then `primitive-save` once. Reopen that folder.

### Lost the save reply?

Use `primitive-confirm` for `editor-demo`. On pending with no active worker and approval use `primitive-run-saved` once. Confirm again. On success `primitive-read-saved` should show 250 cents.

## See a job survive an exit

`gh first-worker demo` totals 250 cents. Nothing to reopen.

## Start the worker before the first job

Use `gh first-worker demo --wait`. Saved `wait-1`? Run `node first-job/worker.mjs confirm wait-1 < sample.json` in the original `invoice-worker/`. [Two terminals](https://github.com/primitivesystemsdev/examples/blob/028f06f6e9ec0e39e4c24de894373f957976d966/examples/first-worker-plugin/skills/add-background-job/SKILL.md#start-the-worker-before-the-first-job).

## Will one worker be enough?

`--size 60000 4 --demo` replays six reports. Expect three slots. Test real timings too.

## Start without a persistent disk

Serverless disks can lose jobs. Use shared durable storage or [compare a finished calculation](#compare-a-saved-typescript-job). For a local trial use `--init --forecast`. Review and enter `forecast-worker/`. Record `pwd -P` and verify it on every call. Follow [Keep a worker](#keep-a-worker) from `check-module`.

## Check a saved forecast

For chat or Fetch `route-demo-1` use only `node route-demo.mjs read` inside the original `forecast-worker/`. Expect 202 pending or 200 succeeded. Stop otherwise.

## Check a saved comparison

For CLI `demo-1` inside the saved `forecast-worker/` use [confirm](#which-worker-saved-the-request). Expect 623 stockouts in 10,000 trials.

### Stage a fresh copy

Only after a correct result and no previous attempt, run `--stage-job demo-1 measure review < sample.json` once there.

### Check the staged copy

If attempted use only `--check-stage demo-1 measure review < sample.json` in `forecast-worker/`. Require `Match. All 5 files`. This verifies contents only.

### Review and compare

Review all five files. With permission to rerun locally require `matchesSavedResult: true` from `--compare-job review < sample.json`. Stop on `hostedTrialIssue`.

## Compare a saved TypeScript job

For standalone synthetic TypeScript [compare locally](https://github.com/primitivesystemsdev/examples/blob/028f06f6e9ec0e39e4c24de894373f957976d966/examples/first-worker-plugin/skills/add-background-job/SKILL.md#compare-a-saved-typescript-job) with the completed ID. Keep any existing stage. Stop before upload. Check destination, digest, active version and cost before any authorized development run.

## Recover a terminal trial

Wait for the writer. Run `set +x` and `unset JOBS_API_KEY`. On the same account and machine use `--inspect-trial` with the original private directory. Avoid links and backups. `accepted` leaves results unverified. [Verify read-only](https://github.com/primitivesystemsdev/examples/blob/028f06f6e9ec0e39e4c24de894373f957976d966/examples/first-worker-plugin/skills/add-background-job/SKILL.md#recover-a-terminal-trial). Check lost uploads via deployment history. For the [free CSV](https://github.com/primitivesystemsdev/examples/blob/028f06f6e9ec0e39e4c24de894373f957976d966/docs/hosted-export.md#recover-a-command-line-or-api-request) keep receipt and stderr. Never relaunch.
