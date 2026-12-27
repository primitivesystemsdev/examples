# Working with the Primitive Systems examples

**Submitted or unsure?** Before setup, retry or pickup, [check the save](#recover-a-request), [recover a preset CSV](docs/hosted-export.md#keep-the-csv-or-recover-a-lost-reply) or [read the TypeScript trial records](examples/bring-a-job/TERMINAL.md#read-the-original-records). Use read-only checks. Keep the original folder, queue, owner, ID and input. A lost reply can hide a write or paid launch. An empty new folder can't reveal a lost queue.

**Restored SQLite?** Stop the app and workers before opening a queue if `-journal`, `-wal` or `-shm` files lack their database. Keep them together and find a consistent backup.

**HTTP timeout, no existing queue?** [Choose one worker](#choose-a-first-worker). For more frameworks, see the [framework instructions](WORKER-EXAMPLES.md#frameworks-and-tools) or [pick a check](WORKER-EXAMPLES.md#choose-a-check). Read the [payment instructions](#public-tools-and-payment) before connecting a public tool or discussing funding.

## Choose a first worker

Keep a worker that meets the deadline. Stay inline if the job fits and cancellation is safe. Ask [what must survive closing the tab](docs/first-worker.md#where-will-the-worker-run) and whether the job needs live data. Resolve unknowns before suggesting a host.

- **Live PostgreSQL rows.** Run a separate local or self-hosted worker on the same primary. Keep each query well under five minutes. Check for `postgres-worker/` and `/reports` conflicts, then set up [Next.js](examples/next-postgres/README.md#add-one-app-router-route), [TanStack Start](examples/tanstack-postgres/README.md#add-one-server-route) or [plain Node.js](examples/first-worker-package/README.md#start-a-postgresql-worker) (omit both framework flags).
  - Use the [Next.js templates](examples/first-worker-package/README.md#add-a-background-worker-to-nextjs) or [Start templates](examples/first-worker-package/README.md#run-a-background-job-in-tanstack-start) once. Review the session checks and trusted origin before adding routes. [Try both Next.js report paths offline](https://github.com/primitivesystemsdev/examples/releases/tag/next-offline-c1dea2ef) outside the app. In a workspace, run setup in the Next.js package. If pages use `src/app/`, put routes there. A second `app/` beside `src/` can hide them.
- **15-minute PostgreSQL report.** A live query this long needs a different setup. Confirm a closed month with orders, payments and refunds frozen for all accounts, including late arrivals. Use a separate queue and worker for [Next.js](examples/next-postgres/README.md#run-a-15-minute-report-from-nextjs), [Node.js](examples/postgres-worker/README.md#when-the-report-takes-more-than-five-minutes) or [Railway](examples/postgres-service/RAILWAY.md#run-a-longer-report-on-a-closed-month). The 30-minute limit includes the save.
- **Drizzle with postgres.js.** For an approved export of live orders well under five minutes, [save the approval and job together](examples/drizzle-report/README.md#connect-your-app). Inside a transaction, pass `tx` to `approveReport` and wait for the outer commit before returning 202. Lost reply? Recheck access and use only `confirmReport` on the primary with the original owner, ID and month.
- **First CPU job.** On one machine with private persistent disk, [queue your function](docs/first-worker.md#move-a-typescript-function-out-of-the-request) in SQLite. No function yet? [Try an invoice](README.md#run-your-first-background-job). For a [15-minute calculation](docs/first-worker.md#run-a-15-minute-calculation), allow 20 minutes at pickup on macOS or Linux. With `--separate-state`, [share one volume](examples/first-worker-package/README.md#keep-the-queue-on-a-docker-volume). Run `prepare-state` only for new queues.
- **No permanent worker?** Temporary disk can lose jobs. Hosting is optional. For offline TypeScript with small, fixed, non-sensitive JSON, [compare your code](#compare-before-hosting) or [try a local forecast](#serverless-forecast). For a sample, offer [one hosted CSV trial](#try-one-hosted-export). For an existing Next.js report, [rehearse a lost Server Action reply](examples/next-hosted-report/README.md#rehearse-a-lost-reply). For a TanStack Start demo, [rehearse a lost reply offline](examples/tanstack-hosted-report/README.md#what-if-the-approval-reply-never-comes-back). For a real request, [check the original hosted report](examples/tanstack-hosted-report/README.md#check-after-a-lost-reply). After a refresh, check the same request first. Keep live queries and native binaries on your own worker.

Ask before downloads, writes or running commands. Review the function, imports and top-level code before `check-module`, `preview`, `work-checked`, `work-next` or `serve`. SQLite workers run locally. The first-worker CLI deploys nothing. Its only hosted submission is the preset CSV with `--run-free-sample`.

If unsure, ask to use [`primitive_choose_worker`](docs/check-job-input.md#choose-a-worker-in-opencode) in OpenCode V2 or [`choose_worker_placement`](examples/worker-planner/README.md#choose-where-a-job-runs) in Worker Planner 1.1.0 or later. With 1.2.0, set [`includeExample`](examples/worker-planner/README.md#try-one-report-before-choosing-a-database) only when the user asks for an example. Show the steps and stop before running them. Or pipe [seven answers](docs/first-worker.md#where-should-a-90-second-report-run) to `node examples/first-worker.mjs --where` in a reviewed checkout. Never send code or records. For a new `database_queue` report, [preview the route checks](docs/check-job-input.md#preview-a-postgresql-worker) with the First Worker plugin 0.53.0 in OpenCode only if asked for an example. For `compare_hosted`, compare a database worker with a hosted calculation. For the sample use `--where --demo` alone. With gh-first-worker v1.9.0 or later, use `gh first-worker where --demo`.

## Recover a request

Verify the authenticated owner and original revision. Status checks must never save or run work. HTTP 202 means accepted. Wait for success. Verify ownership on each download, then length and SHA-256 before serving. Check [write evidence](docs/retry-report.md) for duplicates.

### Missing HTTP or tool reply

- **Node.** [Mount the generated function route](docs/first-worker.md#return-202-from-a-node-route) on the same machine. Verify the user and approved revision on the server. Lost POST reply? GET only that revision. Preserve folder and input. For the [workspace forecast](examples/workspace-forecast/README.md#read-the-original-request), `node demo.mjs read` in the original `apps/web` only sends a GET.
- **[PostgreSQL report](skills/first-postgres-worker/SKILL.md).** Lost the 202 from `POST /reports`? Skip setup. Confirm the original account, database, ID and month. With permission, send the original body to `POST /reports/requests/confirm` as the same signed-in owner. This only reads. A missing request may still be in flight. Never resubmit to check.
  - In the Next.js sample leave the box unchecked and choose **Check report** for `next-november`. The standalone `confirm` and `status` commands read a different job, `november`.
  - In the TanStack Start sample leave the box unchecked and choose **Check** for `november`. The terminal demo bypasses app authentication.
- **Invoice.** Lost `POST /invoices` reply? Check the original mount. On handlers generated by 0.12.0+ read via `POST /invoices/requests/confirm` with the original owner, ID and ordered amounts. Before fetching require HTTP 200, `pending` or `succeeded` and the expected path in both `Location` and `statusUrl`. Stop on 409, 503 or missing route. GET by ID cannot confirm amounts. On 504 [confirm first](examples/invoice-http/gateway-timeout.md).
- **[Express CSV export](examples/express-export/README.md#lose-the-202-response).** Lost 202? GET the original key before repeating PUT. The [Bruno check](examples/express-export/bruno/README.md) reads November via GET only on the current port. A 200 can mean pending. If unclear, preserve files and stop.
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

Use [first-worker 0.39.0](examples/first-worker-package/README.md) with Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. Finish 0.6.x work on Node 24 before opening a separate queue on Node 26. See the [Node skill](skills/first-node-csv-worker/SKILL.md) for a new folder.

- **No app?** [Finish a forecast in another terminal](docs/worker-after-restart.md). Without npm or a clone, [check the report ZIP](examples/own-function/quick-report.md). Ask before download and extraction. Saved work? Skip setup and use `confirm` in the original folder.
- **[Invoice](docs/first-worker.md#save-an-invoice-request).** Save the parent path from `pwd -P`. Show `./invoice-worker/sample.json` unchanged, a JSON array of cents. Never wrap or reformat. Always use that parent and full `./invoice-worker/...` paths. Match the saved result to the preview. For APIs [test a lost reply](docs/first-worker.md#recover-a-lost-http-reply) before edits.
- **TypeScript or JavaScript.** [Compare direct and queued calls](examples/own-function/README.md) via `node --test examples/own-function/worker.test.mjs`. For pure JSON functions [set up in the app package](docs/first-worker.md#move-a-typescript-function-out-of-the-request) using the [Node skill](skills/first-node-csv-worker/SKILL.md#use-an-existing-typescript-or-javascript-function). On 0.15.0+ review entry and imports, get approval and run `node first-job/worker.mjs check-module` before saving. It executes top-level code. Require exit 0 and `{"status":"loaded"}`. [Fix aliases first](docs/first-worker.md#what-if-the-app-loads-the-module-but-node-cant).
- On 0.3.0+ [call `requestJob` from the server](docs/first-worker.md#queue-it-from-your-server). Authorize owner, keep SQLite private and retain queue, ID and original bytes for retries. Different function? [Use another queue](docs/first-worker.md#run-an-edited-or-second-function).
- **App restarts.** On macOS/Linux 0.5.0+ function workers can [run in the foreground](examples/first-job.md#keep-a-worker-running). Review code and pending IDs. With permission for all pending work run `node first-job/worker.mjs serve` in another terminal at app root. One per queue. Avoid external effects as work can repeat. Ctrl-C or SIGTERM stops new pickups. Wait for active work. Check status by ID and use `readJobResult` with a succeeded receipt. Older queues and CSV retain original commands.

### GitHub CLI and editor setup

[Check your extension version and pick one setup command](WORKER-EXAMPLES.md#github-cli-and-editor-setup). Skip existing directories.

### Frameworks and tools

[Find the setup and recovery steps](WORKER-EXAMPLES.md#frameworks-and-tools) for SvelteKit, Expo Router, Nuxt, Astro, Next.js, Netlify, Mastra and shadcn MCP.

## Compare before hosting

A [hosted TypeScript bundle](docs/first-worker.md#choose-where-the-job-runs) deploys separately. Python stays in the app. Next.js authenticates the user, reads data and stores the run ID with its owner. Limit input to 256 KiB of non-sensitive JSON and keep output private. Each attempt has up to an hour, pure JavaScript dependencies and no internet.

- TypeScript server? [Validate one job locally](docs/validate-typescript.md) with a separately verified CLI and public npm SDK. Check parser, result and retries before sign-in.
- For an existing export offer the [optional entry check](docs/first-worker.md#can-the-function-run-on-its-own) before setup. Review source and ask before execution. With permission [compare completed synthetic work locally](docs/first-worker.md#take-the-finished-calculation-to-a-serverless-app). Use original bytes even for supported top-level arrays. Never add `items`. Staging invokes the trusted worker. Review staged code before `--compare-job` runs it with developer privileges. No upload.
- For a calculation taking 30 seconds or more, [choose a longer timeout](examples/first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds) before staging. Use identical `--timeout-seconds` for stage, comparison and preview. Ask for a credit limit before the longer preview. Never edit staged files to set timeout.
- [Check one run against budget](docs/first-worker.md#check-the-cost-before-uploading-a-job) with the original stage, saved validation and dry run. The cost check can pass without a destination. Even on success, [get separate approvals](docs/first-worker.md#decide-whether-to-move-this-calculation) to deploy and to send input or spend credit.
- After a 120-second match, [review one development run](examples/bring-a-job/TERMINAL.md). Before upload, [check the fresh deploy preview](examples/first-worker-package/README.md#check-which-project-would-receive-the-job) with first-worker 0.39.0 or gh-first-worker v1.12.2. Keep `--development-project` last, after the credit limit.
- If submission may have started, [read the original records](examples/bring-a-job/TERMINAL.md#read-the-original-records) only. After the writer stops, run `gh first-worker inspect-trial "$records"` (v1.12.0 through v1.12.2) or `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.39.0 --inspect-trial "$records"`. npm may download the package. A saved run ID confirms a receipt only. Keep it private and check the result separately.

### Serverless forecast

For approval POST and status GET [test offline](docs/plugins.md#can-a-forecast-finish-after-the-tab-closes) with a durable app database and a calculation that needs no network. If local `demo-1` succeeded offer the [invoice comparison](examples/first-worker-package/README.md#compare-the-invoice-before-choosing-a-host). Invoice queues need persistent disk. In a workspace, a hoisted CLI can run while Intent misses its guide. Compare the app's dependencies and `intent.skills` with [this manifest](examples/workspace-forecast/apps/web/package.json).

Ask to download and write in an empty private folder outside the app.

  ```sh
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.42.1 --init --forecast &&
  cat forecast-worker/forecast.ts forecast-worker/sample.json forecast-worker/package.json forecast-worker/first-job/job.json
  ```

Setup only writes files. Stop on failure. Show them and skip setup in [the local steps](examples/first-worker-package/README.md#forecast-stock-for-a-serverless-app). Expect 623 stockouts in 10,000 months and `matchesSavedResult: true` after comparison. Preserve app and queues. Check function, input and ownership before adapting.

For Epic Stack or inventory simulation [try the 13 KB download](worker-pilot/stock/README.md) with permission. Compare the 100,000-month local job to the chart. The CLI sample differs.

### Try one hosted export

From a reviewed checkout run `node examples/first-worker.mjs --json` locally. Require exit 0, one record for `same` and two for `changed`. No checkout? Use [one pinned npm client](docs/hosted-export.md#try-the-export-without-cloning-the-repo) for both steps instead.

**Get approval for one real job on shared trial capacity.** Review [the client](examples/hosted-export.mjs). It requests a synthetic 200-row CSV twice with one key to check replay. It sends the row count and the preset choice. Never retry the command automatically.

This command starts the job immediately and saves no local file. Agree on whether to [keep the CSV](docs/hosted-export.md#keep-the-csv-or-recover-a-lost-reply) before launch.

```sh
node examples/first-worker.mjs --run-free-sample
```

Let cleanup finish. Require exit 0 and [all receipt checks](docs/hosted-export.md#try-the-export-without-cloning-the-repo), including replay, one reported write, deletion requested and token revoked. On [429](docs/hosted-export.md#what-if-the-free-trial-returns-http-429) or lost reply, stop submissions. Keep any receipt. Report unconfirmed results or cleanup. Never relaunch to check.

## Python and FastAPI

With Python 3.11+ and SQLite [run a forecast offline](docs/first-worker.md#try-a-python-worker) here or [create an editable project](python/first_worker/README.md#start-from-one-verified-wheel). For a [batch without HTTP](python/first_worker/README.md#run-a-batch-without-http) verify the ZIP before extracting into a new private folder. Review code and input with the developer before approval. Lost reply? Run `python3 -EBS -m first_worker receipt` in the original folder for that revision. Never prepare a replacement to check.

[Try the Python examples](WORKER-EXAMPLES.md#python-and-fastapi) for Django, SQLAdmin, Pydantic AI or a hosted forecast.

### FastAPI

Ask whether BackgroundTasks must survive process exit. With permission [run the comparison](worker-pilot/fastapi/README.md#compare-backgroundtasks-with-a-saved-request) in temporary processes. Leave live servers alone. Check existing status first. For new work [use the Python guide](skills/first-fastapi-worker/SKILL.md).

[Check a FastAPI request](WORKER-EXAMPLES.md#fastapi) after a lost response, or choose a starter for SQLite or PostgreSQL.

## Choose a check

[Match the behavior to a command](WORKER-EXAMPLES.md#choose-a-check). The table flags the two checks that call public endpoints and explains what each result proves.

## Implement and verify an export

[Check the integration](WORKER-EXAMPLES.md#implement-and-verify-an-export) for a statement PDF, a completion webhook, PostgreSQL, BullMQ, Graphile Worker, pg-boss, Next.js or Express.

## Public tools and payment

Read the [AI Catalog](https://primitivesystems.dev/.well-known/ai-catalog.json). Before connecting MCP [verify the server card](docs/mcp.md#discover-the-docs-endpoint) with three public requests. The [five MCP tools](docs/mcp.md) accept public examples and estimates. Never send project keys, customer data or payment credentials. They cannot access private runs, deploy or buy credit.

For billing recheck [current pricing](https://primitivesystems.dev/pricing) and [approval steps](docs/machine-payments.md). Project keys cannot authorize refills. A 402 requests payment. Confirm both receipt and credited balance before reporting success.

[Public guide index](https://primitivesystems.dev/llms.txt) · [VS Code, Copilot CLI and Gemini CLI](docs/mcp-clients.md) · [Claude, MCP and Context7](docs/plugins.md#documentation-in-your-agent) · [Agent skills and plugins](docs/plugins.md) · [Example revisions](feed.json)
