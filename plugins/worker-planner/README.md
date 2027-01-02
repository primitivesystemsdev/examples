# Plan a background worker in Claude Code

Where should your first background job run? Ask `choose_worker_placement`. If you need a queue, check your deadline with `compare_worker_counts`. Both tools run locally. They start no jobs and require no Primitive account or npm install.

**Already using `/reports` in Next.js?** [Plan a first monthly export without replacing the page](#plan-a-monthly-report-in-nextjs).

**Have a TypeScript function?** [Check it before setting up a worker](#check-an-existing-typescript-function).

**Lambda forecast taking too long?** [Check a lost reply or plan a new forecast](#plan-a-lambda-forecast).

**First statement PDF?** [Decide whether later edits belong](#plan-a-monthly-statement-pdf).

**First Python worker?** [Check your own calculation](#check-an-existing-python-function) or [compare a FastAPI CSV export with a NiceGUI invoice match](#plan-a-first-python-worker).

## Read one guide first

**Lost a save reply?** Don’t submit again. Skip setup and [check the original request](../../worker-pilot/agent/recover.md).

For a new calculation with Worker Planner 1.12.0 or 1.13.0 already connected, ask Claude Code this before choosing a worker.

```text
Read only the MCP resource primitive-worker://guides/node.md from Worker Planner. In its fee example, which orders are charged, what is the total fee, and is exactly 10,000 cents charged? Answer briefly, or say you can't read it, then stop. Don't run commands, change settings or open my files.
```

Expect C and D, 500 cents total and no fee at exactly 10,000. If the answer differs or your client lacks resources, [read the Node.js guide directly](../../worker-pilot/agent/node.md). Claude Code can send the guide to your model provider.

## Review first

Claude Code downloads an **unsigned** MCPB from GitHub when it loads the server, then runs it with `node` from your PATH. Use Node 22.24.0 or newer.

Review the [plugin manifest](.claude-plugin/plugin.json) and [server source](https://github.com/primitivesystemsdev/examples/blob/b7f7b1df06c3ec12596f4b0924c16eab24c32ac9/examples/worker-planner/server.mjs). The [1.13.0 bundle](https://github.com/primitivesystemsdev/examples/releases/download/worker-planner-v1.13.0/primitive-worker-planner-1.13.0.mcpb) has SHA-256 `e107163867e697029b4f8b93e7af8673cc0ce6cb1cde8766ae4c25b86b7f9dfc`. To verify the download yourself, use [manual setup](https://github.com/primitivesystemsdev/examples/blob/main/examples/worker-planner/README.md#connect-worker-planner-1130) instead. Keep organization policies and folder trust checks in place.

## Install

**Already started a Python trial?** [Check its receipt](#check-an-existing-python-function) and stop.

**Did a save time out?** It may have succeeded. Skip setup and check the original [Next.js export](#plan-a-monthly-report-in-nextjs), [Lambda forecast](#plan-a-lambda-forecast), [statement PDF](#plan-a-monthly-statement-pdf), [FastAPI export](https://github.com/primitivesystemsdev/examples/blob/5271473f691507f1d05b9ce0a156b50e9afcb824/python/postgres_reports/readings/README.md#save-once-and-check-by-id), [NiceGUI invoice match](https://github.com/primitivesystemsdev/examples/tree/69663cf16634b474feedec5cbfff9f76c20ab1ac/python/nicegui_invoice), [Fastify report](#plan-a-fastify-build-report) or [bills report](#plan-an-overdue-bills-report) first.

If you connected the planner another way, skip this install. Version 1.7.0 added the FastAPI export and NiceGUI invoice examples. [Version 1.6.0](https://github.com/primitivesystemsdev/examples/blob/main/examples/worker-planner/README.md#connect-worker-planner-160) added the Fastify build and overdue bills examples. [Version 1.0.0](https://github.com/primitivesystemsdev/examples/releases/tag/worker-planner-v1.0.0) still works for [comparing worker counts](#try-six-synthetic-jobs). Version 1.1.0 also answers placement questions. Version 1.2.0 added local examples. Version 1.3.0 distinguishes your own PostgreSQL query from the sample report. [Version 1.3.1](https://github.com/primitivesystemsdev/examples/blob/59108107fe8eff59243ef6dc05358e12154e813e/plugins/worker-planner/README.md) keeps the forecast’s recovery command pointed at the worker that saved it.

In a trusted project, check `node --version` and `claude plugin list --json`. If `primitive-tools` points to this repository, run `claude plugin marketplace update primitive-tools`. Stop if it points elsewhere. Add it only if missing.

```sh
claude plugin marketplace add --scope local https://github.com/primitivesystemsdev/examples.git
```

**Already installed?** An upgrade is optional. In the plugin manager, update only `worker-planner@primitive-tools` in its original scope. If the scope is unclear, stop. Skip the install command.

**New install?** Check `claude plugin list --available --json` for `worker-planner@primitive-tools` version `1.13.0` from `./plugins/worker-planner`. To enable it for yourself in this project, run

```sh
claude plugin install --scope local worker-planner@primitive-tools
```

After a new install, check `claude plugin list --json` for **installed** version `1.13.0`. Refreshing the catalog alone doesn’t confirm an upgrade. Look for `plugin:worker-planner:primitive-worker-planner` in `claude mcp list`. An untrusted folder may show `Not checked`.

Start a new session and check `/mcp` for both tools. If only `compare_worker_counts` appears, skip placement.

## Check an existing TypeScript function

**Already submitted a report or unsure?** Stop. As its owner, check the original request in your app. Keep code, files and IDs out of chat.

For a new report with no queue, look for `typescript_function` under `choose_worker_placement` in `tools/list`. If it's missing, [review the function locally](https://github.com/primitivesystemsdev/examples/blob/f60e49e9e52fd5f70dfee3aea14c72637a6cf069/examples/first-worker-package/README.md#try-your-function-before-choosing-a-queue).

```text
Call choose_worker_placement once with the facts below. Show path and example.existingJob first. Stop before downloading or running anything.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"standalone_typescript","jobSize":"small","data":"non_sensitive","exampleFor":"typescript_function"}
```

Expect `compare_hosted`. If the app and worker can both write to one private directory on the same machine’s persistent disk, change only `sharedPrivateDisk` to `true`. Expect `local_worker`.

In Worker Planner 1.11.0, 1.11.1, 1.11.2, 1.12.0 or 1.13.0, `example.checkInput` uses `--check-input` for a local worker and `--check-stage-input` for a hosted comparison. Both checks run locally. A millisecond timestamp can pass the first check and exceed the hosted range. Versions 1.10.0 and 1.10.1 show the hosted check for both paths. Use `--check-input` for local jobs.

Ask before downloading or running the CLI. Write down what a synthetic input should produce. Check the input and inspect the function path. Neither check loads your code. Review the entry and imports, then get separate approval to run the code. Use a writable development checkout for the trial. It creates a temporary queue in the app package and leaves no receipt to recover.

## Before creating a local TypeScript worker

If a report might already be saved, check the original request and stop. For a new report with no queue, the app and worker need the same private, persistent disk.

With Worker Planner 1.13.0 connected, look for `typescript_setup` under `exampleFor`. Keep project paths, code and data private. If these facts fit, try this in Claude Code.

```text
Call only choose_worker_placement once. Show the review steps for a first local report. Do not run the returned commands or write files.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":true,"calculation":"standalone_typescript","jobSize":"small","data":"non_sensitive","exampleFor":"typescript_setup"}
```

Expect `local_worker` with `typescriptSetup`. Read `existingJob` first. [Check the 12 proposed files](https://github.com/primitivesystemsdev/examples/blob/main/examples/worker-planner/README.md#preview-setup-for-a-first-typescript-worker) before approving setup. The reply gives you instructions and starts no worker.

## Plan a Lambda forecast

**Already clicked Start in the Lambda example?** As the original owner in the same app, use only `GET /reports/{id}` with the original ID. Keep it out of chat. Stop on any error, including 404 or `409 unknown`. Never repeat the POST to check.

For a new forecast, keep an existing queue if it meets the deadline. For this example, there’s no queue or shared disk and the calculation must outlive the request and the tab. The app keeps authorization and DynamoDB access. Only a small, non-sensitive snapshot goes into the calculation.

Check `choose_worker_placement` in MCP `tools/list`. If `inputSchema.properties.exampleFor.enum` lacks `lambda_forecast` (1.7.0 and earlier), skip the prompt and [review the offline trial](https://github.com/primitivesystemsdev/examples/releases/tag/lambda-forecast-f91d82dc). Otherwise use these synthetic facts.

```text
Call only choose_worker_placement once. Show path and example.existingJob first. Stop before downloads, commands or changes.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"standalone_typescript","jobSize":"small","data":"non_sensitive","exampleFor":"lambda_forecast"}
```

Expect `compare_hosted` and a plan to rehearse a lost 202 offline. Changing only `existingQueueMeetsDeadline` to `true` gives `existing_queue` without the trial. Get separate approval before downloading, installing or running tests. The trial needs no AWS account or paid run.

## Plan a monthly statement PDF

**Save reply lost?** Don’t submit again. As the original owner, use only GET with the original revision URL, then stop. Keep IDs out of chat.

For a new statement, say the app and worker share PostgreSQL but no disk. There’s no queue.

```text
Call only choose_worker_placement once. Show nextCheck first, then path. Don't read files, download anything or run commands.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"other","jobSize":"unknown","data":"sensitive"}
```

Expect `database_queue`. Save an immutable revision with its owner and ordered inputs before returning 202. Later edits must leave the PDF unchanged. Query live rows only when edits should appear.

Next, review the [no-shared-disk example](https://github.com/primitivesystemsdev/examples/blob/e352d0f269801f62aea912197b6a0ac2bc9169f5/examples/statement-pdf/shared/README.md). Running it needs separate approval.

## Check an existing Python function

**Already started a trial or lost the reply?** Skip setup. With permission, [check the extracted ZIP trial](https://github.com/primitivesystemsdev/examples/blob/a56cfe5bb2a358627ec6331cf3e48b22a8beb754/python/own_calculation/ZIP.md#already-started-or-lost-the-reply) or [check the checkout trial](https://github.com/primitivesystemsdev/examples/blob/a56cfe5bb2a358627ec6331cf3e48b22a8beb754/python/own_calculation/README.md#check-the-receipt) in the original folder. This never imports the calculation. If you cannot confirm the result, keep the folder and stop. Never repeat the trial to check. For a report saved in your app, read its original URL as the original owner instead.

For a new synchronous `calculate(batch)`, check that `choose_worker_placement` lists `python_function` under `inputSchema.properties.exampleFor.enum`. If it’s missing, [read the ZIP guide](https://github.com/primitivesystemsdev/examples/blob/a56cfe5bb2a358627ec6331cf3e48b22a8beb754/python/own_calculation/README.md#start-with-the-source-zip) without changing your connection. Otherwise try these synthetic facts. Keep paths, files and data out of chat.

```text
Call only choose_worker_placement once. Show path, example.existingJob, example.confirm and example.review. Stop before reading files, downloading or running anything.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":true,"calculation":"other","jobSize":"small","data":"non_sensitive","exampleFor":"python_function"}
```

Expect `local_worker`. In Worker Planner 1.11.1, 1.11.2, 1.12.0 or 1.13.0, look for `python-calculation-trial.zip` in `example.review`. Version 1.11.0 offers a wheel. For a new trial, ask before downloading, reading files, installing packages or running tests. [Verify and extract one ZIP](https://github.com/primitivesystemsdev/examples/blob/a56cfe5bb2a358627ec6331cf3e48b22a8beb754/python/own_calculation/README.md#start-with-the-source-zip) in a private folder. Review the source and stop unless all eight tests pass. Get separate approval to [try your function with a known answer](https://github.com/primitivesystemsdev/examples/blob/a56cfe5bb2a358627ec6331cf3e48b22a8beb754/python/own_calculation/ZIP.md#your-own-function) after reviewing its imports. Keep the trial folder private.

## Plan a first Python worker

Already tried saving? Don’t save again to check. For FastAPI, [look up the original export by ID](https://github.com/primitivesystemsdev/examples/blob/5271473f691507f1d05b9ce0a156b50e9afcb824/python/postgres_reports/readings/README.md#save-once-and-check-by-id) as its original owner. For NiceGUI, [open the original account](https://github.com/primitivesystemsdev/examples/tree/69663cf16634b474feedec5cbfff9f76c20ab1ac/python/nicegui_invoice) with the same SQLite file and choose **Check again**. Stop after the check, even if nothing appears. Keep IDs and data out of chat.

For a new job that must outlive the request and the tab, start with what the app and worker share. If an existing queue meets the deadline, keep it.

| App and worker share | Example | Path |
| --- | --- | --- |
| PostgreSQL, with separate disks | FastAPI CSV export | `database_queue` |
| One machine and a private directory on its persistent local disk | NiceGUI invoice match | `local_worker` |

Before installing, you can read both plans as `fastapiCsv` and `niceguiInvoice` in the [1.7.0 source](https://github.com/primitivesystemsdev/examples/blob/worker-planner-v1.7.0/examples/worker-planner/placement-example.mjs).

Once connected, check `choose_worker_placement` in the server’s MCP `tools/list` response. Only send a prompt below if `inputSchema.properties.exampleFor.enum` includes its `exampleFor` value. Version 1.6.0 accepts neither. If unsure, read the source instead. Leave out `includeExample` because the server rejects a call with both.

### FastAPI CSV export

A 2 MiB CSV built from private readings is `large` and `sensitive`. The prompt uses labels and leaves the readings in the app.

```text
Call only choose_worker_placement once. Show path, example.existingJob and then the rest of example. Stop there. Don't read files, download anything or run commands.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"other","jobSize":"large","data":"sensitive","exampleFor":"fastapi_csv"}
```

Expect `database_queue` and a plan for one synthetic service test. It needs Python 3.11+, uv and a disposable PostgreSQL database. The test creates and drops a schema, so never point it at your app’s database. [Review the test steps](https://github.com/primitivesystemsdev/examples/blob/5271473f691507f1d05b9ce0a156b50e9afcb824/python/postgres_reports/readings/RAILWAY.md#check-pickup-locally) before approving it. A skipped test verifies nothing.

### NiceGUI invoice match

A small synthetic match must survive a server restart.

```text
Call only choose_worker_placement once. Show path, example.existingJob and then the rest of example. Stop there. Don't read files, download anything or run commands.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":true,"calculation":"other","jobSize":"small","data":"non_sensitive","exampleFor":"nicegui_invoice"}
```

Expect `local_worker` and a plan for the [locked example](https://github.com/primitivesystemsdev/examples/releases/tag/nicegui-invoice-69663cf1). It needs Python 3.14 and uv. The finished trial shows a minimum of two invoices for North and three for South. These accounts aren’t real sign-ins, so keep the port on loopback.

Neither call saves a request or starts a job. If `example` is missing, follow `nextCheck` and stop. Approve downloads, setup, saves and worker runs separately.

## Plan a monthly report in Next.js

Already tried saving? Skip setup and [check the original report](https://github.com/primitivesystemsdev/examples/blob/59108107fe8eff59243ef6dc05358e12154e813e/examples/next-postgres/README.md#check-an-existing-report-in-your-app) in the same account with the original ID and month. Keep those details out of chat.

Your first monthly orders report reads live tables in a Next.js 16 TypeScript App Router app. It takes 90 seconds and must finish after the tab closes. There’s no queue or shared disk. Check that `choose_worker_placement` lists `nextjs_monthly` under `inputSchema.properties.exampleFor.enum`. If missing, skip this prompt.

```text
Call only choose_worker_placement once. Show path, nextReport.recovery and then nextReport.plan. Stop there. Don't read files or run commands.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"other","jobSize":"unknown","data":"sensitive","exampleFor":"nextjs_monthly"}
```

Expect `database_queue`. Worker Planner 1.11.2, 1.12.0 and 1.13.0 suggest First Worker 0.92.1 with `--plan-next-report --json`. If an older planner suggests 0.71.0 without JSON, review the current command below. The planner hasn’t opened your app. Keep any existing `postgres-worker/` and skip setup.

For a first worker, [review the command and runtime requirements](https://github.com/primitivesystemsdev/examples/blob/b7f7b1df06c3ec12596f4b0924c16eab24c32ac9/examples/worker-planner/README.md#plan-a-monthly-report-in-nextjs) before approving a download or run. The command checks file names only. Stop on errors or refusals. `REVIEW_EXISTING_WORKER` means keep the original worker, even with exit 0.

For `REVIEW_BEFORE_SETUP` with `workerStatus: "missing"`, check the route. If `app/(dashboard)/reports/page.tsx` serves `/reports` and `/api/reports` is free, expect `PLAN_API_REPORTS`. Keep the page and review `/api/reports`. Creating templates needs separate approval.

## Try a SvelteKit latency report

Already submitted or unsure? [Check the original request](https://github.com/primitivesystemsdev/examples/blob/70ac6178e03faa60281c02fd7af18e0cfcf28d26/examples/sveltekit-hosted-report/README.md#read-the-reply) in the same account. Don’t submit the job again.

A 45-second calculation needs to survive a ten-second request limit and a closed tab. It can use a small public snapshot. Check the connected server’s MCP `tools/list` response for `choose_worker_placement`. Only send this prompt if `inputSchema.properties.exampleFor.enum` includes `sveltekit_latency`. Version 1.4.0 already has `exampleFor` but accepts only `nextjs_monthly`. If unsure, skip the prompt and go straight to the rehearsal.

```text
Call only choose_worker_placement once. Show the path and how to rehearse a lost reply. Don't read files or run commands.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"standalone_typescript","jobSize":"small","data":"non_sensitive","exampleFor":"sveltekit_latency"}
```

Expect `compare_hosted`. In a fresh examples checkout, [review the demo](https://github.com/primitivesystemsdev/examples/blob/70ac6178e03faa60281c02fd7af18e0cfcf28d26/examples/sveltekit-hosted-report/README.md#try-a-lost-reply). With approval, run from the checkout root using npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Only the SDK install needs a connection.

```sh
npm install --ignore-scripts --no-save --no-package-lock --no-audit --no-fund --prefix examples/bring-a-job @primitivesystemsdev/sdk@0.2.4 &&
node --no-global-search-paths examples/sveltekit-hosted-report/rehearse.mjs
```

The demo uses synthetic replies and needs no API key. Expect `pending`, then 20 requests, p95 260 ms and two over budget. A paid run needs separate approval.

## Plan a Fastify build report

Did the save time out? Don’t save again. Check the original request in the same app as the same owner with the approved snapshot. If it’s there or you can’t tell, stop here. Keep IDs and payloads out of chat.

For a new report, say a build size comparison takes 45 seconds and the request times out after 10. It uses a small approved snapshot. The app and worker share a private directory on persistent local disk, and there’s no queue. Only send this prompt if `inputSchema.properties.exampleFor.enum` for `choose_worker_placement` includes `fastify_approved`.

```text
Call only choose_worker_placement once. Show path, fastifyReport.existingJob and then fastifyReport.before. Stop there. Don't read files, download anything or run commands.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":true,"calculation":"standalone_typescript","jobSize":"small","data":"non_sensitive","exampleFor":"fastify_approved"}
```

Expect `local_worker` and a `fastifyReport` plan. The call saves nothing and starts no job. If `fastifyReport` is missing, follow `nextCheck` and stop.

For a first trial only, review the [approved build release](https://github.com/primitivesystemsdev/examples/releases/tag/approved-build-ee2c25ce). Approve the download, setup, save and worker run separately. If the trial’s save is interrupted, run its check from the original app directory before anything else. The finished trial shows an 800-byte increase.

## Plan an overdue bills report

Already tried saving? Don’t save again. Check the original request in the same app and database as the same owner. If it’s there or you can’t tell, stop here. Keep IDs and payloads out of chat.

For a new report, say a PostgreSQL query for overdue bills takes 45 seconds and must finish after the tab closes. The synthetic result is small. The app and worker have separate disks, and there’s no queue. Only send this prompt if `inputSchema.properties.exampleFor.enum` for `choose_worker_placement` includes `postgres_bills`.

```text
Call only choose_worker_placement once. Show path, example.existingJob and then example.before. Stop there. Don't read files, download anything or run commands.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"other","jobSize":"small","data":"non_sensitive","exampleFor":"postgres_bills"}
```

Expect `database_queue` and the bills plan in `example`. The call opens no database and starts no job. If `example` is missing, follow `nextCheck` and stop. Real customer bills are sensitive, so don’t reuse these labels for them.

For a first trial only, review the [saved bills release](https://github.com/primitivesystemsdev/examples/releases/tag/saved-bills-8430bb14). Approve the download, install, save and worker pass separately. If the trial’s save is interrupted, confirm it from the original `saved-bills` folder before anything else. The finished trial shows two saved bills. A later payment lowers only the fresh count to one.

## Choose where a report runs

A report takes 90 seconds and the request times out after 10. It must finish after the tab closes. There’s no queue, but the app and worker can both write to the same private directory on persistent local disk. A self-contained TypeScript function turns a synthetic 2 KiB JSON request into a 1 KiB result without side effects.

```text
Call only choose_worker_placement with this input. What should I check next?
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":true,"calculation":"standalone_typescript","jobSize":"small","data":"non_sensitive"}
```

Expect a local worker. The app can save the request on that disk so it survives a restart. Change only `sharedPrivateDisk` to `false` and the planner suggests comparing a database worker with a hosted calculation. Neither answer approves a deployment. If an existing queue meets the deadline, keep it.

For your own report, check the tool’s field descriptions. Don’t guess or send code or job data.

### Try a report route

What if the calculation needs live orders? Ask for an example before provisioning a database.

```text
Call choose_worker_placement once. Show the example and stop. Don't run any commands.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"other","jobSize":"unknown","data":"sensitive","includeExample":true}
```

Look for `database_queue`. If a save is uncertain, check the original request first. For a new report that reads your own tables, follow [the TypeScript query guide](https://github.com/primitivesystemsdev/examples/blob/main/examples/postgres-report/README.md#use-your-own-tables). Skip the sample orders.

For sample orders, the reply includes two commands to [test the generated routes](https://github.com/primitivesystemsdev/examples/blob/main/examples/worker-planner/README.md#try-one-report-before-choosing-a-database) with synthetic requests. The first downloads code. Review the instructions before deciding whether to try them. Neither test connects to a database or authorizes a customer.

## Try six synthetic jobs

Check that `/mcp` lists `compare_worker_counts`, then try this.

```text
Call only compare_worker_counts with source "example", deadlineMs 60000 and maxWorkers 4. Omit jobs. What’s the smallest worker count that meets the deadline, and how long is the longest wait with two?
```

Expect three workers. With two, the longest wait is 47 seconds and one job is late.

Change `deadlineMs` to `44000` and no count works. One job takes 45 seconds by itself.

## Use your own timings

Replace these numbers with timings you can share with your model provider.

```text
Call only compare_worker_counts with this input.
{"source":"timings","deadlineMs":4000,"maxWorkers":3,"jobs":[{"arrivalMs":0,"runMs":4000},{"arrivalMs":0,"runMs":4000},{"arrivalMs":1000,"runMs":2000},{"arrivalMs":9000,"runMs":1000}]}
```

Expect three workers. With two, the third job finishes 5 seconds after it arrives.

Results are estimates that leave out startup, retries and resource contention.

## Privacy

The server makes no network requests and reads no job files. Claude Code can send prompts, placement facts, timings and results to your model provider and store them in chat history.

## Remove

For the local install above, run the following.

```sh
claude plugin uninstall --scope local worker-planner@primitive-tools
```

If you added the marketplace locally just for this plugin, run `claude plugin marketplace remove --scope local primitive-tools`.

## Try it without Claude Code

[Replay the same reports in your browser](https://primitivesystemsdev.github.io/examples/). The calculator works offline once loaded.
