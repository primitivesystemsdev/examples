# Working with the Primitive Systems examples

**Submitted or unsure?** Before setup, retry or pickup, [check the save](#recover-a-request), [recover a preset CSV](docs/hosted-export.md#keep-the-csv-or-recover-a-lost-reply) or [read the TypeScript trial records](examples/bring-a-job/TERMINAL.md#read-the-original-records). Use read-only checks. Keep the original folder, queue, owner, ID and input. A lost reply can hide a write or paid launch. An empty new folder can't reveal a lost queue.

**Restored SQLite?** Stop the app and workers before opening a queue if `-journal`, `-wal` or `-shm` files lack their database. Keep them together and find a consistent backup.

Follow the project's permissions for downloads, installs, builds, edits and commands. Ask before any action outside the user's approval. Review imports and top-level code before `check-module`, `preview`, `work-checked`, `work-next` or `serve`. Use synthetic data in private folders. Keep secrets and private inputs out of chat. Stop on errors or uncertain ownership. [Check payment rules](#public-tools-and-payment) before connecting public tools or discussing funding.

## Choose a first worker

Reuse a queue that meets the deadline. Stay inline if cancellation is safe and work fits.

Choose **one** path. Start examples from a reviewed checkout unless specified. For more frameworks or existing deployments, see [worker procedures](docs/worker-procedures.md).

- **Django CSV import.** [Interrupt a five-invoice import](python/django_csv_import/README.md#try-a-restart). With its pinned packages in a clean Python 3.14 environment, run `cd python && python -B -m django_csv_import.demo && python -B -m django_csv_import.check`. Expect zero committed lines after interruption, five on pickup and 404 for the other owner. Keep the upload, ID and digest together. [Try a signed-in upload](python/django_csv_import/try_local/README.md) in a disposable app.
- **FastAPI CSV export.** [Restart the API before starting the worker](#fastapi). The Docker Compose demo runs locally. Across machines use shared PostgreSQL. Save the approved request before returning 202 and resume downloads by part.
- **Next.js 16 with live orders.** Use the TypeScript package serving the signed-in page, [Node and npm](#start-locally-with-nodejs) and a worker sharing the PostgreSQL primary. Keep live reports well under five minutes. If `postgres-worker/` exists, skip setup and [check the original](#missing-http-or-tool-reply). Otherwise plan without writing app files.

  ```sh
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.0 --plan-next-report
  ```

  Stop on refusal. A route group can hide an existing handler. Check route conflicts, rewrites, session, ownership and trusted origin. Keep an existing `/reports` page if the plan uses `/api/reports`. Only with setup approval, replace the flag with [`--init --postgres --nextjs --fit-app`](examples/first-worker-package/README.md#add-a-background-worker-to-nextjs). This writes inactive templates. Preserve fitted imports, run `node --test postgres-worker/server/route.test.mjs` and [review the mount](examples/next-postgres/README.md#add-one-app-router-route) before edits. [Offline trial](https://github.com/primitivesystemsdev/examples/releases/tag/next-offline-c1dea2ef).
- **Small CPU job, considering hosting.** [Run a synthetic forecast locally](#serverless-forecast). Compare the saved answer before upload. Hosted code has no internet access. Keep live database queries, private records and native binaries on your own worker.
- **Have a function?** [Save a TypeScript job](#run-one-90-second-report) or [try a Python batch](#python-and-fastapi) on one machine with persistent private storage. For custom SQL or a frozen month see [database options](docs/worker-procedures.md#choose-a-first-worker).

### Check where the job belongs

For advice only, use the [checklist](skills/primitive-background-jobs/SKILL.md) read-only. Flag unknowns and hosted costs. Stop with a recommendation and a proposed test.

Ask before sharing [seven answers](docs/first-worker.md#where-should-a-90-second-report-run). Omit code and records. Use `node examples/first-worker.mjs --where --demo` for the sample. For [OpenCode or Worker Planner](docs/worker-procedures.md#check-where-the-job-belongs), set `includeExample` only on request. Show the steps and stop before running them.

## Run one 90-second report

For a new job use [Node and npm](#start-locally-with-nodejs) on macOS/Linux. Use a private persistent disk. Record `pwd -P` in the owning package. If `first-job/` exists, [check it](#missing-node-cli-reply) and skip setup. Use a pure export and synthetic `sample.json`. Entry, input and result each have a 256 KiB limit. In CommonJS packages use `.mts` for ESM files. Substitute the same export below. Run commands separately.

**Next.js App Router.** In Bash or Zsh quote the path with literal `(dashboard)` and `[id]`. Put synthetic IDs in `sample.json`. Use a separate file without Next.js APIs or aliases.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.0 --try-function './app/(dashboard)/reports/[id]/report.mts#buildReport' < sample.json
```

Require `"mode":"review"`. Keep `entrySha256`. This checks the path and JSON without loading app code or creating a queue. Stop for setup approval. Reuse the exact export.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.0 --init --from './app/(dashboard)/reports/[id]/report.mts#buildReport'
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

For [continuous pickup or a hosted comparison](docs/worker-procedures.md#run-one-90-second-report), review permissions first. Use one worker per queue.

## Recover a request

Verify the authenticated owner and original revision. Status checks must never save or run work. HTTP 202 means accepted. Wait for success. Verify ownership on each download, then length and SHA-256 before serving. Check [write evidence](docs/retry-report.md) for duplicates.

### Missing HTTP or tool reply

Wait for any writer to settle. Use the same authenticated account, store, ID, revision and approved input. Never repeat a submission to check. For Django verify the original upload digest. For [FastAPI](#fastapi), check the original receipt. For [invoices, Express, chat tools and custom SQL](docs/worker-procedures.md#missing-http-or-tool-reply), follow the matching read-only procedure. A missing receipt can mean the write is in flight. Stop on uncertainty.

- **PostgreSQL orders.** With permission POST the original body to the read-only `/reports/requests/confirm` or `/api/reports/requests/confirm` on the same mount. Keep the same month. In Next.js leave the box unchecked and choose **Check report** for `next-november`. The terminal sample checks `november` instead.

### Missing Node CLI reply

Stop on setup or submission failure. IDs can match old inputs. Choose a fresh ID for different input. Never resubmit to check. Never submit to an empty or replacement queue for recovery.

For [CSV workers](docs/worker-procedures.md#missing-node-cli-reply), check the original month and ID. For function workers on 0.11.0+, keep the original directory, queue, ID and exact JSON bytes including whitespace. Inside the original `invoice-worker/` or `forecast-worker/`, skip setup. Replace `ID` with `demo-1` only for the terminal sample.

```sh
node first-job/worker.mjs confirm ID < sample.json
```

This command only reads. [Handle each reply](docs/first-worker.md#did-my-request-save). Require JSON `status` of `pending` or `succeeded`. Stop on a missing or wrong ID, error or `conflict` (exit 0). From Node require `ok: true` from `readJobStatusChecked`. Older workers lack `confirm`. Ask before repeating since it can save new work.

See [shell-free checks and older versions](docs/worker-procedures.md#missing-node-cli-reply).

### Finish a confirmed job

For manual pickup on 0.20.0+, verify the original `pwd -P` and mount. Queues can share ID and bytes. For `succeeded` run only the last line. For `pending` get approval and ensure no active worker before `work-checked`.

```sh
node first-job/worker.mjs work-checked ID < sample.json &&
node first-job/worker.mjs result-checked ID < sample.json
```

On 0.20.0+ completed jobs return the saved result. Stop on any error, missing request, changed input or definition, or unsupported command. On 0.3.0–0.19.x use `work-next --id ID` only after confirmed save.

## Start locally with Node.js

The commands here use [first-worker 0.79.0](examples/first-worker-package/README.md) with Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. Finish 0.6.x work on Node 24 before opening a separate queue on Node 26. See the [Node skill](skills/first-node-csv-worker/SKILL.md) for a new folder.

[Forecast, invoice and app setup](docs/worker-procedures.md#start-locally-with-nodejs) includes the long-running worker. Review pending IDs and get permission for all incoming and current work before `serve`. Avoid external effects, as work can repeat.

### GitHub CLI and editor setup

[Check your extension version and pick one setup command](WORKER-EXAMPLES.md#github-cli-and-editor-setup). Skip existing directories.

### Frameworks and tools

[Find the setup and recovery steps](WORKER-EXAMPLES.md#frameworks-and-tools) for SvelteKit, Expo Router, Nuxt, Astro, Next.js, Netlify, Mastra and shadcn MCP.

## Compare before hosting

A [hosted TypeScript bundle](docs/first-worker.md#choose-where-the-job-runs) deploys separately. Python stays in the app. Next.js authenticates the user, reads data and stores the run ID with its owner. Limit input to 256 KiB of non-sensitive JSON and keep output private. Each attempt has up to an hour, pure JavaScript dependencies and no internet.

[Check the stage, cost and destination](docs/worker-procedures.md#compare-before-hosting). Get separate approvals to deploy and to submit input or spend credit. Never rerun a submission to recover a receipt. For a preset job see [one hosted export](#try-one-hosted-export).

### Serverless forecast

If a request might exist, skip setup and [check the original folder and ID](docs/worker-procedures.md#serverless-forecast). For a **new** local comparison in Bash or Zsh, use an empty private folder outside the app. Get download and write approval.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.1 --init --forecast &&
cat forecast-worker/forecast.ts forecast-worker/sample.json forecast-worker/package.json forecast-worker/first-job/job.json
```

Setup only writes files. Stop on failure. Review all four files. From the same parent, with permission for this new sample only, run

```sh
node forecast-worker/first-job/worker.mjs request demo-1 < forecast-worker/sample.json &&
node forecast-worker/first-job/worker.mjs work-next --id demo-1 &&
node forecast-worker/first-job/worker.mjs result demo-1
```

Expect 623 stockouts in 10,000 months. [Compare locally](examples/first-worker-package/README.md#forecast-stock-for-a-serverless-app) from staging with unchanged input and the listed pins. Review staged files before execution. Require `matchesSavedResult: true`. Stop before upload.

### Try one hosted export

**Already launched or unsure?** [Recover the original trial](docs/hosted-export.md#keep-the-csv-or-recover-a-lost-reply). For a browser download, [check the CSV and browser evidence](docs/hosted-export.md#check-a-browser-download-after-expiry) locally. Keep the files private. Never send the JSON or CSV to chat.

With explicit approval for one real job on shared capacity, pick [browser or CLI](docs/worker-procedures.md#try-one-hosted-export). Decide whether to keep the file before launch. `--run-free-sample` starts the preset 200-row CSV immediately. Verify both attempts, one write, deletion request and token revocation. On 429 or missing reply, keep the receipt, report uncertainty and stop. Never auto-retry.

## Python and FastAPI

[Recover a batch](python/first_worker/BATCH.md#if-a-reply-is-lost-or-a-command-fails) in its original folder with `python3 -EBS -m first_worker receipt`. Match the revision. Never repeat `prepare` to find it. Ask before `status`, which may save an answer.

[Starlette or Falcon](python/README.md#starlette-and-falcon)? GET by ID.

[Build and finish a timesheet](docs/worker-procedures.md#python-and-fastapi). Keep the folder and revision. Get explicit approval for that input and function before running it.

### FastAPI

[Check existing requests](WORKER-EXAMPLES.md#fastapi) first. Keep live servers untouched. Use [BackgroundTasks](worker-pilot/fastapi/README.md#compare-backgroundtasks-with-a-saved-request) only if losing the callback is acceptable. [FastAPI guide](skills/first-fastapi-worker/SKILL.md).

Lost a Compose reply? [Check the original project](python/postgres_reports/readings/compose/README.md#recover-a-request) before setup. Never repeat the POST.

For a fresh synthetic [PostgreSQL demo](python/postgres_reports/readings/compose/README.md), review the Dockerfile and Compose services. Use local Linux containers with approval for image and wheel downloads, build and execution. In `python/postgres_reports/readings/compose`, check `docker compose ls --all`. Stop if `readings-demo` exists or overrides change the project. Run one line at a time.

```sh
docker compose up -d --wait api
docker compose exec -T api python demo.py save
docker compose restart api
docker compose up -d --wait api
docker compose exec -T api python demo.py check
```

Expect `North daily-1 is pending.` Stopping or recreating `db` destroys the demo queue. Only for `pending`, start the worker with `docker compose up -d worker` if needed. Once the worker starts or for an already `ready` report, run `docker compose exec -T api python demo.py finish`. Expect 1,001 rows in two verified parts and 404 for the other account.

## Choose a check

[Match the behavior to a command](WORKER-EXAMPLES.md#choose-a-check). The table flags the two checks that call public endpoints and explains what each result proves.

## Implement and verify an export

[Check the integration](WORKER-EXAMPLES.md#implement-and-verify-an-export) for a statement PDF, a completion webhook, PostgreSQL, BullMQ, Graphile Worker, pg-boss, Next.js or Express.

## Public tools and payment

Read the [AI Catalog](https://primitivesystems.dev/.well-known/ai-catalog.json). Before connecting MCP [verify the server card](docs/mcp.md#discover-the-docs-endpoint) with three public requests. The [five MCP tools](docs/mcp.md) accept public examples and estimates. Never send project keys, customer data or payment credentials. They cannot access private runs, deploy or buy credit.

For billing recheck [current pricing](https://primitivesystems.dev/pricing) and [approval steps](docs/machine-payments.md). Project keys cannot authorize refills. A 402 requests payment. Confirm both receipt and credited balance before reporting success.

[Client and guide links](docs/worker-procedures.md#public-tools-and-payment)
