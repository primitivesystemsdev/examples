# Background worker walkthroughs

**Already submitted or unsure?** [Check the original](#already-sent-a-request) with the same account, folder, ID and exact input. Don’t resubmit.

[Start with a local CSV](README.md#did-a-retry-write-the-same-csv-twice) · [Invoice](#run-your-first-background-job) · [Keep a CSV](#close-the-terminal-before-your-csv-is-ready) · [Integrate with an app](#add-a-worker-to-your-app) · [Coding agents](#use-the-public-docs-in-a-coding-agent)

## Run your TypeScript report after the tab closes

**Ask your coding agent**

> Move my 90-second report to a worker. Keep `buildReport`. Reuse our queue if it fits. Ask before downloading, editing or running code.

For SQLite, share a private, persistent disk on one Mac or Linux host. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11.

[Already have `first-job/`?](examples/first-worker-package/README.md#create-the-worker) Skip this trial. Otherwise, with approval, run from your app package. Substitute your [pure function](examples/first-worker-package/README.md#run-a-function-from-your-app) (JSON in and out, 256 KiB each maximum).

With permission to download the CLI, preview the worker for your export. This reads the entry without running it, creating a worker or opening a queue.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.99.0 --plan-function './src/report.mts#buildReport'
```

Stop for review. Require `schemaVersion: 1`, `stop: true` and `setupAuthorized: false`. Match `entrySha256` to your file. Review `argv`, the planned paths, sizes and SHA-256 digests, and the imports. Stop on a mismatch or an existing `first-job/`. If anything changes, plan again. Only with explicit setup approval, run the following command.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.99.0 --init --from './src/report.mts#buildReport'
```

Check every generated file against the plan before use. Match `spec` and `sha256` in `first-job/job.json` to the reviewed export and digest. Stop on mismatch. Review `first-job/job.json`, your module and imports before `check-module` runs top-level code. Skip the printed `demo-1`. [Save `report-1` once](examples/first-worker-package/README.md#check-the-module-and-save-one-report) with a synthetic `sample.json`. Stop on errors or `conflict`, even at exit 0. Use `work-checked` only with approval, `confirm` showing `pending` and no active worker.

Got the expected answer from `result-checked report-1`? Print the steps for a second local job.

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.99.0 --help app
```

Already tried `app-2`? Let the save finish and use only step 3 with unchanged input. For a fresh `app-2`, require zero pending jobs and one completed job. With approval and no other workers or writers, start the one-job worker. Wait for `Ready.` and submit once from Node within 60 seconds. If the reply goes missing, use only step 3.

[Connect your app](examples/first-worker-package/npm.md#run-your-typescript-function-from-your-app) and [keep one worker running](examples/first-worker-package/README.md#leave-the-worker-running). Authorize each call. Save the owner, unique ID and exact input bytes on the server first.

- Submit once with `await requestJobChecked(id, bytes)`. Return `202` and a status URL only after the save succeeds.
- On refresh or a lost reply, use only `const reply = await readJobChecked(id, bytes)`. Stop unless `reply.ok`. Test `"value" in reply` since `null` can be valid. Validate the result and recheck access before sharing it.

[Invoice](#run-your-first-background-job) · [CSV without a checkout](#use-local-node-and-npm) · [FastAPI timesheet](https://github.com/primitivesystemsdev/fastapi-background-worker/blob/14d63f385423052aeb5037c7766bf3994724401a/README.md#reopen-a-report-without-a-checkout) · [Python `calculate(batch)`](python/own_calculation/README.md#start-with-the-source-zip) · [Agent guides](llms.txt)

**No shared disk?** [Use PostgreSQL](examples/first-worker-package/README.md#start-a-postgresql-worker) or [compare hosting locally](docs/first-worker.md#try-your-90-second-report-on-primitive) before approving uploads or spending credit.

<a name="try-a-csv-offline-from-a-checkout"></a>

<details>
<summary>Try a CSV offline from a checkout</summary>

Save a request in SQLite, close the terminal and build 100,000 rows later.

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x, macOS or Linux and a private, persistent disk with hard links. Review the [worker](examples/first-export/worker.mjs), [checker](examples/first-export/check-csv.mjs) and [saver](examples/first-export/save-csv.mjs). Start at the root of a fresh checkout.

```sh
cd ./examples/first-export &&
test ! -e first-export.sqlite &&
pwd -P &&
node worker.mjs request november 2026-11
```

Didn’t get `pending`? [Check the original request](#reopen-the-november-export). Otherwise keep the printed path. Close the terminal and reopen that directory on the same disk.

```sh
node check-csv.mjs november 2026-11
```

Continue only if the check exits 0 with `{"status":"pending"}` and no worker is running.

```sh
node worker.mjs work-checked november 2026-11 &&
node save-csv.mjs november 2026-11 november.csv &&
node save-csv.mjs --check november 2026-11 november.csv
```

Expect `verified`, 100,000 rows and 2,377,880 bytes. Repeat only the last line to check the file. [Lost a reply?](#reopen-the-november-export)

</details>

<details>
<summary>Where should a 90-second report run?</summary>

Keep a queue that already meets the deadline. Use SQLite when your app and worker share one private, persistent disk on one machine. Across machines, [use your PostgreSQL primary](examples/first-worker-package/README.md#start-a-postgresql-worker) or [export from FastAPI with PostgreSQL](python/postgres_reports/readings/README.md).

[Time a TypeScript function](examples/first-worker-package/README.md#try-your-function-before-choosing-a-queue) or [estimate how many workers your FastAPI export needs](python/measure_exports.md). Keep quick work inline if it fits the deadline.

**Do late orders count?** [Compare two answers](docs/nextjs.md#choose-where-to-start). A snapshot stays at 1,250 cents. Reading live orders gives 1,550. [Change the sample answers](https://primitivesystemsdev.github.io/examples/where/#stateless) or [check the disk requirements](https://primitivesystemsdev.github.io/examples/where/#report).

**Considering hosting?** [Try a forecast](examples/first-worker-package/README.md#forecast-stock-for-a-serverless-app). Primitive runs standalone code without network or file access. Use non-sensitive data, up to 256 KiB for the wrapped JSON input and 64 KiB for the inline result.

Approve the code upload separately from sending input and spending credit. For [one attempt](docs/first-worker.md#take-the-finished-calculation-to-a-serverless-app) with a 120-second timeout, the [hold is $0.018](https://primitivesystems.dev/pricing). At 90 billed seconds including launch, the cost is $0.009 before credits and tax.

**Ask your coding agent about your app**

> Read our report handler and deployment docs. Can we reuse a queue? Should orders placed after the click count? Check the disk, network calls and JSON sizes. Recommend where to run the report and flag missing facts. Don’t edit files or start a job.

</details>

<details>
<summary>Find a starter for your app or framework</summary>

The 200-row `--local-sample` trial removes its temporary database. It can’t verify a hosted request. [Keep the CSV](examples/first-worker-package/README.md#export-200-rows-offline) or [try it in your browser](https://primitivesystemsdev.github.io/examples/retry/#sample).

- **Python** · [Try a three-shift timesheet](examples/python-project-job/README.md), then run your own file with SQLite.
- **AWS Lambda behind API Gateway** · [Rehearse a lost reply](examples/lambda-forecast/README.md#try-it-without-aws) and reopen the receipt in a fresh process without an AWS account.
- **Hosted trial** · With approval, [run one free 200-row export](docs/hosted-export.md#run-one-hosted-export-in-your-browser). The sample is fixed. Your code stays local. If the trial is full, stop submitting.

[Choose a worker guide for your coding agent](#preview-eight-worker-guides-without-cloning). Have a pure TypeScript function and no queue? [Time it on synthetic input](skills/first-typescript-worker/SKILL.md) before choosing a worker.

[First worker guide](docs/first-worker.md) · [Next.js](examples/first-worker-package/README.md#add-a-background-worker-to-nextjs) · [Python and FastAPI](AGENTS.md#python-and-fastapi) · [Browse by task](#which-example-should-i-run)

| Try a failure or change | Check the result |
| --- | --- |
| [Fastify exits after a save](https://github.com/primitivesystemsdev/examples/releases/tag/approved-build-ee2c25ce) | A new process reports 800 bytes of growth. |
| [A customer pays after a report is saved](https://github.com/primitivesystemsdev/examples/releases/tag/saved-bills-8430bb14) | Two bills stay in the report. Only one is overdue now. [Try it in TanStack Start](examples/tanstack-postgres/add-on/README.md). |
| [FastAPI restarts before pickup](https://github.com/primitivesystemsdev/examples/releases/tag/fastapi-csv-worker-c264b811) | The worker exports 1,001 rows. A second account can’t download them. |
| [A FastAPI download stops](https://primitivesystemsdev.github.io/examples/fastapi/resume/) | The last row still ends in 9 after the live reading changes to 25. [Run with PostgreSQL](https://github.com/primitivesystemsdev/examples/releases/tag/fastapi-readings-169bbb16). |

- **Node.js** · [Try the ZIP](examples/own-function/quick-report.md), [run a latency report in your app](docs/first-worker.md#start-a-report-inside-your-app-without-cloning) or [save your own input](AGENTS.md#run-one-90-second-report).
- **CSV** · [Close the terminal](#close-the-terminal-before-your-csv-is-ready), [export 100,000 rows](#use-local-node-and-npm) or [close a Vite and React tab](https://github.com/primitivesystemsdev/vite-react-csv-worker).
- **Retry with the same ID or a new one** · [Browser](https://primitivesystemsdev.github.io/examples/retry/) · [CLI](examples/first-worker-package/README.md#test-a-crash-without-creating-a-project) · [Checkout](#did-a-retry-write-the-same-csv-twice)
- **Live orders** · [Next.js](examples/next-postgres/README.md) · [TanStack Start](examples/tanstack-postgres/README.md) · [Railway](examples/postgres-service/RAILWAY.md#run-a-first-report-without-a-web-app)
- **Custom SQL** · [Count overdue bills](examples/postgres-report/README.md) · [Docker](examples/postgres-report/compose/README.md) · [Download](https://github.com/primitivesystemsdev/examples/releases/tag/overdue-bills-c057225c)
- **Lost hosted reply** · Simulate one in [Next.js](examples/next-hosted-report/README.md#rehearse-a-lost-reply) or [TanStack Start](examples/tanstack-hosted-report/README.md#what-if-the-approval-reply-never-comes-back).

</details>

## Already sent a request?

Keep the original ID, input and queue. If you signed in, use the same account.

- For the browser trial, [check the original request](docs/hosted-export.md#keep-the-csv-or-recover-a-lost-reply) or [check the files you downloaded](docs/hosted-export.md#check-a-browser-download-after-expiry).
- For the Vite starter, [check November in the original folder](https://github.com/primitivesystemsdev/vite-react-csv-worker#recover).
- [Reopen the November export](#reopen-the-november-export) and check the month.
- For the FastAPI timesheet, run only `python3 -EB hours.py read` in the original `fastapi-hours/`. Stop even if pending.
- For a Python `calculate(batch)` trial, [check the saved receipt](python/own_calculation/README.md#check-the-receipt) with the original module, case and folder. Don’t run the trial again.
- Lost the Python batch revision after `prepare`? Once the command stops, run `python3 -EBS -m first_worker receipt` in the original `first-python-batch/` folder. [Follow the saved state](python/first_worker/BATCH.md#if-a-reply-is-lost-or-a-command-fails).
- [Confirm your function or invoice](docs/first-worker.md#did-my-request-save)
- Confirm [your own PostgreSQL query](examples/postgres-report/README.md#check-the-request) or [the Next.js orders report](docs/nextjs.md)
- [Check the saved report in Next.js](examples/next-hosted-report/README.md#check-after-a-lost-approval-reply) or [read the original trial records](examples/bring-a-job/TERMINAL.md#read-the-original-records)
- For local forecast `route-demo-1`, send only a GET from the original [workspace `apps/web`](examples/workspace-forecast/README.md#read-the-original-request) or [standalone app](examples/first-worker-package/forecast-skill.md#check-with-get)
- For stock comparison `demo-1` in `forecast-worker/`, [confirm the saved request](examples/first-worker-package/compare-forecast-skill.md#check-for-earlier-work-first) from the original app. The invoice sample uses the same ID in `invoice-worker/`.
- If you can't identify the original ID and folder, stop. Keep the files and don't submit again.

## Close the terminal before your CSV is ready

Keep your existing queue if it meets the deadline. For a first worker, try SQLite if both processes can write to the same private, persistent disk on one machine. Otherwise [check where the job can run with `--where`](docs/first-worker.md#where-should-a-90-second-report-run).

Already have a `first-export/`? Skip setup and [reopen it](#reopen-the-november-export). For the VS Code ZIP, reopen the original container folder first.

### Use VS Code without local Git or Node

[Download `first-worker-devcontainer.zip` and `SHA256SUMS`](https://github.com/primitivesystemsdev/examples/releases/tag/first-worker-devcontainer-v1) into a new private folder. Verify the ZIP as shown on the release page before extracting it.

With Docker running and the Dev Containers extension installed, open `first-worker/` in VS Code. Review `.devcontainer/devcontainer.json`, the worker and its tests. Choose **Dev Containers: Reopen in Container**.

Skip the npm setup below. In `FIRST-WORKER.md`, follow **Save a request** through **Keep the CSV outside the workspace**. Before discarding the workspace, match the SHA-256 of your local `november.csv` to the `verified` receipt.

### Use local Node and npm

This [single-user example](examples/first-export/README.md) runs quickly with synthetic data. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11 on macOS or Linux with local hard links. Start in an empty private folder outside your app. Run this only if you approve installing the CLI and creating `first-export/`. No account needed.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.99.0 --init &&
cd ./first-export &&
pwd -P
```

If setup fails, stop. [Get help with the CSV example](https://github.com/primitivesystemsdev/examples/issues/new?template=worker-example.yml&example=README%20-%20November%20CSV). Describe only the sample. Don't paste terminal output or repeat a request.

Setup prints instructions for the parent folder. The block above moves into `first-export/`, so follow the steps below instead. Keep the final path printed by `pwd`. Review [the worker](examples/first-export/worker.mjs) and [CSV saver](examples/first-export/save-csv.mjs), then save once.

```sh
node worker.mjs request november 2026-11
```

Expect `{"id":"november","month":"2026-11","status":"pending"}`. Close the terminal.

### Reopen the November export

Stop the app and workers. Return to the original `first-export/` (`examples/first-export/` in this repo). Match `pwd -P` and the disk. Another queue can have the same ID and month.

Keep the SQLite files together. If `first-export.sqlite` is missing or the restore is uncertain, stop and find the original queue or a consistent backup. Lost results can look pending.

**Using GitHub Copilot CLI?** [Check the saved request and compare your existing CSV](docs/copilot-csv.md) without adding either command or its output to chat.

**Restored a backup?** [Check the saved row](docs/first-worker.md#save-a-csv-from-an-older-starter) before using the original worker. Skip the steps below.

**Older starter?** Check `node worker.mjs --help` for `work-checked` and `node save-csv.mjs --help` for `--check`. If either file or option is missing, [check the saved row before pickup](docs/first-worker.md#save-a-csv-from-an-older-starter) and skip the commands below. Older workers can report `pending` after a partial restore.

```sh
node worker.mjs status november
```

Check the ID (`november`) and month (`2026-11`). Stop on errors or a mismatch. If you see `The saved export is incomplete`, keep the original files. Don’t run `work` or resubmit.

In the checkout, also run `node check-csv.mjs november 2026-11`. Stop on any error or disagreement. For `succeeded`, skip pickup. Only for `pending` with no active worker, run this once.

```sh
node worker.mjs work-checked november 2026-11
```

Lost the reply? Repeat the checks above. After `succeeded`, check any existing file with `--check` below. For a new file, save the CSV from SQLite and read the first two lines.

```sh
node save-csv.mjs november 2026-11 november.csv &&
head -n 2 november.csv
```

Expect a `saved` receipt for 100,000 data rows and 2,377,880 bytes, then the header and `alice,2026-11,0,0`. The file has 100,001 lines including the header. The saver verifies the month, size and SHA-256.

**Did the file save before the terminal closed?** From the same directory, compare it with the original report.

```sh
node save-csv.mjs --check november 2026-11 november.csv
```

A `verified` receipt means every byte matches. The check leaves the file and queue alone. If the file differs, leave it in place and save to an unused name.

[See how Express returns 202 and serves the CSV](examples/express-export/README.md#keep-the-worker). With Node alone, [finish a forecast after the caller exits](worker-pilot/where/README.md#can-the-report-survive-a-restart) and [check a standalone copy](worker-pilot/where/README.md#no-shared-disk-in-production).

**Considering a paid Primitive run?** For a small, non-sensitive snapshot and standalone TypeScript, [match the answer locally and check the cost](docs/first-worker.md#take-the-finished-calculation-to-a-serverless-app). Try one development run from [Next.js](examples/next-hosted-report/README.md), [TanStack Start](examples/tanstack-hosted-report/README.md) or the [terminal](examples/bring-a-job/TERMINAL.md). Uploading code and spending credit need separate approvals.

[Pick a different first example](#pick-a-different-first-example).

**Just exploring?** [`--where --demo`](examples/first-worker-package/README.md#where-should-a-90-second-report-run) suggests `local_worker` for a sample report. [`--json`](examples/first-worker-package/README.md#test-a-crash-without-creating-a-project) simulates a crash and retry. Reusing the ID saves one record. Changing it saves two. Neither demo keeps a queue.

[Save a report from a SvelteKit form](examples/own-function/sv/README.md#start-a-new-app-with-a-report-page) and read it after a restart. No shared disk? [Check a hosted report in SvelteKit](examples/sveltekit-hosted-report/README.md). If your app and worker share a persistent disk, [add a CSV worker to Nuxt 4](examples/first-worker-package/nuxt/README.md).

No persistent disk? [Try a private hosted export](https://primitivesystems.dev/try) with synthetic data on shared capacity. Using the CLI? [Choose whether to keep the CSV](docs/hosted-export.md#try-the-export-without-cloning-the-repo) before you start. If the reply went missing, [check what you have](docs/hosted-export.md#keep-the-csv-or-recover-a-lost-reply) without launching another job.

[Find the CSV worker in VS Code or Cursor](docs/mcp-clients.md#find-the-csv-worker-in-vs-code-or-cursor) · [Preview eight guides for your coding agent](#preview-eight-worker-guides-without-cloning) · [Use your own function](examples/first-worker-package/README.md#run-a-function-from-your-app) · [Start with Python](python/first_worker/README.md#run-a-batch-without-http)

## Run your first background job

Already tried to save the terminal invoice? Skip setup and `request`. Inside the original trusted `invoice-worker/` on the same disk, run `node first-job/worker.mjs confirm demo-1 < sample.json` with unchanged input (worker 0.11.0+). Stop on any error, wrong ID or `conflict`, even at exit 0. From the parent folder, [check and finish the invoice](#finish-the-invoice-from-a-new-terminal).

Save an invoice in one terminal and finish it in another. The app and worker must share a persistent disk. Use Bash or Zsh in an empty private folder outside your app. [Review the starter](examples/first-worker-package/README.md#run-your-first-typescript-job) before running it.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.99.0 --init --example &&
pwd -P
```

Stop on error. Keep the printed path. From that folder, review the report, input and job definition.

```sh
cat invoice-worker/report.mts invoice-worker/sample.json invoice-worker/first-job/job.json
```

The input is `[50, 75, 125]` in cents. Keep `sample.json` unchanged, including the final newline. Save once.

```sh
node invoice-worker/first-job/worker.mjs request demo-1 --input-file invoice-worker/sample.json
```

Expect `pending`. Even if you missed the reply, close the terminal and check the saved job.

### Finish the invoice from a new terminal

Open a new terminal in the folder you saved. Check the path before reading the queue.

```sh
pwd -P
```

Make sure the two paths match. Another folder's queue can hold the same ID and input, and the commands below can't tell you it's the wrong queue.

Check the saved job. `confirm` compares the ID, input and job definition without submitting work or running the report.

```sh
node invoice-worker/first-job/worker.mjs confirm demo-1 --input-file invoice-worker/sample.json
```

Check the ID first. If it is missing or differs from `demo-1`, stop. Otherwise read the JSON `status` before you run anything else.

| Reply | Next step |
| --- | --- |
| `pending` | Run `work-checked` if no other worker is running. |
| `succeeded` | Skip to `result-checked`. |
| `conflict` | Stop, even though the exit code is 0. The input or job definition differs. |
| Any other status or error | Stop and don't submit again. [Check the original folder and file](docs/first-worker.md#did-my-request-save). |

For `pending`, finish this one job. The command runs `report.mts` with your permissions.

```sh
node invoice-worker/first-job/worker.mjs work-checked demo-1 --input-file invoice-worker/sample.json
```

If it fails or you lose the reply, make sure the worker has stopped and run `confirm` again. The answer may already be on disk. After `succeeded`, read the result.

```sh
node invoice-worker/first-job/worker.mjs result-checked demo-1 --input-file invoice-worker/sample.json
```

Expect `{"count":3,"total":250}`. The result stays on disk, so you can run this last command again after a restart. In a real app, keep a sum this small in the request and use a worker for longer calculations.

**Have an older `invoice-worker/`?** Keep its worker and queue together. A newer CLI doesn't update them. Workers generated before 0.26.0 don't accept `--input-file`. On 0.20.0 through 0.25.x, use `< invoice-worker/sample.json` instead of `--input-file invoice-worker/sample.json`. For earlier versions, [check the request with the original worker](docs/first-worker.md#did-my-request-save).

**Stuck on a step?** [Tell us where you stopped](https://github.com/primitivesystemsdev/examples/issues/new?template=worker-example.yml). Use the sample and leave out private data. You don't need to run the request again to open an issue.

### Compare the invoice for a serverless host

This step is optional. After `demo-1` succeeds, keep `sample.json` unchanged and [compare a standalone copy on your machine](examples/first-worker-package/README.md#compare-the-invoice-before-choosing-a-host). Read the three staged files first, because the comparison runs the code with your permissions. It checks for the same 23-byte answer and uploads nothing. Then [see what happens if the reply never arrives](examples/bring-a-job/README.md#rehearse-a-lost-reply-offline) using that invoice offline. [Uploading code and spending credit on a run](docs/first-worker.md#decide-whether-to-move-this-calculation) need separate approvals.

A [hosted Primitive job](https://primitivesystems.dev/) has no outbound network access or native binaries. If your job calls an API, reads a database or runs a native binary, [compare runtimes](docs/compare.md).

For a longer example, [run a stock forecast locally](examples/first-worker-package/README.md#forecast-stock-for-a-serverless-app) and [read a saved forecast in Next.js](examples/bring-a-job/FORECAST.md). You can also [stage your own function](examples/first-worker-package/README.md#take-a-finished-calculation-to-a-serverless-app). If its result is in a second worker such as `first-job-v2/`, [stage and compare that queue](docs/first-worker.md#stage-and-compare-a-named-worker). If it needs more than 30 seconds, [set the timeout before staging](examples/first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds).

### Pick a different first example

[Find your framework or host](docs/first-worker.md#where-will-the-worker-run). Keep an existing worker if it meets your deadline.

- **Your TypeScript report.** [Check the export](docs/first-worker.md#can-the-function-run-on-its-own) or [save a report with npm](examples/own-function/quick-report.md#run-your-own-report-with-npm) and check it from a fresh terminal. In OpenCode, [check where the work can run](docs/check-job-input.md#choose-a-worker-in-opencode).
- **PostgreSQL.** Start with [npm](examples/first-worker-package/README.md#start-a-postgresql-worker) or a [ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/postgres-worker-5127c4ed). Try [two runs on your laptop](examples/postgres-service/LOCAL.md). Keep a worker [on a server](examples/postgres-service/README.md) or schedule one report at a time with [Railway](examples/postgres-service/RAILWAY.md#run-one-report-per-railway-cron-job) or [Azure Container Apps Jobs](examples/postgres-service/azure/README.md).
- **Report approvals.** Save the approval and job together with [node-postgres](examples/approve-report/README.md), [Drizzle with postgres.js](examples/drizzle-report/README.md) or [Prisma 8 and Next.js](examples/prisma-report/README.md). Lose the reply and check the same draft from a new process.
- **15-minute reports.** Freeze orders, payments and refunds for every account first. Use a separate queue with [Next.js](examples/next-postgres/README.md#run-a-15-minute-report-from-nextjs), [Node.js](examples/postgres-worker/README.md#when-the-report-takes-more-than-five-minutes) or [Railway](examples/postgres-service/RAILWAY.md#run-a-longer-report-on-a-closed-month). Each attempt has 30 minutes including the save.
- **Your Node.js function.** [Finish a request with your own code](examples/first-worker-package/README.md#run-a-function-from-your-app), then [return 202 from your route](docs/first-worker.md#return-202-from-a-node-route). You can [set a deadline for one job](examples/first-worker-package/README.md#run-one-approved-job-with-a-deadline) or [check a report that keeps failing](examples/first-worker-package/README.md#if-a-report-keeps-failing). For Hono, [try the stock forecast](examples/hono-forecast/README.md).
- **The invoice over HTTP.** After reviewing the generated route and its tests, run `node --test invoice-worker/route.test.mjs` in the original folder. [Test the handler and recover a lost reply](docs/first-worker.md#recover-a-lost-http-reply), then [connect it to your app](docs/first-worker.md#serve-the-invoice-from-your-app). For strict TypeScript, keep [`route.d.mts`](examples/invoice-job/README.md) beside `route.mjs`.
- **Python.** [Approve a timesheet and finish it from a second terminal](python/first_worker/README.md#run-a-batch-without-http) with Python 3.11+ and SQLite.
- **Invoice matching.** [Click twice in SQLAdmin](python/sqladmin_reports/README.md#try-a-restart) or [recover a lost reply in Starlette-Admin](python/starlette_admin_reports/README.md#try-a-lost-reply). [Export counts from Django admin](python/django_billing/CSV.md#try-it-without-a-project). To keep the approved amounts even if invoices change, [run a FastAPI worker on another machine](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#use-postgresql-without-a-shared-disk).
- **FastAPI.** [Check the original starter receipt](https://github.com/primitivesystemsdev/fastapi-background-worker/blob/9b284293d4cc07d75f0fc6ef22a2c106a084828e/README.md#check-the-original-receipt) if a reply went missing. If March is pending, you have permission and no worker is running, the starter’s `demo.py finish march` checks and finishes just that request. [Start a worker before the first request](https://github.com/primitivesystemsdev/fastapi-background-worker/blob/9b284293d4cc07d75f0fc6ef22a2c106a084828e/README.md#start-the-worker-before-the-request) in the [starter](https://github.com/primitivesystemsdev/fastapi-background-worker), [add a worker to yours](python/first_worker/README.md#add-a-worker-to-an-existing-fastapi-app) or [keep the Full Stack FastAPI Template's sign-in](python/first_worker/full-stack-fastapi.md). You can also [compare BackgroundTasks with a saved request](worker-pilot/fastapi/README.md#compare-backgroundtasks-with-a-saved-request).
- **GitHub CLI.** [Start a worker before the first request](docs/first-worker.md#start-a-worker-before-the-first-request), [recover a lost reply](docs/first-worker.md#recover-a-lost-reply-with-github-cli) or [try your TypeScript function](docs/first-worker.md#try-your-function-before-setup) with the [project skill](docs/plugins.md#try-a-typescript-function-with-github-cli).
- **Longer calculations.** [Set a deadline for one pickup](docs/first-worker.md#run-a-15-minute-calculation).
- **Your editor.** Use [VS Code or Neovim](examples/own-function/editor/README.md), [Zed](examples/own-function/zed/README.md) or [IntelliJ IDEA](examples/own-function/jetbrains/README.md).
- **TanStack Intent.** [Choose a comparison or a Fetch route](examples/workspace-forecast/README.md#choose-one-guide). In a workspace, a hoisted CLI can run while Intent misses the guides. Declare First Worker in your app, as in [this `apps/web` manifest](examples/workspace-forecast/apps/web/package.json).
- **Browser only.** [Crash a worker after it saves a CSV](https://primitivesystemsdev.github.io/examples/retry/) and count the records after each retry.

## Add a worker to your app

The `./invoice-worker/...` paths belong to the trial. The app guides below use your app's own directory, where `first-job/` is a different worker with its own queue.

In a pnpm workspace, [start in the package that owns your function](docs/first-worker.md#save-and-finish-one-request). That keeps the queue beside the app and lets the shell read the right input file. For npm, try [the `apps/web` forecast](examples/workspace-forecast/README.md). In Next.js, [keep routes under `src/app/`](examples/next-postgres/README.md#add-one-app-router-route) if your pages are there. A second `app/` beside `src/` can hide them.

| Starting point | Next step |
| --- | --- |
| TypeScript or JavaScript | [Wrap a pure function](docs/first-worker.md#save-and-finish-one-request) · [Submit it from your server](docs/first-worker.md#queue-it-from-your-server) · [Set a deadline for one report](docs/first-worker.md#run-a-15-minute-calculation) · [Keep the worker running](docs/first-worker.md#keep-the-worker-running-beside-your-app) |
| AWS Lambda and API Gateway | [Recover a stock report after an HTTP timeout](examples/lambda-forecast/README.md). Check the original DynamoDB receipt from a new invocation. |
| Netlify Functions | [Save a forecast receipt in Blobs](examples/netlify-forecast/README.md) and check it after the function exits. Test the lost reply locally. |
| Vercel Workflow | [Recover an inventory report after the workflow stops polling](docs/inventory.md#what-if-vercel-workflow-finishes-before-the-report) · [Download ZIP](https://github.com/primitivesystemsdev/examples/releases/download/workflow-late-report-c9e0a6a4/workflow-late-report.zip) |
| Render | [Keep the invoice queue on a private service and recover it from your web app](examples/invoice-job/render/README.md) · Requires a paid service and disk |
| Docker Compose | [Keep the queue when a worker container is replaced](examples/invoice-job/compose/README.md) · [Make an HTTP request and read it from a new container](examples/invoice-job/compose/HTTP.md) |
| node-cron | [Check what was saved when the scheduler loses both replies](examples/invoice-node-cron/README.md) |
| NestJS | [Finish one approved invoice from a standalone command](examples/invoice-nest/README.md) |
| Elysia with Eden | [Recover the saved invoice after the client loses the reply](examples/invoice-elysia/README.md) · [Download ZIP](https://github.com/primitivesystemsdev/examples/releases/download/invoice-elysia-6df74bad/invoice-elysia.zip) |
| tRPC | [Check a lost mutation reply and handle a conflict in the same HTTP batch](examples/invoice-trpc/README.md) |
| Node API | [Return 202 and check the owner](examples/invoice-job/route.md) · [Recover a lost reply with curl, no checkout needed](examples/invoice-http/README.md#try-it-with-curl) · [Generate an Orval client](examples/invoice-openapi/ORVAL.md) or [choose another client](examples/invoice-openapi/README.md#try-the-full-flow-offline) · Lost the POST reply? [Check the approved file with `openapi-fetch`](examples/invoice-openapi/README.md#check-a-saved-order-after-editing-the-draft), even if the draft changed. |
| Angular SSR on Node | [Submit a stock forecast from a component and check it after a restart](examples/angular-forecast/README.md) |
| Vike with Hono | [Stop the dev server after HTTP 202 and finish the invoice in a worker](examples/invoice-vike/README.md) |
| Self-hosted Next.js | [Use an App Router session](https://github.com/primitivesystemsdev/nextjs-background-jobs/tree/252a358b18f5346c09556f6f464fc6f1e6b8592c/invoice/next) or [start a private export](https://github.com/primitivesystemsdev/nextjs-background-jobs) |
| Django CSV import | [Find an earlier upload](python/django_csv_import/README.md#find-an-import-after-closing-the-tab) or [try five invoices without a project](https://github.com/primitivesystemsdev/examples/releases/tag/django-invoice-import-7143c6d0) · [Import with django-import-export](python/django_csv_import/README.md) and see what rolls back if the worker stops before commit. |
| Django admin | [Add the CSV action to your billing app](python/django_billing/CSV.md#use-a-development-copy-of-billing) or try django-import-export and django-tables2 with [`django-billing-csv.zip`](https://github.com/primitivesystemsdev/examples/releases/tag/django-invoice-19f7f7f7). |
| Django billing app | [Match two customers' approved invoice batches on one worker](python/django_billing/README.md) · Keeps your existing task backends |
| Django Tasks | See when a task blocks your view with [`django-invoice-request.zip` (51 KiB)](https://github.com/primitivesystemsdev/examples/releases/tag/django-invoice-19f7f7f7) · [Use it beside `manage.py`](python/django_invoice/README.md#connect-an-existing-development-project) · [Queue and read a match from Django admin](python/django_invoice/admin_report.md) |
| aiohttp | [Drop the connection and recover the same report after a restart](python/aiohttp_reports/README.md#try-the-disconnect-without-opening-a-port). Download the CSV when the worker finishes. |
| FastAPI | [Add a worker to a signed-in app](python/first_worker/README.md#add-a-worker-to-an-existing-fastapi-app) · [Verify the wheel](python/first_worker/README.md#start-from-one-verified-wheel) · [Create an editable Python worker](python/first_worker/README.md#create-an-editable-project) |
| FastCRUD | [Read two pages of paid orders](python/fastcrud_sales/README.md) and finish the day’s total after the app exits. |
| Plop or Turborepo | [Create a CSV worker from your existing generator menu](https://github.com/primitivesystemsdev/node-background-worker/blob/7aed45cb8a4a59ef377959790ce8d8c81bcd7170/PLOP.md) |
| New Turborepo workspace | [Set up a packing worker with `create-turbo`](turborepo/README.md). Save five orders and finish the plan from a new terminal. |
| New project | [Clone the Node template](https://github.com/primitivesystemsdev/node-background-worker) · [Use shadcn](examples/own-function/README.md#install-the-report-in-an-existing-app) · [Install an agent guide](docs/plugins.md#build-a-first-csv-export-worker) |

For a managed job, [try a free hosted export](docs/hosted-export.md#try-the-export-without-cloning-the-repo) with synthetic data. To [move a saved report to a hosted worker](examples/own-function/README.md#run-the-same-report-on-primitive), compare the result locally before approving a run. Custom [SDK jobs](https://github.com/primitivesystemsdev/typescript-sdk) use credit. Send up to 256 KiB of non-sensitive JSON and allow [up to one hour per attempt](https://primitivesystems.dev/limits).

<details>
<summary>Test your own Node.js function before connecting it</summary>

Already have `first-job/`? Skip setup and [check any earlier request](#already-sent-a-request).

In your app package, choose a pure function that takes and returns plain JSON. Use `.mts` for TypeScript in CommonJS or `.mjs` for JavaScript. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. With approval, npm 11 downloads the CLI.

**Considering hosting?** Check the shape and size of a small synthetic `sample.json` before setup. This runs no app code and creates no queue.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.99.0 --check-stage-input < sample.json
```

For `[{"units":3},{"units":5},{"units":"7"}]`, expect `Check list item 3.` If the function expects numbers, try `7` without quotes in a fresh sample. Expect `"ok":true`. Keep saved inputs unchanged. A pass doesn’t test your code. Local workers can accept inputs that hosting rejects.

**Create a local worker** with your own file and export.

With permission to download the CLI, preview the worker for your export. This reads the entry without running it, creating a worker or opening a queue.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.99.0 --plan-function './src/report.ts#buildReport'
```

Stop for review. Require `schemaVersion: 1`, `stop: true` and `setupAuthorized: false`. Match `entrySha256` to your file. Review `argv`, the planned paths, sizes and SHA-256 digests, and the imports. Stop on a mismatch or an existing `first-job/`. If anything changes, plan again. Only with explicit setup approval, run the following command.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.99.0 --init --from './src/report.ts#buildReport'
```

Check every generated file against the plan before use. Match `spec` and `sha256` in `first-job/job.json` to the reviewed export and digest. Stop on mismatch.

Stop on any error. Skip the printed `demo-1` commands. Review `first-job/job.json`, your module and its imports. The check runs top-level code with your permissions.

```sh
node first-job/worker.mjs check-module
```

Expect `{"status":"loaded"}`. To call the function once and print the result without saving a request, preview it with a small synthetic `sample.json`.

```sh
node first-job/worker.mjs preview --input-file sample.json
```

Ready to [save a request](examples/first-worker-package/README.md#create-the-worker)? Continue at `request report-1` on the same private disk. Skip setup.

From this checkout, `node --test examples/own-function/worker.test.mjs` tests only the bundled report.

For a new version of your calculation, [keep the previous queue and create a new one](docs/first-worker.md#run-an-edited-or-second-function). [Check ownership on every download](examples/own-function/README.md#serve-a-report-from-a-node-app). You can also [replay a CSV retry without cloning](docs/first-worker.md#try-a-worker-without-cloning-this-repository) or [compare interactive sandboxes](https://primitivesystems.dev/blog/primitive-vs-agent-sandboxes).

</details>

[Agent quickstart](AGENTS.md) · [Frameworks and checks](WORKER-EXAMPLES.md) · [Versioned examples feed](https://raw.githubusercontent.com/primitivesystemsdev/examples/main/feed.json) · [Next.js recovery](nextjs/README.md) · [Workload comparison](docs/compare.md) · [Agent plugins](docs/plugins.md) · [MPP checks](mpp/README.md)

## Which example should I run?

**Already sent a request?** [Check the original job](#already-sent-a-request) before setup or another attempt.

[Web apps](#web-apps) · [Files and reports](#files-and-reports) · [Agents and automation](#agents-and-automation) · [Queues and deployment](#queues-and-deployment) · [Full catalog](EXAMPLE-CATALOG.md)

### Web apps

[Finish a CSV while Express is stopped](examples/express-export/README.md) or [test a FastAPI restart](worker-pilot/fastapi/README.md#run-it-without-cloning). [All web app examples](EXAMPLE-CATALOG.md#web-apps)

### Files and reports

[Check a CSV for missing rows](docs/csv-completeness.md) or [queue a 50-page PDF in Next.js](examples/statement-pdf/next/README.md). [All file and report examples](EXAMPLE-CATALOG.md#files-and-reports)

### Agents and automation

[Let a tool return before the report is ready](docs/agent-tool-timeout.md). [Agent, webhook and workflow examples](EXAMPLE-CATALOG.md#agents-and-automation)

### Queues and deployment

[Check whether a saved job finishes without a client retry](docs/first-worker.md#will-the-job-finish-if-the-customer-never-retries). [Queue, scheduling and deployment examples](EXAMPLE-CATALOG.md#queues-and-deployment)

## Did a retry write the same CSV twice?

**Test a CSV retry locally.** No account needed. With approval to download, use an empty private folder, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.99.0 --local-sample
```

The worker crashes after saving 200 synthetic rows. The retry skips the write. The temporary database is removed. Look for `"attempts":[42,0]`, `"writes":1` and `"hosted":false`.

[Replay both attempts offline](worker-pilot/retry/README.md) and download the CSV. A second copy has the same hash as the first.

**Using Python?** [Download one file](https://primitivesystemsdev.github.io/examples/retry/#python) or [run it from this checkout](python/README.md#compare-two-csv-retries-with-python). The script drops the reply after SQLite saves 200 rows. Try both request IDs and count the copies. You need Python 3.11+ with SQLite and no account.

Use Node 24. Review [the simulation](examples/worker-crash.mjs), then run this from the root. No credentials, package downloads or hosted calls are needed.

```sh
node examples/check.mjs
```

Both runs simulate the worker exiting with 42 after committing. Both retries exit with 0. Both produce the same file digest. Compare the number of records in SQLite.

| Retry key | Committed records |
| --- | ---: |
| Reuse the original export ID | 1 |
| Use a new ID for each attempt | 2 |

This demonstrates why file integrity alone cannot prove how many writes occurred. [Check an existing worker](https://primitivesystems.dev/guides/worker-crash-after-write) or [run a separate hosted demo](https://primitivesystems.dev/try) with synthetic rows.

## Can a customer close the tab and get a private CSV after a deploy?

The [Next.js SaaS Starter example](saas-starter/README.md) adds an inventory simulation to [nextjs/saas-starter](https://github.com/nextjs/saas-starter/tree/6e33e58b1e553a41fe22e6b941a7229a002de361). The app saves the request in Postgres before submitting the job. If the response is lost, it reuses the same idempotency key to recover the run. The [download route](saas-starter/app/api/forecasts/route.ts) checks ownership and team membership again after verifying the file.

The [recovery test](saas-starter/verify.mjs) restarts Next.js twice for each format, a one-row summary and a [100,000-row CSV](saas-starter/README.md#verify-the-100000-row-csv) of 2,266,683 bytes. Two submissions produce one run and one write. Revoking access during the download returns 404. The test uses a local database and a simulated Jobs API. It doesn't measure hosted execution time.

## Should we replace an existing worker?

For pg-boss, start with a transaction if the job writes to the same database. If it buys a shipping label, a transaction cannot tell you whether the carrier accepted the purchase. Run [the local recovery lab](examples/pg-boss-recovery/README.md) with Docker Compose. It checks a query that outlives its job and drops a real HTTP response. Two completed jobs should point to one label.

For BullMQ, check whether the request ever reached Redis. If a server exits after a database commit and before enqueue, worker retries have nothing to pick up. A [transactional outbox](queue-bridge/RECOVERY.md#when-a-plan-edit-must-also-enqueue-work) keeps the request with the plan edit. The application still needs to schedule the relay.

For a slow worker, run `node queue-bridge/demo.mjs` with Node 24.24+ on the 24.x line. It compares identical work on the queue thread and a separate worker thread. Then it simulates losing a submission response. The pending plan should produce one report even after switching new work back to threads. No installation, API key or network is needed.

A worker thread won [our three-plan comparison](queue-bridge/RESULTS.md). If restarts are the problem, [interrupt a real BullMQ worker after it saves the calculation](queue-bridge/README.md#exercise-real-queue-recovery). A replacement must finish from the saved result with its calculation executors disabled. PostgreSQL teams can [compare holding a row lock with a short transaction and a lease](queue-bridge/postgres/README.md) without installing Redis.

If you see `could not renew lock` or `job stalled more than allowable limit`, [measure timer delays on the worker that owns the lock](https://github.com/primitivesystemsdev/worker-delay). A different worker can report the stall. Check for a restart and count destination writes before you retry. [Try a two-worker incident in Copilot CLI](docs/plugins.md#triage-a-bullmq-stall-in-copilot-cli) using synthetic timings.

To check a worker you already run, [convert its PostgreSQL receipts to a local trace](docs/retry-trace.md). Try the [retry inspector](https://primitivesystems.dev/tools/retry-inspector) with the built-in cases or open a sanitized file. No Primitive account required.

[Reproduce the crash on PostgreSQL and SQLite](docs/retry-report.md). The same 100,000-row file can be written twice if a retry changes keys. [Compare 300 exports](docs/compare.md) across PostgreSQL, direct ECS on Fargate, Trigger.dev, Inngest and Primitive Systems. The offline calculator separates retry costs and invocation counts from the parts you need to measure on your host.

## Run the report locally

[The report](jobs/report.ts) and [manifest](jobs/report.json) are generated by the public 0.2.0 CLI. Use a fresh copy with Node 24.24+ on the 24.x line and npm 11. Review the [signed install guide](https://primitivesystems.dev/docs/install) and verify the publisher independently. Run its dry run first. Once you approve the dependency changes, use its install command in this folder. The SDK and CLI come from signed HTTPS archives.

```sh
# Full examples repository only. In the standalone Next.js app use npm run validate and npm test after the build.
./node_modules/.bin/primitivectl validate jobs/report.ts --json
node examples/check-report.mjs
```

The first command checks the build. The second runs the sample normally, then with a crash after the first commit. Expect a 4,107-byte CSV each time. The retry must return its [own file ID and the original receipt](docs/private-downloads.md#which-id-should-a-retried-job-return). The check uses a synthetic account and an in-memory store. It sends nothing to Primitive.

The crash flag calls `process.exit(42)` in a disposable Node worker. Keep it in controlled tests. A worker thread shares your machine’s permissions, so run only reviewed code.

## Recover a lost Next.js response

[Create just the App Router project](nextjs/README.md#create-a-local-app) with Create Next App or use the `nextjs` directory in this repository. The loopback test drops a response after a durable write, restarts both processes and recovers the original request. It verifies the CSV with the SDK, denies a second session and blocks a corrupted download. Use the [integration guide](docs/nextjs.md) when moving to a hosted project.

## Run a Monte Carlo inventory simulation in TypeScript

[How much stock will last 30 days?](https://primitivesystemsdev.github.io/examples/stock/) Pick a quantity, see how many months the shop runs short and [run the same calculation offline](worker-pilot/stock/README.md#run-the-job). The 19 KB ZIP lets you keep the result after closing the terminal. It includes the worker from our [Epic Stack example](https://github.com/primitivesystemsdev/epic-stack-with-primitive/blob/1f20cf6b0897892623cc7aa2791b94a9e1c6dd5f/README.md).

[Inventory](jobs/inventory.ts) calculates the chance of running out of stock over 30 days. The job accepts a seed, initial stock and a bounded trial count. It uses no network or native modules and returns three integers. After installing the signed tools, run the following from the repository root.

```sh
./node_modules/.bin/primitivectl validate jobs/inventory.ts --json
node examples/check-inventory.mjs
```

A seed of 41, 300 units of stock and 100,000 simulated months give 49,415 stockouts and a total shortfall of 1,319,085 units. These are synthetic draws from a uniform distribution. A real forecast needs a model fitted to your demand. The local test spends no credit. [See the expected output and estimate the cost of a 25-minute version](docs/inventory.md).

[Try this forecast in AI SDK Chat](skills/approved-job-receipt/SKILL.md#run-one-local-forecast) with a local Node worker and SQLite. Check the input before approving it. Already clicked? [Read the saved request first](docs/plugins.md#did-the-approved-job-start). For a remote job, [simulate a lost reply](ai-sdk-worker/README.md#what-if-the-app-stops-after-approval) without paying for a run.

## Check a payment request without paying

An eligible US business workspace owner can prepay for **50,000 compute seconds for $5 plus applicable tax** using the Machine Payments Protocol (MPP) and a Stripe Shared Payment Token. Each purchase needs a recent sign-in and separate approval of the exact amount in Billing. A project key cannot authorize it.

The [402 challenge](docs/machine-payments.md#which-endpoint-returns-the-402-challenge) comes from `POST https://primitivesystems.dev/mpp/credits` after owner approval. Without that approval a POST returns 403.

Check the [public availability endpoint](https://primitivesystems.dev/mpp/credits) with one GET or run the [TypeScript check](mpp/check-compute.ts) from the repository root with Node 24.24+ on the 24.x line. The script compares the offer with OpenAPI. It needs no wallet, credentials or packages.

```sh
curl -qfsS --max-time 12 https://primitivesystems.dev/mpp/credits
node mpp/check-compute.ts
```

The GET should return `enabled` and `livemode` set to `true`. The script reports `advertised` after both checks pass. A 402 asks for payment. The [offline verifier](mpp/README.md) checks the merchant, purchase ID, tax-inclusive amount and expiry on a challenge. [How to verify settlement and avoid paying twice](docs/machine-payments.md).

## Use the public docs in a coding agent

Using Spec Kit? [Plan a 90-second report with a 10-second request limit](https://github.com/primitivesystemsdev/spec-kit-first-worker#plan-one-report). Decide what has to finish after the tab closes, then write a test for a lost reply. The command works in Claude Code, Codex and Copilot skills.

Using OpenSpec? [Try a lost reply and a worker crash](examples/openspec-job-receipt/README.md#try-the-two-failures-offline) before choosing a queue. Give your agent five recovery cases to check in your app.

[Can two 90-second exports finish in two minutes?](docs/mcp-clients.md#size-two-csv-exports-in-copilot-cli) Compare one worker with two in Copilot CLI using sample timings. The planner starts no jobs.

In [VS Code, GitHub Copilot CLI or Gemini CLI](docs/mcp-clients.md), add the public Streamable HTTP endpoint and check a retry estimate. The configuration examples list the five tools by name and require no Primitive key.

In Codex or Claude Code, [connect the read-only documentation server to one project](docs/mcp-clients.md#connect-one-project). Check the price and limits of a twice-monthly simulation, compare with an existing worker and disconnect from the same project. No Primitive login, plugin or API key is required.

In Claude on the web, [connect the public docs](docs/plugins.md#connect-claude-to-the-public-docs) at `https://primitivesystems.dev/mcp`. The connector provides five read-only tools and needs no Primitive key. Ask it to check the limits for a 30-minute private CSV export or [estimate the cost of retries](docs/mcp.md). For other clients, see [the MCP Registry and Context7 setup](docs/plugins.md#documentation-in-your-agent).

For a pinned copy, review the [1.0.4 plugin ZIP and SHA-256 checksum](https://github.com/primitivesystemsdev/examples/releases/tag/plugin-v1.0.4) against the [release source](https://github.com/primitivesystemsdev/examples/tree/91a1f7907bea9e182c8734cfe6f4ed111687cf36/plugins/primitive-systems). The ZIP contains the plugin alone. For [Codex](docs/plugins.md#codex) or [Claude Code](docs/plugins.md#claude-code) marketplace installation, use the repository URL in the guide. Both clients need a marketplace manifest outside the plugin directory.

[Browse workload comparisons](https://primitivesystems.dev/blog) or read the [Markdown index](https://primitivesystems.dev/blog/llms.txt).

[Install the plugin from this repository](docs/plugins.md) for the two checklists and the [read-only MCP server](https://primitivesystems.dev/agents#documentation-mcp). Ask about a workload, estimate a retry, or diagnose duplicate writes using a local synthetic example. [Try all five tools](docs/mcp.md) with `node examples/estimate-job.mjs` and check a 300-job cost estimate. You can also install just one skill.

<a name="build-a-first-csv-worker-with-claude-code-or-github-copilot"></a>

### Install the first Node.js worker skill in your project

[Get the three commands for your coding agent](https://primitivesystemsdev.github.io/examples/skills/#first-node-csv-worker). Preview the guide, install one pinned copy and check the project folder.

In Codex, [try a restart with the First Worker plugin](docs/plugins.md#try-a-first-worker-in-codex). It adds one skill without connecting a server. The sample saves an invoice, exits and reads the total from a fresh process.

**On serverless hosting?** [Save a forecast, close the tab and check it after signing in again](https://github.com/primitivesystemsdev/typescript-sdk/blob/7e56a8b20ae819c300c5425b9a6d51eed4f985be/examples/forecast/next.md#reopen-the-forecast-in-react). The Next.js example uses PostgreSQL. Opening the result page never submits a job.

Use the [Node skill](skills/first-node-csv-worker/SKILL.md) for the editable TypeScript example or a CSV export. For Python, [try a Django task after commit](docs/plugins.md#try-a-first-django-worker) or [install the FastAPI skill](docs/plugins.md#try-a-first-fastapi-worker).

**For a specific version**, [preview and install the pinned Node guide](docs/plugins.md#build-a-first-csv-export-worker) with GitHub CLI. Without a GitHub login on the project machine, [transfer one reviewed guide offline](docs/offline-skills.md).

Using Factory Droid or sharing a skill across checkouts? [Pin the worker guide in `package.json`](docs/plugins.md#pin-the-node-guide-in-packagejson), restore it with `skills sync` and verify the installed file.

<a name="preview-six-worker-guides-without-cloning"></a>

<a name="preview-seven-worker-guides-without-cloning"></a>

#### Preview eight worker guides without cloning

[Browse the guides](https://primitivesystemsdev.github.io/examples/skills/) or list them from an empty folder with npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. `npx` runs the CLI, downloading it if needed. `--list` fetches all eight archives and shows names and descriptions without installing a guide. Stop if the guide you want is missing.

```sh
npx --workspaces=false --ignore-scripts skills@1.12.2 add https://primitivesystemsdev.github.io/examples/ --list --no-telemetry
```

| What you want to do | Guide |
| --- | --- |
| Check a Python `calculate(batch)` against a known answer before choosing a worker | [`first-python-worker`](skills/first-python-worker/SKILL.md) |
| Time a pure TypeScript function and decide if it needs a worker | [`first-typescript-worker`](skills/first-typescript-worker/SKILL.md) |
| Finish a Node.js CSV export after the app exits | [`first-node-csv-worker`](skills/first-node-csv-worker/SKILL.md) |
| Return 202 from Node or Next.js and read live PostgreSQL orders in a separate process | [`first-postgres-worker`](skills/first-postgres-worker/SKILL.md) |
| Resume a FastAPI CSV download from a saved PostgreSQL export | [`first-fastapi-worker`](skills/first-fastapi-worker/SKILL.md) |
| Import a Django invoice CSV in one transaction and check a lost reply | [`first-django-worker`](skills/first-django-worker/SKILL.md) |
| Get a forecast after a Pydantic AI chat closes | [`first-pydantic-ai-worker`](skills/first-pydantic-ai-worker/SKILL.md) |
| Approve a local forecast in Vercel AI SDK Chat and read the result after closing the tab | [`approved-job-receipt`](skills/approved-job-receipt/SKILL.md) |

Already tried a Python calculation? [Check its receipt](python/own_calculation/README.md#check-the-receipt) in the original folder before setup.

**Optional project copy for Codex.** Read the guide first. This example copies the Python guide. For a different task, replace `first-python-worker` with one name from the table. Stop if the project already has that guide. Run this from the project root in your own terminal. The CLI can skip confirmation in an agent session.

```sh
npx --workspaces=false --ignore-scripts skills@1.12.2 add https://primitivesystemsdev.github.io/examples/ \
  --project --skill first-python-worker --agent codex --copy --no-telemetry
```

Confirm only your chosen guide under `.agents/skills/`. Other agents can read this folder too. If offered `find-skills`, choose **No**. The CLI can save that answer in `~/.agents/.skill-lock.json`.

Review `.agents/skills/<name>/SKILL.md` before starting a new session. For `approved-job-receipt`, also read `references/acceptance.md` in the guide folder. The catalog can change. Compare `wellKnownDigest` in `skills-lock.json` with the guide’s `digest` in the [catalog](https://primitivesystemsdev.github.io/examples/.well-known/agent-skills/index.json). With the matching checkout you can [check the copied files and lock offline](docs/plugins.md#check-a-project-catalog-copy). Worker setup is separate.

#### Pin one guide to a Git commit instead

**Already started?** For a Python trial, [check the original module, case and folder](https://github.com/primitivesystemsdev/examples/blob/463f024ddb6520c0d18bd9a12669a5294f955574/skills/first-python-worker/SKILL.md#already-tried). For the TypeScript sample, [check `report-1`](https://github.com/primitivesystemsdev/examples/blob/463f024ddb6520c0d18bd9a12669a5294f955574/skills/first-typescript-worker/SKILL.md#already-saved-or-not-sure) on the original disk. Skip setup.

Start in an empty private folder. You need Git, npm 11 and Node 24.24+ on 24.x. Read the [pinned guides](https://github.com/primitivesystemsdev/examples/tree/463f024ddb6520c0d18bd9a12669a5294f955574/skills) first. Check what the pinned copy asks your agent to do before giving it access to tools.

To list the guides in this revision without installing one, run the command below. It downloads the CLI and repository. Both commands disable CLI usage telemetry. The installer can still send a security audit request.

```sh
npx --workspaces=false --ignore-scripts skills@1.12.2 \
  add primitivesystemsdev/examples@463f024ddb6520c0d18bd9a12669a5294f955574 --list --no-telemetry
```

Look for eight worker guides including `first-python-worker`. Stop if your guide is missing. To install one, open your own terminal at the project root. Agent sessions can skip confirmation. This command copies the Python guide. For a different guide, change `skill`. For Claude Code, replace `--agent codex` with `--agent claude-code`. Stop if the guide is already installed.

```sh
skill=first-python-worker
rev=463f024ddb6520c0d18bd9a12669a5294f955574
npx --workspaces=false --ignore-scripts skills@1.12.2 add "primitivesystemsdev/examples@$rev" \
  --project --skill "$skill" --agent codex --copy --no-telemetry
```

`--project` overrides a global install preference. Confirm only the guide you chose. Decline the optional `find-skills` install. Stop if the plan includes an overwrite or a path outside the project. The CLI can remember these choices in `~/.agents/.skill-lock.json`.

Review the file for your client below and the project’s `skills-lock.json`. For `approved-job-receipt`, also check `references/acceptance.md` inside the skill folder. For the selected guide, check that `installMode` is `copy` and both `ref` and `commit` match `$rev`. [Check the guide’s contents](docs/plugins.md#choose-the-check-for-your-copy) before starting a new session. The worker itself needs a separate installation.

| Client for `--agent` | File to review |
| --- | --- |
| `codex`, `cursor`, `opencode`, `github-copilot` or `windsurf` | `.agents/skills/<name>/SKILL.md` |
| `claude-code` | `.claude/skills/<name>/SKILL.md` |

[Check the pinned Python copy](docs/plugins.md#check-the-git-pinned-python-guide) before asking your agent to test a function. Kept the TypeScript copy from `3e40e585`? [Check that earlier pin](docs/plugins.md#check-the-git-pinned-typescript-guide).

In OpenCode V2, [choose where a 90-second report should run](docs/check-job-input.md#choose-a-worker-in-opencode). Need live rows? [Check your own PostgreSQL query](docs/check-job-input.md#check-your-own-query) or [try the sample orders route](docs/check-job-input.md#test-the-monthly-route) before installing a driver.

For help with the code, [load the eight worker guides from one catalog](docs/plugins.md#load-the-eight-worker-guides-in-opencode-v2) or [check a sample and run it in a fresh terminal](docs/check-job-input.md#run-the-checked-sample-as-a-first-background-job). For Claude Code, [install the worker plugin](docs/plugins.md#build-a-worker-in-claude-code).

### Let someone close the chat while a tool runs

For Python, [run a Pydantic AI tool in a separate worker](python/CHAT.md) or [resume the original chat](python/CHAT.md#resume-the-same-chat-after-approval). [Preview and install the skill with GitHub CLI](docs/plugins.md#try-a-first-pydantic-ai-worker) before adding it to a project.

Lost the reply in AI SDK Chat? Skip setup and [check the original action](docs/plugins.md#did-the-approved-job-start). For a new install, set `skill=approved-job-receipt` in the [skills CLI steps](#install-the-first-nodejs-worker-skill-in-your-project) above. Review the [guide](skills/approved-job-receipt/SKILL.md) and [acceptance checks](skills/approved-job-receipt/references/acceptance.md) together.

Try asking “Our chatbot runs a forecast. Add approval and a status page. Show me what happens if I close the chat and the worker loses its reply.” The [four-process demo](ai-sdk-worker/README.md#what-if-the-app-stops-after-approval) saves the approval, exits, then drops the reply. Replay the same chat and count how many requests reach the simulated provider.

### Standalone skills

The two guidance skills below are also available in the documentation plugin. The implementation guides above are distributed separately.

- [Primitive background jobs](skills/primitive-background-jobs/SKILL.md) covers evaluation, integration and private downloads.
- [Diagnose job retries](skills/diagnose-job-retries/SKILL.md) inspects a sanitized ledger from any worker.

After installation, the two checklists work offline. They need no Primitive account or executable scripts to evaluate a workload or a sanitized ledger. For a separate runnable example, see the [offline crash test](examples/worker-crash.mjs).

[Preview one checklist with GitHub CLI](docs/plugins.md#preview-one-checklist-with-github-cli) using its exact path and revision. For a project shared by Codex and Claude Code, [add both checklists and verify the installed files offline](docs/plugins.md#compare-workers-inside-a-project).

Review the skill and the target project before installing. Installation uses the network to fetch the skills CLI and the selected skill. Choose one command for your client in a trusted project. The [published skills index](https://primitivesystems.dev/.well-known/agent-skills/index.json) lists the current digests.

```sh
npx skills@1.11.0 add https://primitivesystems.dev -a codex -s primitive-background-jobs --copy
```

```sh
npx skills@1.11.0 add https://primitivesystems.dev -a claude-code -s primitive-background-jobs --copy
```

Try asking “Can this Next.js route finish after the app restarts? Compare it with an existing worker and describe how to verify a private download without changing the project.”

[Integration and cost checks](docs/nextjs.md) · [API reference](https://primitivesystems.dev/openapi.json) · [Agent guide](https://primitivesystems.dev/agents) · [Service status](https://primitivesystems.dev/status)

## License

The [MIT license](LICENSE) applies to the first-party example code and accompanying documentation in `examples/`, `jobs/`, `mpp/`, `n8n/`, `nextjs/`, `python/`, `queue-bridge/`, `saas-starter/` and `skills/`. The [plugin license](plugins/primitive-systems/LICENSE) lists its six covered files. The [public TypeScript SDK](https://github.com/primitivesystemsdev/typescript-sdk/blob/main/LICENSE) has its own MIT license.

These grants exclude branding, trademarks, the CLI, the hosted service and private platform code. Third-party code and dependencies retain their own licenses.
