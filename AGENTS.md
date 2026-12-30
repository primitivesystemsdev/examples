# Working with the Primitive Systems examples

**Submitted or unsure?** Before setup, retry or pickup, [check the save](#recover-a-request), [recover a preset CSV](docs/hosted-export.md#keep-the-csv-or-recover-a-lost-reply) or [read the TypeScript trial records](examples/bring-a-job/TERMINAL.md#read-the-original-records). Use read-only checks. Keep the original folder, queue, owner, ID and input. A lost reply can hide a write or paid launch. An empty new folder can't reveal a lost queue.

**Restored SQLite?** Stop the app and workers before opening a queue if `-journal`, `-wal` or `-shm` files lack their database. Keep them together and find a consistent backup.

**HTTP timeout, no existing queue?** [Choose one worker](#choose-a-first-worker). For more frameworks, see the [framework instructions](WORKER-EXAMPLES.md#frameworks-and-tools) or [pick a check](WORKER-EXAMPLES.md#choose-a-check). Read the [payment instructions](#public-tools-and-payment) before connecting a public tool or discussing funding.

## Choose a first worker

Reuse a queue that meets the deadline. Stay inline if cancellation is safe and the work fits. Ask [what must survive closing the tab](docs/first-worker.md#where-will-the-worker-run). Should a late order count? [Compare both totals](docs/nextjs.md#choose-where-to-start).

**Comparing options?** Use the [checklist](skills/primitive-background-jobs/SKILL.md) read-only. Flag unknowns and hosted costs. Stop with a recommendation and a proposed test. [Replay a crash](https://primitivesystemsdev.github.io/examples/retry/) in memory without a hosted job.

**Starting from a blank app?** For React and Vite on one machine, the [CSV starter](https://github.com/primitivesystemsdev/vite-react-csv-worker) has a local Node route and a worker. In that starter, `node check.mjs` tests a separate temporary queue. For a prior request, [check November in the original folder](https://github.com/primitivesystemsdev/vite-react-csv-worker#recover). For a Node app without a UI, [try the latency report](docs/first-worker.md#start-a-report-inside-your-app-without-cloning).

**Fastify 5 on one persistent disk?** [Mount a report route](examples/fastify-report/README.md#mount-the-plugin-in-an-existing-app) inside the app's authenticated scope. Put the approved input and request key on the server. After a lost reply, check the same build with GET. [Try the restart offline](examples/fastify-report/README.md#save-an-approved-build-report) before connecting a real session.

**Have a function and no queue?** For [Python](#python-and-fastapi), try one batch with SQLite. For Next.js, [check a route group or dynamic segment](#run-one-90-second-report). For other TypeScript, choose [GitHub CLI](WORKER-EXAMPLES.md#try-a-report-with-imports) if `try-app` supports `--timing`, or [Node and npm](#start-locally-with-nodejs). Ask before downloads and commands. In the app package, check synthetic input without loading the app.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --try-function './src/report.ts#buildReport' < sample.json
```

The digest covers the entry alone. Review the export and all imports. Get approval before [timing one call](examples/first-worker-package/README.md#try-your-function-before-choosing-a-queue) with local permissions. The trial prints its result and discards its queue. Never stage its ID.

If your [Node skill](skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue) pins 0.60.0, keep its trial unchanged. `--timing` needs 0.61.0 or later.

- **Live PostgreSQL rows.** Skip setup if `postgres-worker/` exists. Keep reports well under five minutes on a separate worker sharing the primary. Check route conflicts, session and trusted origin.
  - **Your own tables.** If a deployment stopped halfway, [compare the stopped files](examples/postgres-report/README.md#check-a-worker-after-an-interrupted-deploy) before restarting. For new work, [preview the decision](docs/first-worker.md#preview-a-live-query) or [review a self-contained query](examples/postgres-report/README.md#use-your-own-tables). Check access in the app and bind the owner in every query. For a new queue, in an empty private folder with [`bills.mts`](examples/postgres-report/README.md#try-a-query), run `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --init --postgres --report './bills.mts#buildReport'`. Setup copies the file without loading it.
  - **[Next.js 16](examples/next-postgres/README.md#add-one-app-router-route), new monthly sample.** In the app package with npm 11 and approval, run `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --plan-next-report`. Stop on refusal. With setup approval, replace the flag with [`--init --postgres --nextjs --fit-app`](examples/first-worker-package/README.md#add-a-background-worker-to-nextjs). Keep the fitted imports. Use `/api/reports` if the plan preserves `/reports`. [Test offline](https://github.com/primitivesystemsdev/examples/releases/tag/next-offline-c1dea2ef).
  - [TanStack Start](examples/tanstack-postgres/README.md#add-one-server-route) uses [Start templates](examples/first-worker-package/README.md#run-a-background-job-in-tanstack-start). For a new app with no worker, [try the Start add-on](examples/tanstack-postgres/add-on/README.md) with synthetic bills and approval for the downloads. [Plain Node](examples/first-worker-package/README.md#start-a-postgresql-worker) omits framework flags.
- **15-minute PostgreSQL report.** A live query this long needs a different setup. Confirm a closed month with orders, payments and refunds frozen for all accounts, including late arrivals. Use a separate queue and worker for [Next.js](examples/next-postgres/README.md#run-a-15-minute-report-from-nextjs), [Node.js](examples/postgres-worker/README.md#when-the-report-takes-more-than-five-minutes) or [Railway](examples/postgres-service/RAILWAY.md#run-a-longer-report-on-a-closed-month). The 30-minute limit includes the save.
- **Drizzle with postgres.js.** For an approved export of live orders well under five minutes, [save the approval and job together](examples/drizzle-report/README.md#connect-your-app). Inside a transaction, pass `tx` to `approveReport` and wait for the outer commit before returning 202. Lost reply? Recheck access and use only `confirmReport` on the primary with the original owner, ID and month.
- **First CPU job.** [Run your own 90-second report](#run-one-90-second-report). On one machine with private persistent disk, [queue your function](docs/first-worker.md#move-a-typescript-function-out-of-the-request) in SQLite. No function yet? [Try an invoice](README.md#run-your-first-background-job). For a [15-minute calculation](docs/first-worker.md#run-a-15-minute-calculation), allow 20 minutes at pickup on macOS or Linux. With `--separate-state`, [share one volume](examples/first-worker-package/README.md#keep-the-queue-on-a-docker-volume). Run `prepare-state` only for new queues.
- **No permanent worker?** Temporary disk can lose jobs. Hosting is optional. For offline TypeScript with small, fixed, non-sensitive JSON, [compare a self-contained job](#compare-before-hosting) before upload or [try a local forecast](#serverless-forecast). For a sample, offer [one hosted CSV trial](#try-one-hosted-export). For an existing Next.js report, [rehearse a lost Server Action reply](examples/next-hosted-report/README.md#rehearse-a-lost-reply). For a TanStack Start demo, [rehearse a lost reply offline](examples/tanstack-hosted-report/README.md#what-if-the-approval-reply-never-comes-back). For a real request, [check the original hosted report](examples/tanstack-hosted-report/README.md#check-after-a-lost-reply). After a refresh, check the same request first. Keep live queries and native binaries on your own worker.

Ask before downloads, writes or running commands. Review the function, imports and top-level code before `check-module`, `preview`, `work-checked`, `work-next` or `serve`. SQLite workers run locally. The first-worker CLI deploys nothing. Its only hosted submission is the preset CSV with `--run-free-sample`.

If the user wants an agent skill, [preview six worker guides without cloning](README.md#preview-six-worker-guides-without-cloning). `--list` downloads the guides without installing them. Ask before copying one into the project. The CLI can skip confirmation in an agent session.

### Check where the job belongs

Ask before using a tool. Share the seven answers only. Keep code and records out of the prompt.

- **OpenCode V2.** Use [`primitive_choose_worker`](docs/check-job-input.md#choose-a-worker-in-opencode). For a new Next.js monthly report, [ask for a route plan](docs/check-job-input.md#plan-a-nextjs-report) with plugin 0.74.0. Check the app package before using `example.planJson`. Report the result and stop before setup. With First Worker 0.71.0, [check a custom query](docs/check-job-input.md#check-your-own-query) or [test the sample route](docs/check-job-input.md#test-the-monthly-route) for a new `database_queue` report. The query option appears for `calculation: "other"` with a small or unknown job size.
- **Worker Planner.** Use [`choose_worker_placement`](examples/worker-planner/README.md#choose-where-a-job-runs) with 1.1.0 or later. In 1.3.0, [check whether the worker needs live rows](examples/worker-planner/README.md#does-the-worker-need-the-database).
- **Terminal.** Pipe [seven answers](docs/first-worker.md#where-should-a-90-second-report-run) to `node examples/first-worker.mjs --where` in a reviewed checkout. For the sample alone, use `--where --demo` or `gh first-worker where --demo` with gh-first-worker v1.9.0 or later.

Only set `includeExample` if the user asks for an example. It needs OpenCode’s First Worker plugin 0.43.0 or later, or Worker Planner 1.2.0 or later. Show the steps and stop before running them. For `compare_hosted`, compare a database worker with a hosted calculation.

## Run one 90-second report

**Could it already be saved?** [Recover the request](#recover-a-request) first. Keep a queue that meets the deadline. For live PostgreSQL reads, [use a database worker](#choose-a-first-worker). Keep [local imports](docs/first-worker.md#save-and-finish-one-request) at their reviewed versions. Only the entry is pinned.

Use a pure TypeScript export and a synthetic `sample.json` it accepts. Limit entry, input and result to 256 KiB each. Use [Node and npm](#start-locally-with-nodejs) on macOS or Linux with private, persistent local disk. Save the job here. Trial queues, including `gh first-worker try`, are temporary.

Ask before downloads, writes or running commands. From the package that owns the function, record `pwd -P`. If `first-job/` exists, stop and [check the original queue](#missing-node-cli-reply). Run each command separately and stop on errors. Substitute your export in both commands. In a CommonJS package use `.mts` for the ESM entry and helpers.

**Next.js App Router.** In Bash or Zsh quote the path with literal `(dashboard)` and `[id]`. Put synthetic IDs in `sample.json`. Use a separate file without Next.js APIs or aliases.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --try-function './app/(dashboard)/reports/[id]/report.mts#buildReport' < sample.json
```

Require `"mode":"review"`. Keep `entrySha256`. This checks the path and JSON without loading app code or creating a queue. Stop for setup approval. Reuse the exact export.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --init --from './app/(dashboard)/reports/[id]/report.mts#buildReport'
```

Check `first-job/job.json`. Stop unless `spec` and `sha256` match the reviewed export and digest. Review the module and imports. Run `node first-job/worker.mjs check-module` to import it with your permissions. Require exit 0 and `{"status":"loaded"}`. Skip the printed `demo-1`. Save once as `report-1`.

```sh
node first-job/worker.mjs request report-1 < sample.json
```

Close the terminal. In a new one, verify the original directory and disk. Even if the reply was lost, check the same ID with unchanged input bytes.

```sh
node first-job/worker.mjs confirm report-1 < sample.json
```

Read the JSON. Stop on a wrong ID, missing request or `conflict` even with exit 0. For `succeeded`, skip to the result. A `pending` job may still be running. Use this command only for `pending` with no active worker and approval to run the calculation. Allow two minutes including startup.

```sh
node first-job/worker.mjs work-checked report-1 --timeout-ms 120000 < sample.json
```

After a timeout or lost reply, confirm again before any retry. For `succeeded`, run `node first-job/worker.mjs result-checked report-1 < sample.json`. Compare the answer with the expected result. For a CSV string, [save the text](examples/first-worker-package/README.md#save-a-text-result-as-a-file) to avoid JSON quotes.

- For a running Node app, keep one foreground `node first-job/worker.mjs serve` process per private queue, separate from HTTP. Skip manual pickup while it runs. [Read the saved result in the app](examples/own-function/CONTINUOUS.md#read-the-result-in-the-app) with `readJobStatusChecked` on the original ID and bytes. Pass only a succeeded receipt to `readJobResult`. Validate the answer and recheck access before showing it.
- On one machine with shared private, persistent disk, [return 202 from the app](docs/first-worker.md#return-202-from-a-node-route).
- If asked about hosting, [check the saved entry](examples/first-worker-package/README.md#can-this-function-run-on-its-own) first. For `first-job/`, use `--check-entry` without a path. If it needs runtime imports, stop before staging. `--check-stage` can match even when the copy lacks a helper.
  - Only for a small, self-contained calculation with non-sensitive input, [stage and compare locally](examples/first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds) with `--timeout-seconds 120` on both commands. Review all three files before comparison. Stop there. A local match cannot predict hosted runtime. Upload and spending need separate approvals.

## Recover a request

**Python batch.** If the revision is missing, wait for `prepare` to stop and [read the original receipt](#python-and-fastapi). It returns the revision and state without writing. Never repeat `prepare` to find the revision.

Verify the authenticated owner and original revision. Status checks must never save or run work. HTTP 202 means accepted. Wait for success. Verify ownership on each download, then length and SHA-256 before serving. Check [write evidence](docs/retry-report.md) for duplicates.

### Missing HTTP or tool reply

- **Node.** [Mount the generated function route](docs/first-worker.md#return-202-from-a-node-route) on the same machine. Verify the user and approved revision on the server. Lost POST reply? GET only that revision. Preserve folder and input. For `route-demo-1` in the [workspace forecast](examples/workspace-forecast/README.md#read-the-original-request), `node demo.mjs read` in the original `apps/web` only sends a GET.
- **Your own PostgreSQL query.** Keep the original worker and primary. Recheck access. [Confirm the request](examples/postgres-report/README.md#check-the-request) with the original owner, ID and input. Changing the module or export can select a different queue.
- **[PostgreSQL orders](skills/first-postgres-worker/SKILL.md).** Lost the 202? Keep the account, database, ID and month. With permission, POST the saved body to the original endpoint (`/reports/requests/confirm` or `/api/reports/requests/confirm`) as the same signed-in user. This only reads. Writes may be in flight. Never resubmit to check.
  - In the Next.js sample leave the box unchecked and choose **Check report** for `next-november`. The standalone `confirm` and `status` commands read a different job, `november`.
  - In the TanStack Start sample leave the box unchecked and choose **Check** for `november`. The terminal demo bypasses app authentication.
- **Django CSV import.** For one atomic upload, [stop after inserting five lines](python/django_csv_import/README.md#try-a-restart). Check the original request ID and file digest before a retry.
- **CSV import.** [Try 501 invoices](docs/csv-batch-worker.md#try-501-invoices) if batches can commit separately. Already uploaded? [Check the original request](examples/csv-import-worker/stream/README.md#retry-one-approved-batch) before setup. Each new range needs approval.
- **Invoice.** Lost `POST /invoices` reply? Check the original mount. On handlers generated by 0.12.0+ read via `POST /invoices/requests/confirm` with the original owner, ID and ordered amounts. Before fetching require HTTP 200, `pending` or `succeeded` and the expected path in both `Location` and `statusUrl`. Stop on 409, 503 or missing route. GET by ID cannot confirm amounts. On 504 [confirm first](examples/invoice-http/gateway-timeout.md). After a confirmed 202, [watch the invoice in an open tab](examples/watch-invoice/SKILL.md).
- **[Express CSV export](examples/express-export/README.md#lose-the-202-response).** Lost 202? Check the original key with GET first. Lost the key too? [Check the signed-in user's export history](examples/express-export/README.md#find-an-export-from-another-device). It only covers requests saved with history on. An empty list can't rule out a pending save. The [Bruno check](examples/express-export/bruno/README.md) reads November via GET only on the current port. A 200 can mean pending. If unclear, preserve files and stop.
- **Chat.** First check the app's authenticated status tool for the original revision. See [TanStack AI](examples/tanstack-ai-forecast/README.md#check-a-save), [the OpenAI Agents SDK](examples/openai-agents-forecast/README.md#check-the-original-job) or [Genkit](examples/genkit-approved-forecast/README.md#check-the-original-job). For Genkit use `(cd forecast-worker && node ../forecast.mts check)` in the original project. For the ZIP with `check-status.ts`, [read in the original folder](examples/agent-job/editor/README.md). Skip download and save.
- **AI SDK.** [Save decision and receipt separately](ai-sdk-worker/README.md#what-if-the-app-stops-after-approval). With permission try `ai-sdk-worker/` offline. Never resubmit to check a paid launch.

### Missing Node CLI reply

Stop on setup or submission failure. IDs can match old inputs. Choose a fresh ID for different input. Never resubmit to check. Never submit to an empty or replacement queue for recovery.

For a CSV in `first-export/`, [check the original ID and month](README.md#reopen-the-november-export). Once it succeeds, compare the existing file with `node save-csv.mjs --check ID YYYY-MM FILE.csv` on 0.39.0+. For [older starters](docs/first-worker.md#save-a-csv-from-an-older-starter), keep the worker and database.

For function or invoice workers generated by 0.11.0+, use the original directory, queue, ID and exact JSON bytes including whitespace. For invoices use [full paths](README.md#run-your-first-background-job).

```sh
node first-job/worker.mjs confirm ID < sample.json
```

This command only reads. [Handle each reply](docs/first-worker.md#did-my-request-save). Require JSON `status` of `pending` or `succeeded`. Stop on a missing or wrong ID, error or `conflict` (exit 0). From Node require `ok: true` from `readJobStatusChecked`. Older workers lack `confirm`. Ask before repeating since it can save new work.

- In an editor or subprocess without a shell on 0.26.0, use [a Node argument list](examples/own-function/editor/file-tasks.json) and `node first-job/worker.mjs confirm ID --input-file sample.json` in the original folder. Apply the same checks.
- On 0.9.0+ `node first-job/worker.mjs summary` counts pending and completed jobs without IDs. Running or interrupted jobs can be pending. Verify each receipt before claiming success. Earlier workers use `status ID`.

### Finish a confirmed job

For manual pickup on 0.20.0+, verify the original `pwd -P` and mount. Queues can share ID and bytes. For `succeeded` run only the last line. For `pending` get approval and ensure no active worker before `work-checked`.

```sh
node first-job/worker.mjs work-checked ID < sample.json &&
node first-job/worker.mjs result-checked ID < sample.json
```

On 0.20.0+ completed jobs return the saved result. Stop on any error, missing request, changed input or definition, or unsupported command. On 0.3.0–0.19.x use `work-next --id ID` only after confirmed save.

For [one long calculation](docs/first-worker.md#run-a-15-minute-calculation) on macOS/Linux stop the loop. Check the original ID and [deadline options](docs/first-worker.md#run-a-15-minute-calculation) in the generated guide. On 0.21.0+ `node first-job/worker.mjs work-checked ID --timeout-ms 1200000 < sample.json` allows 20 minutes including startup. Use the original ID and file. Keep older queues and follow their guides. After timeout confirm before retrying.

## Start locally with Node.js

For new workers, use [first-worker 0.71.0](examples/first-worker-package/README.md) with Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. Finish 0.6.x work on Node 24 before opening a separate queue on Node 26. See the [Node skill](skills/first-node-csv-worker/SKILL.md) for a new folder.

- **No app?** [Finish a forecast in another terminal](docs/worker-after-restart.md). Without npm or a clone, [check the report ZIP](examples/own-function/quick-report.md). Ask before download and extraction. Saved work? Skip setup and use `confirm` in the original folder.
- **[Invoice](docs/first-worker.md#save-an-invoice-request).** Save the parent path from `pwd -P`. Show `./invoice-worker/sample.json` unchanged, a JSON array of cents. Never wrap or reformat. Always use that parent and full `./invoice-worker/...` paths. Match the saved result to the preview. For APIs [test a lost reply](docs/first-worker.md#recover-a-lost-http-reply) before edits.
- **TypeScript or JavaScript.** [Compare direct and queued calls](examples/own-function/README.md) via `node --test examples/own-function/worker.test.mjs`. For pure JSON functions [set up in the app package](docs/first-worker.md#move-a-typescript-function-out-of-the-request) using the [Node skill](skills/first-node-csv-worker/SKILL.md#use-an-existing-typescript-or-javascript-function). On 0.15.0+ review entry and imports, get approval and run `node first-job/worker.mjs check-module` before saving. It executes top-level code. Require exit 0 and `{"status":"loaded"}`. [Fix aliases first](docs/first-worker.md#what-if-the-app-loads-the-module-but-node-cant).
- On 0.3.0+ [call `requestJob` from the server](docs/first-worker.md#queue-it-from-your-server). Authorize owner, keep SQLite private and retain queue, ID and original bytes for retries. Different function? [Use another queue](docs/first-worker.md#run-an-edited-or-second-function).
- **App restarts.** On macOS/Linux 0.5.0+ function workers can [run in the foreground](examples/first-job.md#keep-a-worker-running). Review code and pending IDs. With permission for all current and incoming work, run one loop per queue in another terminal at the app root. For a 90-second report use `node first-job/worker.mjs serve --timeout-ms 120000`. The loop keeps polling until stopped. The limit applies per call and defaults to 30 seconds. Allow for startup and the longest expected call, up to one hour. An error or timeout stops the loop. Check saved status before restarting. Avoid external effects as work can repeat. Ctrl-C or SIGTERM stops new pickups. Wait for active work. Check status by ID and use `readJobResult` with a succeeded receipt. Older queues and CSV retain original commands.

### GitHub CLI and editor setup

[Check your extension version and pick one setup command](WORKER-EXAMPLES.md#github-cli-and-editor-setup). Skip existing directories.

### Frameworks and tools

[Find the setup and recovery steps](WORKER-EXAMPLES.md#frameworks-and-tools) for SvelteKit, Expo Router, Nuxt, Astro, Next.js, Netlify, Mastra and shadcn MCP.

SvelteKit without a shared disk? [Query live orders in PostgreSQL](examples/sveltekit-postgres/README.md) from your own worker. For a small JSON snapshot, [simulate a lost hosted reply](examples/sveltekit-hosted-report/README.md#try-a-lost-reply). Separate approval from [checking the original ID](examples/sveltekit-hosted-report/README.md#read-the-reply).

## Compare before hosting

A [hosted TypeScript bundle](docs/first-worker.md#choose-where-the-job-runs) deploys separately. Python stays in the app. Next.js authenticates the user, reads data and stores the run ID with its owner. Limit input to 256 KiB of non-sensitive JSON and keep output private. Each attempt has up to an hour, pure JavaScript dependencies and no internet.

- TypeScript server? [Validate one job locally](docs/validate-typescript.md) with a separately verified CLI and public npm SDK. Check parser, result and retries before sign-in.
- For an existing export offer the [optional entry check](docs/first-worker.md#can-the-function-run-on-its-own) before setup. Review source and ask before execution. With permission [compare completed synthetic work locally](docs/first-worker.md#take-the-finished-calculation-to-a-serverless-app). Use original bytes even for supported top-level arrays. Never add `items`. Staging invokes the trusted worker. Review staged code before `--compare-job` runs it with developer privileges. No upload.
- For a calculation taking 30 seconds or more, [choose a longer timeout](examples/first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds) before staging. Use identical `--timeout-seconds` for stage, comparison and preview. Ask for a credit limit before the longer preview. Never edit staged files to set timeout.
- [Check one run against budget](docs/first-worker.md#check-the-cost-before-uploading-a-job) with the original stage, saved validation and dry run. The cost check can pass without a destination. Even on success, [get separate approvals](docs/first-worker.md#decide-whether-to-move-this-calculation) to deploy and to send input or spend credit.
- Before the first submission, [rehearse a lost reply](examples/bring-a-job/README.md#rehearse-a-lost-reply-offline) offline with the matched stage and original synthetic sample. If submission may have started, skip the rehearsal and check the original records.
- After a 120-second match, [review one development run](examples/bring-a-job/TERMINAL.md). Before upload, [check the fresh deploy preview](examples/first-worker-package/README.md#check-which-project-would-receive-the-job) with first-worker 0.71.0 or gh-first-worker v1.12.2. Keep `--development-project` last, after the credit limit.
- After a possible submission, wait for the writer to stop. [Check the original ledger against the approved digest](examples/first-worker-package/README.md#recover-a-saved-run-id-after-a-lost-reply) with `--expect-review`. Stop on mismatch. A private run ID confirms only a receipt. [Verify the answer](examples/bring-a-job/TERMINAL.md#read-the-original-records) without resubmitting.

### Serverless forecast

For approval POST and status GET [test offline](docs/plugins.md#can-a-forecast-finish-after-the-tab-closes) with a durable app database and a calculation that needs no network.

Keep the original folder and ID together. If either is unknown, stop before running a command.

- For `forecast-worker/`, [check the approved workspace request](examples/workspace-forecast/README.md#read-the-original-request). Use `node demo.mjs read` for `route-demo-1` and `node demo.mjs read compare` for `demo-1` in the new workspace demo.
- Outside the workspace, [read the original Fetch route](examples/first-worker-package/forecast-skill.md#check-with-get) for `route-demo-1` or [confirm the original forecast](examples/first-worker-package/compare-forecast-skill.md#check-for-earlier-work-first) for `demo-1`.
- Only suggest the [invoice comparison](examples/first-worker-package/README.md#compare-the-invoice-before-choosing-a-host) after `demo-1` succeeded in `invoice-worker/`. Keep the queue on persistent disk.

In a workspace, a hoisted CLI can run while Intent misses its guide. Compare the app's dependencies and `intent.skills` with [this manifest](examples/workspace-forecast/apps/web/package.json).

Ask to download and write in an empty private folder outside the app.

  ```sh
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --init --forecast &&
  cat forecast-worker/forecast.ts forecast-worker/sample.json forecast-worker/package.json forecast-worker/first-job/job.json
  ```

Setup only writes files. Stop on failure. Show them and skip setup in [the local steps](examples/first-worker-package/README.md#forecast-stock-for-a-serverless-app). Expect 623 stockouts in 10,000 months and `matchesSavedResult: true` after comparison. Preserve app and queues. Check function, input and ownership before adapting.

For Epic Stack or inventory simulation [try the 19 KB download](worker-pilot/stock/README.md) with permission. If `monday` may exist, check the original folder before setup. Compare the 100,000-month local job to the chart. The CLI sample differs.

### Try one hosted export

**Already launched or unsure?** [Recover the original trial](docs/hosted-export.md#keep-the-csv-or-recover-a-lost-reply). For a browser download, [check the CSV and browser evidence](docs/hosted-export.md#check-a-browser-download-after-expiry) locally. Keep the files private. Never send the JSON or CSV to chat.

**No local setup?** With approval for one job on shared capacity, the user can [try the free 200-row export in a browser](docs/hosted-export.md#run-one-hosted-export-in-your-browser). Check their run ID, both attempts and the confirmed write. The inspector opens with sample data. Skip the CLI if they used the browser.

**Using the CLI?** From a reviewed checkout run `node examples/first-worker.mjs --json` locally. Require exit 0, one record for `same` and two for `changed`. No checkout? Use [one pinned npm client](docs/hosted-export.md#try-the-export-without-cloning-the-repo) for both steps instead.

**Get approval for one real job on shared trial capacity.** Review [the client](examples/hosted-export.mjs). It requests a synthetic 200-row CSV twice with one key to check replay. It sends the row count and the preset choice. Never retry the command automatically.

This command starts the job immediately and saves no local file. Agree on whether to [keep the CSV](docs/hosted-export.md#keep-the-csv-or-recover-a-lost-reply) before launch.

```sh
node examples/first-worker.mjs --run-free-sample
```

Let cleanup finish. Require exit 0 and [all receipt checks](docs/hosted-export.md#try-the-export-without-cloning-the-repo), including replay, one reported write, deletion requested and token revoked. On [429](docs/hosted-export.md#what-if-the-free-trial-returns-http-429) or lost reply, stop submissions. Keep any receipt. Report unconfirmed results or cleanup. Never relaunch to check.

## Python and FastAPI

**Already saved a Python batch?** Run `python3 -EBS -m first_worker receipt` in its original folder. This only reads. Match the saved revision and [check the same batch](python/first_worker/BATCH.md#if-a-reply-is-lost-or-a-command-fails). Never prepare a replacement to check. Ask before `status`, which can save a finished answer.

**First batch?** Total a timesheet with Python 3.11+ and SQLite on one private, persistent disk. Without a checkout, [download and verify the ZIP](python/first_worker/README.md#run-a-batch-without-http). With permission, build a fresh copy offline from the root of a reviewed checkout. Use Bash or Zsh and a home folder outside synced directories.

```sh
batch=$(mktemp -d "$HOME/python-batch.XXXXXX") &&
  python3 -ISB python/first_worker/bundle_batch.py "$batch/batch.zip" &&
  cd "$batch" &&
  python3 -ISB -m zipfile -e batch.zip . &&
  cd ./first-python-batch && pwd -P
```

Stop on error. Keep the printed path. Review `first_worker/model.py` with the developer or [use your own calculation](python/first_worker/BATCH.md#use-your-own-calculation). [Prepare one batch](python/first_worker/BATCH.md#prepare) and save the revision. Get approval for the exact code and input. Close the terminal after approval and finish in the same folder. Expect one duplicate, 75 minutes and 13,500 cents for the sample.

You can also [run a forecast offline](docs/first-worker.md#try-a-python-worker) or [create an editable project](python/first_worker/README.md#start-from-one-verified-wheel).

[Try the Python examples](WORKER-EXAMPLES.md#python-and-fastapi) for Django, SQLAdmin, Pydantic AI or a hosted forecast.

### FastAPI

Ask whether BackgroundTasks must survive process exit. With permission [run the comparison](worker-pilot/fastapi/README.md#compare-backgroundtasks-with-a-saved-request) in temporary processes. Leave live servers alone. Check existing status first. For new work [use the Python guide](skills/first-fastapi-worker/SKILL.md).

[Check a FastAPI request](WORKER-EXAMPLES.md#fastapi) after a lost response, or choose a starter for SQLite or PostgreSQL.

No database yet? With approval, [restart FastAPI before the worker exists](python/postgres_reports/readings/compose/README.md) in a fresh Docker Compose project. A stopped database loses this demo’s receipts. If a save is uncertain, check the original project first.

## Choose a check

[Match the behavior to a command](WORKER-EXAMPLES.md#choose-a-check). The table flags the two checks that call public endpoints and explains what each result proves.

## Implement and verify an export

[Check the integration](WORKER-EXAMPLES.md#implement-and-verify-an-export) for a statement PDF, a completion webhook, PostgreSQL, BullMQ, Graphile Worker, pg-boss, Next.js or Express.

## Public tools and payment

Read the [AI Catalog](https://primitivesystems.dev/.well-known/ai-catalog.json). Before connecting MCP [verify the server card](docs/mcp.md#discover-the-docs-endpoint) with three public requests. The [five MCP tools](docs/mcp.md) accept public examples and estimates. Never send project keys, customer data or payment credentials. They cannot access private runs, deploy or buy credit.

For billing recheck [current pricing](https://primitivesystems.dev/pricing) and [approval steps](docs/machine-payments.md). Project keys cannot authorize refills. A 402 requests payment. Confirm both receipt and credited balance before reporting success.

[Public guide index](https://primitivesystems.dev/llms.txt) · [VS Code, Copilot CLI and Gemini CLI](docs/mcp-clients.md) · [Claude, MCP and Context7](docs/plugins.md#documentation-in-your-agent) · [Agent skills and plugins](docs/plugins.md) · [Example revisions](feed.json)
