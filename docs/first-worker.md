# How do I add a first background worker to a web app?

**Already submitted or unsure?** Skip setup and retries. Check the [original ID and input](#did-my-request-save), [invoice POST](#recover-a-lost-http-reply), [Python ZIP](../python/own_calculation/ZIP.md#already-started-or-lost-the-reply) or [checkout receipt](../python/own_calculation/README.md#check-the-receipt).

For `report-1`, run only `node first-job/worker.mjs confirm report-1 --input-file sample.json` in the original package on the same disk with the unchanged file. Setup’s `demo-1` is separate.

**90-second report, 10-second request?** Let a worker finish after the tab closes. Reuse a queue that meets your deadline.

- **One machine with private persistent storage?** [Save and confirm your report](../examples/first-worker-package/README.md#create-the-worker) using your export (`--from './src/report.mts#buildReport'`). Skip setup if `first-job/` exists.
- **No shared disk?** [Check hosted fit locally](#where-should-a-90-second-report-run) for a small, non-sensitive standalone calculation. [Use PostgreSQL for live queries](#preview-a-live-query).

**Unsure how long it takes?** Time your pure TypeScript function on synthetic `sample.json` with a known answer. No account needed.

In your writable app package, use Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. With download approval, substitute your export in both commands.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.91.0 --try-function './src/report.mts#buildReport' < sample.json
```

`"mode":"review"` checks the path and JSON without loading your app. Review the code and imports. Get separate approval to run them with your permissions. Allow two minutes for a 90-second report.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.91.0 --try-function './src/report.mts#buildReport' --run-trusted --timing --timeout-ms 120000 < sample.json
```

Look for `"after":"succeeded"` and compare `result` with your answer. A clean trial removes its temporary queue. If interrupted, keep any `.first-worker-try-*` folder private. Never recover using `try-1`.

`calculationMs` includes waits. Above `10000`, this call alone missed the deadline. [Save the owner, stable ID and input before 202](#return-202-from-a-node-route) and authorize every read. Stay inline only if work fits under load and can stop safely.

<details>
<summary>Python calculations and pool sizing</summary>

[Time a Python export](../python/measure_exports.md) or [size a pool from a timing log](../examples/dify/CLI.md#run-from-a-single-file).

[Test a standalone, synchronous `calculate(batch)`](../python/own_calculation/README.md) on synthetic input with a known answer. The [source ZIP](../python/own_calculation/README.md#start-with-the-source-zip) uses CPython 3.11+, SQLite, FastAPI, Pydantic 2 and HTTPX. Expect `"change": 0.5` and `rank-trial/trial.json` for the ranking example.

For a checkout, set `src` to the original `python/` directory. Use absolute paths for the module, case and trial folder. This check never imports your code.

```sh
python3 -ISB "$src/own_calculation/trial.py" check "$module" "$case" "$trial"
```

If unconfirmed, keep the files and stop. Don’t rerun.

If Worker Planner or OpenCode lists `python_function`, [preview it](../examples/first-worker-package/README.md#check-a-python-function-before-wiring-fastapi) with synthetic facts only. Keep code, paths and data out of chat.

</details>

<details>
<summary>Scheduled jobs, hosted trials and older starters</summary>

- [Sample report](#start-a-report-inside-your-app-without-cloning) · [Invoice](#start-without-a-function) · [Python](#try-a-python-worker)
- [Restart Fastify](https://github.com/primitivesystemsdev/examples/releases/tag/approved-build-ee2c25ce) · [PGlite payment](https://github.com/primitivesystemsdev/examples/releases/tag/saved-bills-8430bb14) · [TanStack Start](../examples/tanstack-postgres/add-on/README.md)
- [node-cron](#did-my-node-cron-task-save-the-request) · [Node-RED](../node-red/README.md#which-export-needs-attention-after-a-restart) · [Older CSV worker](#save-a-csv-from-an-older-starter)
- [Recover a trial](hosted-export.md#keep-the-csv-or-recover-a-lost-reply) · [Read its records](../examples/bring-a-job/TERMINAL.md#read-the-original-records) · [Verify a download](hosted-export.md#check-a-browser-download-after-expiry)
- With approval, [export 200 synthetic rows](hosted-export.md#run-one-hosted-export-in-your-browser) in one free hosted job on shared capacity.

</details>

<details>
<summary>Crash tests, CSVs and result pages</summary>

- Retry [in the browser](https://primitivesystemsdev.github.io/examples/retry/) or [locally with SQLite](../examples/first-worker-package/README.md#test-a-crash-without-creating-a-project). Reusing the ID leaves one record. Changing it leaves two.
- [Finish just November](#keep-a-worker-you-can-edit) · [React download](https://github.com/primitivesystemsdev/vite-react-csv-worker) · [Node server-sent events](../examples/invoice-http/EVENTS.md) · [FastAPI polling, SSE and WebSockets](../python/forecast_events/README.md)

From the checkout root, run the [invoice example](../examples/invoice-job/README.md).

```sh
node examples/invoice-job/first-report.mjs
```

Both owners request `november`. Bob recovers 7 cents, Alice gets 250 and changed input gets HTTP 409. The demo deletes its temporary queues.

</details>

## Try the report in your app

Use the same Node versions, npm 11 and Bash or Zsh. From the app package, review your function with a small, synthetic `sample.json` you trust. Allow npm to download the CLI. Keep the path quoted.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --try-function './app/(dashboard)/reports/[id]/report.mts#buildReport' < sample.json
```

For `src/app`, start the path with `./src/app/`. Outside a route folder, use `'./src/report.ts#buildReport'`, or `.mts` in a CommonJS app. For live queries, [choose a database worker](#preview-a-live-query). If the CLI rejects `sample.json`, [check the original file before parsing it](check-job-input.md#recover-a-rejected-function-sample).

Look for `"mode":"review"`, the entry digest and input size. This checks the path and JSON without loading your app or saving a request. The digest doesn’t cover imported helpers. Read the export and its imports. Use explicit extensions in relative paths.

For a pure calculation you trust, [run one temporary job with a two-minute limit](../examples/first-worker-package/README.md#try-your-function-before-choosing-a-queue) using the same path. It runs with your permissions. Avoid side effects. Check the answer. A clean run removes the temporary queue.

**Want to keep the answer?** [Create a worker and save `report-1`](../examples/first-worker-package/README.md#create-the-worker) on persistent disk, or [start from a route folder](../examples/first-worker-package/README.md#nextjs-route-folders). Finishing the saved request runs the calculation again. A [paid Next.js run](../examples/next-hosted-report/README.md) needs separate approval. Never look up the trial ID `try-1` in another queue. It could be someone else’s job.

Local workers can load helpers. For a [standalone comparison](../examples/first-worker-package/README.md#take-a-finished-calculation-to-a-serverless-app), [check for runtime imports](../examples/first-worker-package/README.md#can-this-function-run-on-its-own) before saving. Use the same `report-1` and original input bytes.

## Where should a 90-second report run?

Keep your existing queue if it meets the deadline. Short work can stay in the request if cancellation is safe. If a calculation blocks the event loop and can stop with the app, consider a [Node worker thread](#would-a-worker-thread-be-enough).

**No shared disk in production?** For a new report, check the sample and export without running your code or creating a worker. If you already tried saving, [confirm the original ID](#did-my-request-save) instead.

In Bash or Zsh, start in the app package on your development machine. Get approval for the CLI download. Set `entry` to your standalone TypeScript export and use a [small synthetic input](../examples/bring-a-job/README.md#input-and-result-limits).

A millisecond timestamp like `1800000000000` can work locally and still [exceed the input limits](../examples/first-worker-package/README.md#will-the-hosted-trial-accept-this-sample). For a top-level list, `"inputEnvelope":"items"` means the CLI adds the wrapper later. Keep your sample unchanged.

```sh
checked_entry=
entry='./src/report.mts#buildReport'
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.82.0 --check-stage-input < sample.json &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.82.0 --check-entry "$entry" &&
  checked_entry="$entry"
```

Stop on either error. Check for dynamic imports, `require()` and side effects yourself. The JSON result must fit in 64 KiB. A local comparison runs the report once to save the answer and once more to check the staged copy. `--try-function` leaves no saved answer.

Stay in the same shell with the same code and input. Stop if `first-job/` exists. Get approval to create it on a private, persistent disk on your development machine.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.82.0 --init --from "${checked_entry:?Run both checks in this shell first}"
```

1. Review the code before running it. Follow the printed steps through `result-checked` for **`demo-1` only**. Save once. After a lost reply, `confirm` with unchanged bytes. Run a pending job only with approval and no active worker.
2. Skip `serve`. After success, follow **No persistent host?** in that output. Replace `primitive-first-worker` with `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.82.0`. Keep the private staging path. Verify all five files and read the three job files before approving another local run.

Look for `"matchesSavedResult":true` without [`hostedTrialIssue`](#if-a-match-shows-hostedtrialissue). Stop here. The 120-second comparison checks one answer locally. Nothing was uploaded.

**Want to check the price?** Keep this shell, `scratch`, `stage` and `sample.json`. Set `local_id=demo-1` for the request you just checked and [continue from the match](#compare-one-hosted-answer). Skip saving and staging. The other example uses `report-1`.

**Still choosing a host?** The request times out after 10 seconds. You have PostgreSQL but no queue or shared disk. [Change the sample answers in your browser](https://primitivesystemsdev.github.io/examples/where/#stateless). Can you read everything up front?

Try these [seven answers](../examples/first-worker-package/README.md#where-should-a-90-second-report-run) for a small, self-contained TypeScript calculation with non-sensitive input and output. Leave out code and records. Resolve any unknowns before choosing a host.

Use the [same Node and npm versions](#try-the-report-in-your-app). This check runs locally. With gh-first-worker v1.9.0 or later installed, you can replace the entire `npx` line with `gh first-worker where`. Read `path` and `nextCheck`.

```sh
printf '%s' '{"existingQueueMeetsDeadline":false,"mayRunInRequest":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"standalone_typescript","jobSize":"small","data":"non_sensitive"}' |
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --where
```

- **Yes.** Expect `compare_hosted`. A [worker you run](../queue-bridge/postgres/README.md) can claim requests directly from PostgreSQL. A [hosted Primitive job](#try-your-90-second-report-on-primitive) takes a JSON snapshot and runs without network access. Try the same report with a 120-second limit. Reports comfortably under 30 seconds can [use the default](#take-the-finished-calculation-to-a-serverless-app). Stop after the comparison and choose a host.
- **No, the calculation queries live data.** Change `calculation` to `"other"` and rerun. Expect `database_queue`. Keep the whole report well under five minutes and run a separate worker on the same primary.
  - **Your tables.** [Preview a live query](#preview-a-live-query) or [queue a TypeScript query](../examples/postgres-report/README.md) that counts overdue bills. Give Alice and Bob the same request ID. Check that each sees only their own count. [Download the Docker example](https://github.com/primitivesystemsdev/examples/releases/tag/overdue-bills-c057225c) to try it without your own database. Already have the checkout? [Run the same check](../examples/postgres-report/compose/README.md) or [see the Linux run](https://github.com/primitivesystemsdev/examples/actions/runs/52218363142).
  - **Next.js 16 monthly sample.** Keep any existing worker. For a new one, [plan the route in your app package](../examples/first-worker-package/README.md#add-a-background-worker-to-nextjs) with `--plan-next-report`. Stop on refusal. With permission, `--init --postgres --nextjs --fit-app` creates three inactive templates in `postgres-worker/nextjs/`. Keep the printed paths and imports. [Manual placement](../examples/next-postgres/README.md#manual-template-placement) is for unfitted templates.
  - **Sample orders outside Next.js.** [Try the PostgreSQL worker with npm](../examples/first-worker-package/README.md#start-a-postgresql-worker) and two synthetic accounts. [Download the ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/postgres-worker-5127c4ed) or [install it with shadcn](shadcn.md#add-a-postgresql-worker). Save a month, stop the caller and check which orders the worker finds for each account. If the month is final, [try a longer report on fixed rows](../examples/postgres-worker/README.md#when-the-report-takes-more-than-five-minutes) in a separate queue.
- **Shared disk instead?** If both processes can write to one private directory on the same machine’s persistent disk, set `sharedPrivateDisk` to `true` and rerun. Expect `local_worker`. [Test SQLite pickup](#will-the-job-finish-if-the-customer-never-retries).

**Already have a TypeScript function?** For a new, small report with non-sensitive inputs, [preview the checks for your own function](../examples/first-worker-package/README.md#check-an-existing-typescript-function). With Worker Planner 1.10.0 or the OpenCode plugin in First Worker 0.87.0 you can ask for the same checklist on either path. Keep the code and sample in your project.

**When would I use Primitive?** If the forecast takes 90 seconds and your request gets ten, your app can save a small demand snapshot and let Primitive run the calculation. Try the [stock forecast](../examples/first-worker-package/README.md#forecast-stock-for-a-serverless-app) locally first. To see what happens when the response disappears, [try the Start handler offline](../examples/tanstack-hosted-report/README.md#what-if-the-approval-reply-never-comes-back). For a paid development comparison, use the [TanStack Start route](../examples/tanstack-hosted-report/README.md) or [Next.js Server Action](../examples/next-hosted-report/README.md).

**Using Nhost with Next.js?** [Check whether four workers can finish an 8,000-row import in time](../examples/nhost-batch/README.md). Run the simulation locally, then use the starter’s account page to reopen a saved request after closing the tab.

**Approval saved but no report?** Check the original draft before writing anything. Follow the recovery steps for [node-postgres](../examples/approve-report/README.md#check-the-original), [Drizzle with postgres.js](../examples/drizzle-report/README.md#check-the-original) or [Prisma 8 and Next.js](../examples/prisma-report/README.md#use-two-nextjs-server-actions). For new requests, save the approval and job in one transaction.

**What if a worker crashes after saving?** [Try the 100,000-row crash experiment](#try-a-worker-without-cloning-this-repository) locally. It creates no project.

**Ready to add a local worker?** Use one machine with private, persistent storage. For other setups, [choose where the worker will run](#where-will-the-worker-run).

- **No function yet.** [Save one invoice in a new folder](#start-without-a-function), close the terminal, then finish it with a separate Node process.
- **Your own function.** [Try the function with its imports](#try-the-report-in-your-app) or [check one self-contained file with GitHub CLI](#try-your-function-before-setup). To keep a worker, use [npm with your TypeScript or JavaScript function](../examples/first-worker-package/README.md#run-a-function-from-your-app) or [Python with FastAPI](../python/first_worker/README.md#run-your-own-function).
- **Existing Nuxt 4 app.** [Add the local module](../examples/first-worker-package/nuxt/README.md) to save a CSV request from a Nitro route. Nuxt and the worker need the same persistent disk.
- **New SvelteKit app.** [Add the report page with `sv create`](../examples/own-function/sv/README.md#start-a-new-app-with-a-report-page). Choose **My own report** in the community menu, then prepare the worker beside the app.

[Look up the worker in VS Code or Cursor](mcp-clients.md#find-the-csv-worker-in-vs-code-or-cursor) or [choose a guide for another coding agent](plugins.md).

[Start a worker before the request](#start-a-worker-before-the-first-request) · [Try a forecast](worker-after-restart.md)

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

## Start without a function

Try an editable TypeScript worker that totals three invoices in cents. Keep a sum this small inline in a real app. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x, npm 11 and Bash or Zsh. No checkout, account, key or server is needed.

Already have `invoice-worker/`? Keep it and [check the original queue](#did-my-request-save). For a fresh trial, start in a private folder without it. npm downloads the CLI on first use.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.1 --init --example &&
pwd -P
```

Stop if setup fails. Record the printed parent path. Run each command from there, keeping the `./invoice-worker/` prefix. A bare `first-job/worker.mjs` could run another app's worker. To try the HTTP route instead, [simulate a lost reply](#recover-a-lost-http-reply).

### Save an invoice request

Start in the folder that contains `invoice-worker/`. Keep any serving worker stopped during manual pickup. Open `./invoice-worker/sample.json` to see the JSON array of amounts in cents. Leave the file unchanged, including its newline. Check the input without running the function. Expect `"ok":true` for `[50, 75, 125]`. This checks JSON and number precision. For example, `[-1]` is valid JSON but the report rejects negative amounts.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --check-input < ./invoice-worker/sample.json
```

In `invoice-worker/`, review `report.mts` and `first-job/job.json`. Preview executes the function with your normal Node permissions and saves nothing to the queue.

```sh
node ./invoice-worker/first-job/worker.mjs preview < ./invoice-worker/sample.json
```

Expect `{"count":3,"total":250}`. For a new request, save the same input in SQLite once. If you already tried to save it, skip to the confirmation below and use the original ID in every command.

```sh
node ./invoice-worker/first-job/worker.mjs request demo-1 < ./invoice-worker/sample.json
```

Stop on failure. If you missed the receipt, check the original ID and file. Run this read-only command alone (0.11.0+).

```sh
node ./invoice-worker/first-job/worker.mjs confirm demo-1 < ./invoice-worker/sample.json
```

[Read the JSON `status`](#did-my-request-save). Stop on any error or `conflict`, even with exit code 0. If you only wanted confirmation, stop here.

On macOS, you can [watch this ID in xbar](../examples/own-function/xbar/README.md) after closing the terminal. The menu only checks the queue.

For `pending`, close the terminal. In a new terminal, return to the path you saved and verify it with `pwd -P`. A different queue can have the same ID and input.

With approval and no other worker active, give the report up to one minute including startup. On `succeeded`, skip pickup and run only the last line.

Timed pickup requires macOS or Linux and a worker created with 0.21.0 or later. On 0.20.0, omit `--timeout-ms 60000` only if you accept a pickup without a time limit. [Keep an older worker with its queue](#did-my-request-save) and follow its own `first-job/README.md`.

```sh
node ./invoice-worker/first-job/worker.mjs work-checked demo-1 --timeout-ms 60000 < ./invoice-worker/sample.json &&
node ./invoice-worker/first-job/worker.mjs result-checked demo-1 < ./invoice-worker/sample.json
```

Expect a `succeeded` receipt with 23 bytes, then the preview result.

Pickup can time out or lose its reply after saving the result. Run `confirm` again with the same ID and file. If it says `pending`, a worker may still be running. Make sure it has stopped before retrying. Don't resubmit or create a new queue to recover.

Finish pending work before editing the function. To call it from Node or set up a separate queue after an edit, change to `invoice-worker/` and follow its `first-job/README.md`.

After the job finishes, run `node ./invoice-worker/first-job/worker.mjs summary` (0.9.0+) to count jobs without printing IDs. With only `demo-1`, expect `{"pending":0,"completed":1}`.

- Zero pending means every request saved in this queue has a result.
- With no queue, `summary` fails instead of printing zeros. Any failure leaves the counts unknown.
- Counts don't confirm a save. After a lost reply, [check the original ID and bytes](#did-my-request-save).

[Compare the saved `demo-1` result with a TypeScript SDK job](../examples/invoice-job/README.md) before deciding whether a longer calculation needs hosting. For a standalone copy of the same function, [stage and compare `demo-1`](../examples/first-worker-package/README.md#compare-the-invoice-before-choosing-a-host) on your machine with the unchanged `sample.json`.

### Recover a lost HTTP reply

Review `invoice-worker/report.mts`, [the route](../examples/invoice-job/route.mjs) and [its tests](../examples/invoice-job/route.test.mjs.template). Run this against an unedited example from 0.8.0 or later. If an older project lacks the route, keep it intact and generate the example in a different directory.

```sh
node --test ./invoice-worker/route.test.mjs
```

The tests use Web `Request` objects, a temporary SQLite queue and a separate worker. Two owners can use the same invoice ID and still get their own totals.

For your app, [connect the handler](../examples/invoice-job/route.md) and derive the owner from the signed-in session on every request. The trial folder's relative paths stop here. In your worker service, set the working directory to the absolute path of `invoice-worker/`, then [run one worker](#keep-the-worker-running-beside-your-app) on the same persistent disk as the app. Send `POST /invoices` with `Content-Type: application/json` and this body.

```json
{"id":"november","cents":[50,75,125]}
```

Expect `202` and `Location: /invoices/november`. If the reply is lost or the save returns `503 save_unknown`, send the same JSON to `POST /invoices/requests/confirm` as the same owner. This read-only check requires a handler generated by **0.12.0 or later**. It compares the amounts in order without saving or running a job.

| Confirmation | Next step |
| --- | --- |
| `200` | Expect `{"statusUrl":"/invoices/november","status":"pending"}` or the same reply with `succeeded`. Check that `Location` and `statusUrl` both match `/invoices/november`. |
| `409 id_conflict` | Stop on either POST. The saved input or job definition differs. |
| `503 status_unknown` | Stop. Check the original account and queue. The request may be missing or unreadable. |

After a matching save or confirmation, use `GET /invoices/november`. Wait between polls while pending (`202`). On completion, expect `200` with `{"count":3,"total":250}` in `result`. GET alone cannot tell you which amounts were saved.

Older handlers lack the confirmation route. Installing a new CLI leaves them unchanged. With a worker generated by 0.11.0 or later, [CLI `confirm`](#did-my-request-save) needs the internal queue ID and exact saved bytes. The URL ID alone is insufficient. Repeat `POST /invoices` with the same owner and input only if the original queue is intact and creating a missing job is still intended.

A 504 can mean the invoice was saved or that it never reached the queue. [Confirm the original invoice](../examples/invoice-http/gateway-timeout.md#recover-the-request) before doing anything else. To [try both timeouts locally](../examples/invoice-http/gateway-timeout.md), use the synthetic data. One case leaves the queue empty. The other returns 250 cents.

### Serve the invoice from your app

For strict TypeScript, import `handleInvoiceRequest` from the `.mjs` file and keep `route.d.mts` beside it. Pass an unread Web `Request` and a stable owner ID from the server session. [Check the path after compilation](../examples/invoice-job/route.md#add-it-to-your-api). If the unchanged 0.19.3 handler gives you TS7016, [add the missing declaration](../examples/invoice-job/README.md) to the existing worker. Keep the queue and request IDs.

With a plain Node server, [connect the handler to node:http](../examples/invoice-http/README.md#use-it-in-an-existing-node-server). [Try the asynchronous API with curl](../examples/invoice-http/README.md#try-it-with-curl) over a private socket without cloning this repo. Close the client, restart the server and confirm the saved request before running the worker. Make sure your router forwards both POST paths and authenticates every request.

For oRPC, [retry a status check without resubmitting the invoice](../examples/invoice-orpc/README.md). Lose the save reply and the first read, then check the original amounts after a form edit.

For [Vike with Hono](../examples/invoice-vike/README.md), save the invoice in a POST handler in `+server.ts`. Stop Vike, run the worker and restart the app to check the result.

For self-hosted Next.js, [connect the handler to an App Router session](https://github.com/primitivesystemsdev/nextjs-background-jobs/tree/252a358b18f5346c09556f6f464fc6f1e6b8592c/invoice/next). Two users can both request `november` and retrieve their own totals after a restart. The worker and app need the same private, persistent disk.

If your team generates clients, [try the invoice OpenAPI contract](../examples/invoice-openapi/README.md#generate-a-typescript-client). A successful GET can mean the job is still pending (202) or the total is available (200). If Python calls your Node API, [generate a Python client and retry after restarting the server](../examples/python-invoice-client/README.md).

### Run it from your development tools

If a task runner can pass arguments but has no stdin, a worker created by 0.26.0 or later takes `--input-file sample.json` as the last two arguments to `preview`, `request`, `confirm`, `work-checked` and `result-checked`. Use the original regular file. The path is relative to the process working directory. Even a trailing newline counts. [Run one saved ID in VS Code or Neovim](../examples/own-function/editor/README.md), [select the right invoice folder in Zed](../examples/own-function/zed/README.md) or [try the retry check in IntelliJ IDEA](../examples/own-function/jetbrains/README.md).

If you already created `invoice-worker/`, keep that directory and skip the generator. Use a fresh demo ID if the instructions would reuse one of your own. [See other task runners](../examples/own-function/README.md#choose-how-to-run-the-worker).

## Start a worker before the first request

Use macOS or Linux with Node 24.24+ on 24.x or 26.15.1+ on 26.x. Check `gh extension list` for `primitivesystemsdev/gh-first-worker` v1.7.0 (`c5898314`) or later. If the extension is missing, [review it before installing](#try-your-function-before-setup). On v1.4.0 through v1.6.0, keep your version and [try the original demo](#recover-a-lost-reply-with-github-cli) instead. Run this in a terminal.

```sh
gh first-worker demo --wait
```

It starts one worker and waits until it's ready. A second process saves `wait-1` and throws away the receipt. After the worker finishes the job and exits, the demo confirms the same ID and bytes.

```json
{"id":"wait-1","workerReadyBeforeRequest":true,"after":"succeeded","result":{"count":3,"total":250},"queue":{"pending":0,"completed":1}}
```

The demo runs offline without npm or a Primitive account. It removes its temporary folder before printing the result. Your app stays unchanged.

To keep the files, [run the example in two terminals](https://github.com/primitivesystemsdev/gh-first-worker/blob/4dd877d250b22fb350e3d5ccef49cfd4e9dd4b5a/README.md#run-the-waiting-worker-yourself). Without GitHub CLI, [finish the first invoice with first-worker from npm](../examples/first-worker-package/README.md#run-your-first-typescript-job) in a fresh private folder, then [start the waiting worker](../examples/first-worker-package/README.md#start-the-worker-before-the-request).

In those two-terminal examples, one worker takes the oldest job from a private queue on persistent local disk. It stops after one completed job (`--max-jobs 1`) or a minute without work (`--idle-timeout-ms 60000`). Neither limit interrupts a running calculation. The worker can stop just before a request arrives.

If you already sent `wait-1`, skip submission. From the folder containing `invoice-worker/`, run `node invoice-worker/first-job/worker.mjs confirm wait-1 < invoice-worker/sample.json`. [Check the reply](#did-my-request-save) before starting another worker.

## Try a worker without cloning this repository

A worker saves a 100,000-row CSV and stops before acknowledging the job. Reuse the request ID on retry and you get one saved record. Change it and you get two with identical CSVs. This command tries both.

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. Review the [command](../examples/first-worker.mjs) and [worker](../examples/worker-crash.mjs), then approve the download and run.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0
```

npm may cache the package. The worker runs offline with temporary SQLite files and needs no account or API key. It never creates a project, submits a job or changes the app. On a restricted runner, set `TMPDIR` (`TEMP` on Windows) to a writable local directory before starting npm.

For a script, append `--json`. Check for a zero exit code, `schemaVersion` 1 and two cases. Each should show the first attempt exiting with 42 and its retry exiting with 0. The two record counts should be 1 and 2. Treat a failed check as inconclusive.

The [free hosted sample](hosted-export.md#try-the-export-without-cloning-the-repo) runs a preset 200-row CSV export. Get permission before using shared capacity.

**Have your own TypeScript function?** [Try a sample](#try-the-report-in-your-app) or [check where it can run](#where-should-a-90-second-report-run) with seven answers about your app. If you get `compare_hosted`, [check the function’s named export](#can-the-function-run-on-its-own) and [finish one synthetic request locally](#save-and-finish-one-request). Already finished one in `first-job/`? [Compare the saved result](#take-the-finished-calculation-to-a-serverless-app).

### Recover a lost reply with GitHub CLI

**Lost the reply to a hosted TypeScript run?** [Read the original trial records](../examples/bring-a-job/TERMINAL.md#read-the-original-records). The demo below creates a different job.

If the app loses the reply after saving a job, can a worker still pick it up? With [gh-first-worker](https://github.com/primitivesystemsdev/gh-first-worker/blob/4dd877d250b22fb350e3d5ccef49cfd4e9dd4b5a/README.md#install) v1.4.0 or later installed on macOS or Linux, run this offline. Use the same Node versions as above and a writable temporary directory outside your project.

```sh
gh first-worker demo
```

The app saves an invoice and drops the reply. The same ID goes from `pending` to `succeeded`. Look for 250 cents and one completed job. The demo removes its temporary files. To keep the invoice and run each step yourself, [start with an editable worker](#start-without-a-function).

**Already installed `try-first-worker`?** [Use the folder check and the invoice sample](plugins.md#did-you-install-try-first-worker-with-github-cli). If a step fails, [tell us which one](https://github.com/primitivesystemsdev/examples/issues/new?template=worker-example.yml) using made-up data. Skip any repeat submission.

## Where will the worker run?

[Keep your existing queue](https://primitivesystemsdev.github.io/examples/where/#queue) if it meets the deadline. Otherwise, can the calculation stop when the customer closes the tab?

- **Yes.** If the code and data are safe to share, [run a stock forecast in a Next.js Web Worker](https://primitive-stockroom.vercel.app/) or [open the template](https://github.com/primitivesystemsdev/nextjs-web-worker). The 5,000 trials run off the browser’s main thread. Closing the tab stops the worker. With browser storage enabled, you can reopen the sample and run it again from the beginning.
- **No, and both processes share a machine with persistent storage.** Both need write access to the same private directory. [Start a Node CSV worker with npm](#keep-a-worker-you-can-edit), [test pickup in the checkout](#will-the-job-finish-if-the-customer-never-retries) or download the forecast and [follow the handoff](https://github.com/primitivesystemsdev/nextjs-web-worker/blob/d20eaa2fff662dc99d7b9a5b12764626544741b4/WORKER.md) to queue the same input in SQLite.
- **No, and the app only has temporary storage.** A local queue can disappear between requests. [Save the request and its owner in PostgreSQL](plugins.md#can-a-forecast-finish-after-the-tab-closes). A hosted Primitive job runs a separately deployed TypeScript bundle without network access. [Check the limits and cost](#choose-where-the-job-runs) before approving a run.

| What you have | First test |
| --- | --- |
| An approved monthly PDF from PostgreSQL | Lost the reply? GET the original account and revision URL. For a new report, [try one host with private disk](../examples/statement-pdf/postgres/README.md#try-it-without-a-database-server) or [share only PostgreSQL](../examples/statement-pdf/shared/README.md#try-a-lost-reply). [Load your approved rows](../examples/statement-pdf/shared/billing.md) before starting a job. |
| A busy period and a deadline | [Compare worker counts](how-many-background-workers.md) before running more jobs in parallel |
| Node.js without npm | [Download one report worker](../examples/own-function/quick-report.md), stop the caller and read the result in another terminal. |
| A blank folder and Node.js | [Generate a TypeScript worker](#start-without-a-function) and [test its HTTP handler](#recover-a-lost-http-reply) or [save a request from the CLI](#save-an-invoice-request). |
| Intent can’t find the worker in `apps/web` | [Try a forecast in an npm or pnpm workspace](../examples/workspace-forecast/README.md). Declare the worker in the app, even if npm hoists it. [Download the sample workspace](https://github.com/primitivesystemsdev/examples/releases/tag/workspace-forecast-5fd8d520) to start in a separate folder. If the POST may have saved, use [the original GET](../examples/workspace-forecast/README.md#read-the-original-request) first. |
| TanStack Intent lists only the forecast | For live orders, use the version in the [fresh trial](../examples/first-worker-package/README.md#try-the-packaged-guide-with-tanstack-intent). Before starting, replace `primitive-local-forecast` in both `intent.skills` and `load` with `primitive-nextjs-postgres` for Next.js App Router or `primitive-tanstack-postgres` for TanStack Start. Keep the package prefix. |
| A Next.js app and PostgreSQL on separate hosts | [Return 202, close the tab and check November’s report](../examples/next-postgres/README.md) |
| A TanStack Start app with PostgreSQL | [Generate a server route and browser client](../examples/tanstack-postgres/README.md#add-one-server-route), then [recover after a reload](../examples/tanstack-postgres/README.md#lose-the-reply-on-purpose) |
| A FastAPI app on Railway with PostgreSQL | [Stage a separate Python worker](../python/postgres_reports/readings/RAILWAY.md) to build CSVs and remove expired files. |
| A Node app on Railway with PostgreSQL | [Run one report per cron job](../examples/postgres-service/RAILWAY.md#run-one-report-per-railway-cron-job) or [keep a second service running](../examples/postgres-service/RAILWAY.md) for faster pickup |
| A Node app on Fly.io with PostgreSQL | [Run the worker from the web image](../examples/postgres-service/fly/README.md). Only the web process needs an HTTP port. |
| A Node app on Render with a PostgreSQL endpoint that passes TLS verification | [Confirm the pending job before starting a paid worker](../examples/postgres-service/RENDER.md#verify-the-pending-request-before-paying-for-a-worker). This pool can't use Render's internal Postgres URL. |
| A Node app on one machine with persistent disk | [Save a TypeScript request](#move-a-typescript-function-out-of-the-request), stop the caller and start the worker. On a VPS, keep one worker running with [systemd](../examples/own-function/systemd/README.md) or [PM2](../examples/own-function/pm2/README.md). |
| A new React app with Vite | [Finish a CSV after closing the tab](https://github.com/primitivesystemsdev/vite-react-csv-worker). In an existing app, [add just the button and route](../examples/vite-export/README.md#start-fresh). |
| A new SvelteKit app | [Add the report page with `sv create`](../examples/own-function/sv/README.md#start-a-new-app-with-a-report-page), save a report and stop Vite before finishing it |
| A new Expo Web app | [Close the tab before the worker starts](#finish-a-csv-after-closing-an-expo-web-tab) and reopen the same export |
| Nuxt 4 | [Finish a CSV export after Nuxt stops](../examples/first-worker-package/nuxt/README.md#try-one-export-locally). Without a shared disk, [practice recovering a lost receipt offline](../nuxt/README.md#recover-a-csv-receipt-without-a-shared-disk) before you [choose where the job runs](#choose-where-the-job-runs). |
| Epic Stack | [Check a forecast after a lost reply](../worker-pilot/stock/README.md#test-a-lost-reply) or [stop the app and finish the job from a separate process](https://github.com/primitivesystemsdev/epic-stack-with-primitive/blob/1f20cf6b0897892623cc7aa2791b94a9e1c6dd5f/README.md#try-it-locally). |
| A Hono app on Node with persistent disk | [Return 202 for a forecast and read it in another process](../examples/hono-forecast/README.md) |
| Existing web app on Render | [Save one invoice on a private service](../examples/invoice-job/render/README.md). Use a paid disk and a second request to check the result after a restart. |
| Docker Compose on one machine | [Put the queue on its own volume](../examples/invoice-job/compose/README.md). Replace the worker with a job pending and [read the saved invoice over HTTP](../examples/invoice-job/compose/HTTP.md). |
| A web app on one self-hosted Openship server | [Add a worker role to the same image](../examples/openship-worker/README.md). Keep the report on a shared volume across restarts. |
| A Genkit tool that needs time after approval | [Try one forecast on your machine](../examples/genkit-approved-forecast/README.md). If you lost the reply, [check the original job](../examples/genkit-approved-forecast/README.md#check-the-original-job) before doing anything else. |
| NiceGUI on one machine | [Save an invoice match](../python/nicegui_invoice/README.md), stop the server and run the worker. Reopen the page and download the original answer. |
| Python and SQLite | [Run a forecast without installing packages](#try-a-python-worker). Check that a second pickup skips the saved result. |
| Django with django-import-export | [Process a saved CSV in a management command](../python/django_csv_import/README.md). Verify the same request after a worker stops before commit. |
| Django Tasks with a private disk | [See why `enqueue()` can still block the request](../python/django_invoice/request.md). Run the test from [`django-invoice-request.zip`](https://github.com/primitivesystemsdev/examples/releases/tag/django-invoice-19f7f7f7). [Add the backend beside `manage.py`](../python/django_invoice/README.md#connect-an-existing-development-project) to submit a task after commit. |
| A FastAPI app on one machine | [Run your own Python function](../python/first_worker/README.md#run-your-own-function) or [try a forecast](../python/first_worker/README.md#start-from-one-verified-wheel). Stop FastAPI after the 202 and read the result at the same URL after restart. |
| A FastAPI app with sign-in and more than one owner | [Add the authenticated report router](../python/first_worker/README.md#add-a-worker-to-an-existing-fastapi-app) with [GitHub CLI](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#install) or a wheel. Replace its sample policy with your own owner and approval checks. Two customers can use the same ID and get different results. In a fresh project, extension v1.6.1 can add a worker that [waits for new requests](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#wait-for-a-new-request). Verified versions 1.0.0 and 1.1.0 still work for setup and the demo. |
| An Angular SSR app with Express on one machine | [Save a stock forecast and check the result after a restart](../examples/angular-forecast/README.md). Clear the previous result on sign-out. |
| AWS Lambda behind API Gateway with no worker yet | A forecast could outlast the HTTP API’s 30 seconds. [Try it without AWS](../examples/lambda-forecast/README.md#try-it-without-aws) or [ask the planner](../examples/first-worker-package/README.md#rehearse-a-lambda-forecast). A fresh process recovers 379 stockouts in 1,000 simulated years after a lost reply. Already clicked Start in your app? Only GET the original report as the same user. |
| A Netlify app with a calculation that can outlast a Background Function | [Measure a faster local forecast](../examples/netlify-forecast/local/README.md) or [try a lost reply](../examples/netlify-forecast/README.md) before you deploy. Check the original request with GET after a timeout. |
| A serverless route and a long, self-contained TypeScript calculation | [Try a stock forecast](../examples/first-worker-package/README.md#forecast-stock-for-a-serverless-app) or finish your own calculation locally. Then [stage and compare a standalone job](#take-the-finished-calculation-to-a-serverless-app). [Check the hosted limits](#choose-where-the-job-runs). With approval, [run a free export](hosted-export.md#try-the-export-without-cloning-the-repo) and verify the file after a retry. |
| A job that has to query a live database or call an API while it runs | [Choose a networked runtime](compare.md). Time the reads separately before moving the calculation. |

By default the SQLite queue sits beside the generated code. If you choose `--separate-state`, mount the same persistent local volume at `first-job/state/` for both the app and the worker. Run `prepare-state` once for a new queue, never to recover a request. Keep existing queues with their original workers. An older worker can silently open a different database beside its code. [Follow the volume steps](../examples/first-worker-package/README.md#keep-the-queue-on-a-docker-volume) before saving anything.

For Node.js, check `node --version` in both the app and worker. [On Node 26, upgrade to 26.15.1 or a later 26.x patch before accepting JSON](https://nodejs.org/en/blog/vulnerability/december-2026-json-parse-vulnerability). Restart both processes. Keep your generated files, queue and request IDs in place. Reinstalling the CLI does not update a running app.

Did you start with first-worker 0.6.x? Finish those requests on patched Node 24 with the original files. Keep that queue for old IDs. To start new work on Node 26, use a fresh directory or a new queue name with 0.7.0 or later. The SDK walkthroughs still use Node 24.

### Finish a CSV after closing an Expo Web tab

Try this single-user demo on a private Mac or Linux machine with npm and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Expo Router and a separate Node worker share a local SQLite file. There’s no sign-in.

```sh
npx create-expo@5.1.11 reports --template https://github.com/primitivesystemsdev/examples/tree/747aa45b41d2d3a2ec4c4b16ee7560b9ec71df84/expo &&
  cd reports &&
  npm ls --depth=0 --include=dev &&
  npm run web
```

If npm lists missing packages, keep the generated folder. [Finish installing there](../expo/README.md#run-on-expo-web) before starting the app.

1. Use the local web URL and skip the Expo Go QR code. Leave Expo running.
2. In a second terminal in `reports`, run `npm run setup:worker` once.
3. Choose **Check saved request**, then **Save request**. If the reply goes missing, choose **Check saved request** again.
4. Once you see **Saved**, close the tab. Run `npm run work:november` in the second terminal. Reopen the page to see 100,000 rows.

Download the CSV and [verify the local file](../expo/README.md#run-on-expo-web). Ready to replace the sample? [Check your own calculation offline](../expo/README.md#check-your-own-report-offline) without changing the queue. Without a shared disk, [try a separate 200-row hosted export](hosted-export.md#try-the-export-without-cloning-the-repo) only with approval.

## Try a Python worker

Without a checkout, [download a Python worker](../python/first_worker/README.md#run-a-batch-without-http) and save one timesheet in SQLite. Approve it in one shell and finish it in another. You can replace the calculation in a fresh copy.

Using FastAPI BackgroundTasks? [Move the restart point in your browser](https://primitivesystemsdev.github.io/examples/fastapi/), [compare two invoice routes with GitHub CLI](../worker-pilot/fastapi/README.md#compare-backgroundtasks-with-a-saved-request) or [stop a real Uvicorn process](../worker-pilot/fastapi/README.md#run-it-without-cloning). Both local tests run on macOS or Linux and stop only their own processes.

**Does your report start with an upload?** [Check a small invoice CSV in FastAPI](../python/first_worker/README.md#check-an-invoice-upload-before-queuing-it). A file can stop after a valid row and still omit an invoice.

**Does the CSV come from PostgreSQL?** [Try a dropped download in your browser](https://primitivesystemsdev.github.io/examples/fastapi/resume/). The live reading changes after 1,000 rows. Can you still get the original last row? [Run the FastAPI worker](../python/postgres_reports/readings/README.md) on a disposable database.

**No database yet?** [Run the FastAPI export with Docker Compose](../python/postgres_reports/readings/compose/README.md). Stop after saving the request, restart just the API, then bring up the worker. Check whether the other account can see either part.

**Need a download after the tab closes?** [Let the signed-in owner download a CSV](../python/first_worker/README.md#download-a-saved-invoice-csv) or [save an invoice PDF](../python/first_worker/README.md#download-a-saved-invoice-pdf) after FastAPI restarts. The sample payment of 125 cents takes at least two invoices to match.

How often does a shop with 300 units run out of stock? This [test](../python/test_async_stock.py) approves one synthetic forecast in a temporary directory. It runs offline without Node.js, a server, an account or an API key.

Run it from the root of this checkout in Bash or Zsh with Python 3.11+ and SQLite.

```sh
PYTHONPATH="$PWD/python" python3 -BPS -m unittest -v \
  test_async_stock.AsyncStockTest.test_fresh_process_handoff
```

Expect one test and `OK`. The caller exits after approval. A separate process picks up the pending request. A fresh process reads the result. The test verifies 49,415 stockouts in 100,000 simulated months and a second pickup that saves nothing. It then removes the database.

To keep the result, [run each step yourself](../python/async-stock.md#try-a-local-forecast).

## Move a TypeScript function out of the request

**Already sent a request?** [Check the original](#did-my-request-save) before setup. For a new report, use Node 24.24+ on 24.x or 26.15.1+ on 26.x and private local storage that survives restarts. If yours takes minutes, [add a deadline](#run-a-15-minute-calculation).

- **Have a function?** [Try it with its imports](#try-the-report-in-your-app). Then [save a request beside your app](#save-and-finish-one-request) or, for standalone TypeScript without shared disk, [compare one answer locally](#where-should-a-90-second-report-run).
- **What if the caller exits?** [Recover a CSV after a lost reply](#recover-the-agent-skill-exchange-csv) with four sample timings and a local Node worker.
- **Have the examples checkout?** Open `examples/own-function` in a fresh copy. Review the [worker](../examples/function-worker.mjs) and [report](../examples/own-function/src/report.ts), then [try the function](#try-your-function-before-setup) or [save a request](#save-and-finish-one-request). On Node 24, `node --test examples/own-function/worker.test.mjs` runs a temporary test from the repository root.

### Start a report inside your app without cloning

How many requests took longer than 200 ms? Try the [example report](../examples/own-function/README.md) with 20 synthetic timings and check what survives a restart. A report this small can stay inline in production.

From your app package in Bash or Zsh, create a new directory. Stop on any error, including an existing directory. The `.mts` entry also works in CommonJS apps.

```sh
mkdir -m 700 ./latency-report &&
cd ./latency-report &&
printf '%s\n' '{
  "region": "São Paulo",
  "budgetMs": 200,
  "durationsMs": [260, 84, 120, 200, 58, 147, 45, 107, 2140, 65, 121, 193, 77, 169, 103, 60, 100, 135, 174, 112]
}' > sample.json &&
cat > report.mts <<'TS'
type Samples = {
  region: string;
  budgetMs: number;
  durationsMs: readonly number[];
};

export function buildReport({ region, budgetMs, durationsMs }: Samples) {
  const validMs = (ms: number) => Number.isFinite(ms) && ms >= 0;
  if (typeof region !== "string" || !region.trim() || !validMs(budgetMs) ||
      !Array.isArray(durationsMs) || !durationsMs.length || !durationsMs.every(validMs)) {
    throw new Error("Expected a region, a latency budget and at least one nonnegative duration.");
  }

  const sorted = durationsMs.toSorted((a, b) => a - b);
  return {
    region,
    requests: sorted.length,
    p95Ms: sorted[Math.ceil(95 * sorted.length / 100) - 1],
    overBudget: sorted.filter(ms => ms > budgetMs).length,
  };
}
TS
```

Stay in `latency-report/`. Record `pwd -P` so you can reopen the same folder. Use npm 11 to download First Worker and generate the worker once.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --init --from './report.mts#buildReport'
```

After setup succeeds, skip the printed `demo-1` exercise. [Check the module and save `sample-1`](#check-the-module-and-save-a-request). Expect a p95 of 260 ms and two requests over budget.

### Try your function before setup

For a self-contained report under 30 seconds, `gh first-worker try` runs it on macOS or Linux without creating `first-job/`. [Use the npm trial](#try-the-report-in-your-app) for longer reports or local imports. To try it with a coding agent, [preview the TypeScript skill](plugins.md#try-a-typescript-function-with-github-cli).

Check `gh extension list`. GitHub CLI can show a short commit ID instead of the version. For `primitivesystemsdev/gh-first-worker`, keep v1.5.0 (`2cb12b46`), v1.5.1 (`012b0c20`), v1.5.2 (`73da2fdb`), v1.6.0 (`d155df1e`) or [v1.7.0](https://github.com/primitivesystemsdev/gh-first-worker/tree/c5898314fbe5a21f2b78366edaea517e7485e34d) (`c5898314`) for the trial. Later releases including v1.12.2 (`b5b98da4`) also support it. For an older release or different source, leave it in place and [use the npm trial](#try-the-report-in-your-app).

For a new install, [review v1.37.0](https://github.com/primitivesystemsdev/gh-first-worker/tree/e17e8036a2c1b5e43f90048767ea944c71c13bcb) (`e17e8036`) first. GitHub access is required for the download.

```sh
gh extension install primitivesystemsdev/gh-first-worker --pin v1.37.0
```

Using `latency-report/` above? Substitute `'./report.mts#buildReport'` for `'./src/report.ts#buildReport'` in the trial and setup commands. If you already created `first-job/`, [check the module](#check-the-module-and-save-a-request) instead.

To check that the export exists without running the file, use `gh first-worker check './src/report.ts#buildReport'`.

**The trial runs the file with your local permissions, without a sandbox.** Read all of it first, including code outside the function. Use a writable temporary directory outside the project.

```sh
gh first-worker try './src/report.ts#buildReport' < sample.json
```

```json
{"id":"try-1","before":"pending","after":"succeeded","result":{"region":"São Paulo","requests":20,"p95Ms":260,"overBudget":2},"queue":{"pending":0,"completed":1}}
```

The worker runs a private `.mts` copy. The command removes that copy and its temporary queue before printing the result. It never resumes a saved request.

For your own function, use a self-contained `.ts` or `.mts` file and synthetic JSON. Leave out network calls, file access and other side effects. This command rejects static runtime imports. [See all limits](https://github.com/primitivesystemsdev/gh-first-worker/blob/c5898314fbe5a21f2b78366edaea517e7485e34d/README.md#try-your-function-before-setup).

| Command | Runs your code | What it leaves |
| --- | --- | --- |
| `gh first-worker try` | Yes | No worker or queue after a clean finish |
| `gh first-worker check` | No, read-only | Nothing |
| `gh first-worker init` | No | An editable worker in `first-job/` |

For a serverless host, start from a report saved in `first-job/`. A `try` run leaves no queue to stage from. If `sample-1` has already succeeded there, [stage and compare it with GitHub CLI](#stage-and-compare-with-github-cli).

### Can the function run on its own?

**Already saved a report?** Skip setup. In the app root use the npm command below without the path for `first-job/`, or replace the path with `--name v2` for `first-job-v2/`. This checks the recorded entry. Once the report succeeds, [stage the result](#take-the-finished-calculation-to-a-serverless-app) with the original ID and input.

For a new worker, if you already checked the export with GitHub CLI, go to [setup](#save-and-finish-one-request). With npm 11, check the TypeScript export before creating a queue with this command.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --check-entry './src/report.ts#buildReport'
```

Expect `Static ESM link passed` and the source digest. The check uses Node's experimental VM modules. It never runs the file, opens SQLite or uploads the source.

- **Next.js route folder?** Quote the entire path, for example `'./app/(dashboard)/reports/[id]/report.mts#buildReport'`. Use that same argument with [npm setup](#save-and-finish-one-request) for a new worker. Older releases such as 0.57.0 reject these folder names during staging.
- **CommonJS app?** Put the calculation in a new `.mts` file. Use its path, for example `./src/report.mts#buildReport`, in both `--check-entry` and `--init --from`. Leave any file used by a pending job in place.
- **Runtime import or re-export?** The [npm trial](#try-the-report-in-your-app) and [local worker](#save-and-finish-one-request) can load `./helper.ts` from your app. Keep the report local if it needs those imports. To compare it for hosting, use a fresh folder. Put both functions in one TypeScript file, check it and save a new synthetic result. Leave the original worker intact.
- **Passed?** Review the source for side effects, subprocesses, environment variables, `import()` and `require()`. Linking can't tell you whether the export is callable. Finish a request locally before you [stage a copy](#take-the-finished-calculation-to-a-serverless-app).

### Save and finish one request

**Coming from the Antigravity invoice?** To reopen it, [check the original save](../examples/antigravity/primitive-first-worker/skills/try-first-worker/SKILL.md#check-the-save) with the folder code you kept. For a new report, leave the trial folder intact and switch to your app package.

The setup below assumes `src/report.ts` exports `buildReport` and `sample.json` holds its input. Starting without those files? [Try a latency report in a new subfolder](#start-a-report-inside-your-app-without-cloning). It includes `report.mts`, sample timings and its own setup command.

**Adding a different job?** If this app already has an invoice worker, [give the new report its own VS Code tasks](../examples/own-function/editor/README.md#add-a-report-alongside-an-invoice). The original tasks still use `first-job/`. The report uses `first-job-report/` and `report-input.json`. To recover a report you already requested, run `primitive-report-confirm` in the original folder and skip setup.

If `first-job/` already contains the worker you need, skip setup. Keep its worker, queue, entry and dependencies together, and use the [commands for its version](#run-a-15-minute-calculation). A newer CLI doesn't update it.

Otherwise, save the path from `pwd -P`. Choose one setup method below. For a first trial, use synthetic input and a calculation you can safely repeat. Check the saved result before changing the app’s routes. If the server may have already accepted the work, skip this trial and use the app’s authenticated status route.

**GitHub CLI on macOS or Linux**

Check `gh extension list`. For a new worker, [review and install v1.37.0](#try-your-function-before-setup) if the extension is missing. These commands also work with v1.17.0 and v1.2.0 through v1.12.2. If you have an older extension, keep it and use npm or pnpm below for the restore check. Setup works offline after installation. For an example without npm, [save and check an invoice in VS Code](https://github.com/primitivesystemsdev/gh-first-worker/blob/5701a76f890b3eee8258caf7f1d187d234d20de0/README.md#try-a-worker-in-vs-code) or [finish it in a second terminal](https://github.com/primitivesystemsdev/gh-first-worker/blob/5701a76f890b3eee8258caf7f1d187d234d20de0/README.md#try-an-invoice-in-two-terminals).

To see whether the calculation stands alone, run the optional check from the app root.

```sh
gh first-worker check './src/report.ts#buildReport'
```

This links the export without evaluating the module or creating files. [Read the result](#can-the-function-run-on-its-own) and review the code before running it.

Once you've chosen the function, create the worker.

```sh
gh first-worker init './src/report.ts#buildReport'
```

**npm 11**

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --init --from './src/report.ts#buildReport'
```

**pnpm**

Change to the package containing `src/report.ts` and `sample.json`, for example `cd apps/web`. Check `pwd`. With pnpm 10.34.10 and 11.29.1, `dlx` rejects `--filter`. Running from the workspace root can select an unrelated file with the same name.

```sh
pnpm --config.ignore-scripts=true dlx @primitivesystemsdev/first-worker@0.71.0 --init --from './src/report.ts#buildReport'
```

### Check the module and save a request

After setup succeeds, check the entry and export in `first-job/job.json`. Review the code and dependencies. Get permission to run their top-level code in the worker environment. For a worker created before 0.15.0, [check the import manually](../examples/first-job.md#check-the-module-before-saving-a-request).

```sh
node first-job/worker.mjs check-module
```

Require `{"status":"loaded"}` and exit code 0. This checks the import and export without calling the calculation or opening the queue. [If the import fails](#what-if-the-app-loads-the-module-but-node-cant), stop here. An import inside the function can still fail during pickup.

Choose one ID. Use `sample-1` below or `demo-1` from setup. Running both saves two jobs.

```sh
node first-job/worker.mjs request sample-1 < sample.json
```

If the reply is missing, [check the original request](#did-my-request-save). Stop on an error or mismatch. Keep `sample.json` unchanged. For different input, use a new ID throughout.

After `pending`, reopen the same directory in a fresh shell. With approval and no other worker running, pick up only that request. For `succeeded`, run only the last line. Both commands need a worker generated by 0.20.0 or later. This pickup has no time limit. For a long calculation, [check which time limits your worker supports](#run-a-15-minute-calculation) before starting.

```sh
node first-job/worker.mjs work-checked sample-1 < sample.json &&
node first-job/worker.mjs result-checked sample-1 < sample.json
```

For the example report, expect a `succeeded` receipt with 64 bytes, then the saved result.

```json
{"region":"São Paulo","requests":20,"p95Ms":260,"overBudget":2}
```

**Finished `sample-1` in `latency-report/`?** A report this small can stay inline. To try it as a standalone Primitive job, [compare the saved answer locally](#compare-sample-1-locally). Keep the worker you already have and skip setup and submission.

For other reports on a serverless app, [compare this saved answer with a standalone TypeScript job](#take-the-finished-calculation-to-a-serverless-app) before choosing a host.

If the calculation throws, the request stays pending. List up to 20 waiting IDs with `node first-job/worker.mjs pending` (0.2.1+). If `more` is true, append `--after LAST_ID` with the last ID on the page (0.3.0+). You can [run a later report by ID](../examples/first-job.md) while you investigate.

**For your own function,** run the same steps from the trusted package that owns the file.

- Change the path and export name. In a CommonJS package, use a new `.mts` entry.
- Supply a small synthetic `sample.json`. The function takes one JSON value and returns plain JSON, up to 256 KiB each way.
- Return a value such as `[]` for empty input. Don't call `process.exit()`. Workers older than 0.9.0 can then exit 0 without a result.
- Use file extensions in relative imports. Node ignores `tsconfig.json` paths.
- Leave out email, payments, other side effects and subprocesses. Pickup uses your normal permissions and can repeat the calculation after a crash.
- Keep the function and its dependencies unchanged while a request is pending. Put a fix in [a new queue](#run-an-edited-or-second-function). Keep `first-job/requests.sqlite` private.

Everything here stays on your machine. Your route still calls the function directly until you change it. If your host discards local files, [compare a standalone copy with the saved answer](#take-the-finished-calculation-to-a-serverless-app). For the default 30-second job, [estimate the cost of one run](#check-the-cost-before-uploading-a-job) after a match.

#### Save an existing function’s CSV

If your function returned a CSV string, redirecting `result-checked` saves quoted JSON. [Use the text saver](../examples/first-job.md#save-a-text-result-as-a-file) if your original worker includes `save-text.mjs`. If you already tried saving, check for the file first. Workers generated with 0.47.0 or later can verify an existing file with `--check`.

Without that file, workers from 0.20.0 onward can still read a completed request. In Bash or Zsh, use the original worker directory, ID and unchanged input. For a named worker, replace `first-job/` with its exact folder. If your ID was `demo-1`, use it in place of `sample-1`. Skip setup and submission.

```sh
(
  saved=$(node first-job/worker.mjs result-checked sample-1 < sample.json) &&
  printf '%s' "$saved" | node --input-type=module -e '
    import { readFileSync, writeFileSync } from "node:fs";
    const text = JSON.parse(readFileSync(0, "utf8"));
    if (typeof text !== "string" || !text.isWellFormed()) throw Error("Expected a Unicode string");
    writeFileSync("report.csv", text, { flag: "wx", mode: 0o600 });
  '
)
```

This preserves line endings and refuses to overwrite `report.csv`. Use the file only after exit 0. Keep it out of Git. Review untrusted values as text before opening a spreadsheet. On error, [check the original request](#did-my-request-save) before doing anything else.

#### Recover the Agent Skill Exchange CSV

If the marketplace shows `report.mts < 200)` or `request report-1 /dev/null`, stop. Parts of the commands are missing. If only setup failed and you never tried to save a request, leave that folder alone and start in a different private directory.

For a fresh trial, open [Recover a Node CSV export after a lost reply](https://github.com/agentskillexchange/skills/blob/2915ae84a6967a49b18f795a1afa5debd2392e9c/skills/recover-a-node-csv-export-after-a-lost-reply/SKILL.md) on GitHub. With approval, run the First Worker 0.46.0 example in a new private folder through **Check the receipt from the caller**. You can skip **Installation**.

**Already started?** Return to the original `csv-replay` folder. Skip setup and submission.

- **0.46.0** — Run `node first-job/worker.mjs confirm report-1 --input-file sample.json`. Stop on an error, a different ID or any status other than `pending` or `succeeded`. For `pending`, follow the guide’s pickup steps.
- **0.3.0** — On Node 24.20+ (24.x), run `node first-job/worker.mjs status report-1` in the original folder. This only reads the queue. [Save the sample CSV](#optional-file-for-the-030-agent-skill-exchange-exercise) only for `report-1` with status `succeeded`. Stop on `pending`, a missing receipt or an error. This version cannot confirm the saved input.

After `succeeded` on 0.46.0, skip the save if `slow.csv` exists. [Compare it with the saved result](https://github.com/agentskillexchange/skills/blob/2915ae84a6967a49b18f795a1afa5debd2392e9c/skills/recover-a-node-csv-export-after-a-lost-reply/SKILL.md#check-the-receipt-from-the-caller) before using it. Changing `225` to `226` leaves the file at 23 bytes.

##### Optional file for the 0.3.0 Agent Skill Exchange exercise

Already finished the synthetic slow-requests exercise? In the original `csv-replay` folder on Node 24, this reads `report-1` and saves a new `slow.csv` only if every character matches the known answer. Skip setup and submission.

```sh
node --input-type=module -e '
  import { execFileSync } from "node:child_process";
  import { writeFileSync } from "node:fs";
  const raw = execFileSync(process.execPath, ["first-job/worker.mjs", "result", "report-1"]);
  const csv = JSON.parse(raw.toString("utf8"));
  if (csv !== "request,ms\n2,225\n4,335\n") throw Error("Unexpected sample result");
  writeFileSync("slow.csv", csv, { flag: "wx", mode: 0o600 });
'
```

The receipt counts 28 bytes of JSON. The file has 23 bytes, including the final newline. Use it only after exit 0. This checks the sample output alone. Version 0.3.0 cannot confirm the original input, so stop here for any other request.

### Return 202 from a Node route

**Can two shops use the same URL?** [Queue the same month for two shops](https://github.com/agentskillexchange/skills/blob/dc585f292302ba3083f4299a8f6d2fcacec153ef/skills/queue-a-node-report-for-two-shops/SKILL.md). Both open `/reports/restock/2026-11`. The server gives each shop a separate key. When only North’s report is ready, North gets 11 units and South still gets 202. [Check the saved requests](#did-souths-request-save) if either shop gets 503. The [Hono example](../examples/hono-forecast/README.md) checks the signed-in user before loading an approved revision.

On one machine with persistent disk, import `createJobHandler` from `./first-job/route.mjs`. A worker generated with 0.22.0 or later includes the [handler and types](../examples/first-job.md#let-a-web-request-start-work). If that file is missing, keep the old worker and queue. Try the [forecast walkthrough](../examples/first-worker-package/README.md#return-202-for-your-own-function) in a new folder.

[The Hono route](../examples/hono-forecast/routes.mts) shows how to check the session and load one approved revision. Your app keeps the owner, globally unique key and exact JSON bytes. Check CSRF and permission to save before accepting an empty POST. Check read access again before returning the result. Run the worker separately.

If the POST reply disappears, [use GET for the same revision](../examples/hono-forecast/README.md) from the same account. A 202 means the request is pending. A 200 contains the selected result. [See when the page learns the result](https://primitivesystemsdev.github.io/examples/accepted/). [Try five GETs with increasing delays](../examples/hono-forecast/README.md#poll-an-asynchronous-api-after-a-202) and stop early when the answer arrives. For 409 or 503, stop and check the original approval, queue and files. Don’t create another request to check the first one.

#### Did South’s request save?

In the two-shop example, `node shops.mjs read south` can return 503 both when the POST never ran and when the app can’t display a saved result. If a reply went missing, check both keys and the exact input bytes in the original `two-shop-restock` folder on the original disk. These reads don’t submit or run a job.

```sh
node shops.mjs input north | node first-job/worker.mjs confirm north-2026-11-v1
node shops.mjs input south | node first-job/worker.mjs confirm south-2026-11-v1
```

After a lost reply, `pending` or `succeeded` confirms the save. Don’t POST again. If GET still returns 503 for a completed job, check `selectResult`. For `conflict` or an error, stop and verify the original files and queue. Even a missing ID can mean you opened the wrong copy.

**Try it in a fresh demo.** Follow the two-shop setup through worker generation. Save only North with `node shops.mjs save north`. Expect 202. Reading South now prints `south 503 {"status":"unknown"}` and exits 1. Run both checks above. Expect North `pending` and South `No saved request has this ID.` with exit 1. Only in this trial, where you deliberately skipped South and still have approval, run `node shops.mjs save south` once. Expect 202, then [check each shop](https://github.com/agentskillexchange/skills/blob/dc585f292302ba3083f4299a8f6d2fcacec153ef/skills/queue-a-node-report-for-two-shops/SKILL.md#check-each-shop).

A successful `read` can still mean pending. After pickup, check both totals in the original folder.

```sh
node shops.mjs verify north && node shops.mjs verify south
```

This read-only check exits zero only when North has 11 units and South has 4. If your copy of `shops.mjs` predates `verify`, keep it and the original queue. Use `read` for each shop and check both 200 responses and totals yourself.

### What if the app loads the module but Node can't?

Suppose your app imports `@pricing/price` from `apps/reports/src/quote.ts`. A bundler may resolve the alias using `tsconfig.json`. Plain Node doesn't. If the actual file is `packages/pricing/price.ts`, the relative import from `quote.ts` is

```ts
import { price } from "../../../packages/pricing/price.ts"
```

If anything is pending, finish it with the original files before editing. Changing the entry invalidates its pin. From `apps/reports`, [create a new named worker](#run-an-edited-or-second-function) with `'./src/quote.ts#quote'` if the export is `quote`. Check that worker before saving. Keep the original queue for old IDs.

### Take the finished calculation to a serverless app

If your host discards files between requests, keep the SQLite queue on your development machine. Check whether a standalone job can reproduce one saved result before you upload code or pay for a run. You can use the npm commands below without cloning this repository.

**Did [Worker Planner](../plugins/worker-planner/README.md#choose-where-a-report-runs) or `--where` suggest `compare_hosted`?** Use a small, non-sensitive snapshot. If the function needs live data or you're unsure of the size or sensitivity, [test database pickup](#will-the-job-finish-if-the-customer-never-retries).

- **Already tried saving?** [Check the original request](#did-my-request-save) first. Use your saved ID and exact file. The npm app example uses `report-1`. The latency example uses `sample-1`. Never switch IDs to match a command.
- **Have a function but no queue?** Ask for `exampleFor: "typescript_function"` with the same facts if the planner lists it. Omit `includeExample`. You can also [check a synthetic sample](../examples/first-worker-package/README.md#will-the-hosted-trial-accept-this-sample) and [review the function](../examples/first-worker-package/README.md#try-your-function-before-choosing-a-queue) directly. Ask before downloading the CLI. Get separate approval before running the function. The temporary `try-1` can't be recovered or staged. If you need a receipt, [save a fresh result](../examples/first-worker-package/README.md#run-a-function-from-your-app) and stop at the first `report-1` result.
- **Ready to compare?** Keep the same ID and input. For a 90-second report, [allow 120 seconds and check the cost of one attempt](#try-your-90-second-report-on-primitive). For a short calculation, [use 30 seconds](../examples/first-worker-package/README.md#take-a-finished-calculation-to-a-serverless-app). Review all three staged files before comparing. Stop after the local check. Even a match can carry a [`hostedTrialIssue`](#if-a-match-shows-hostedtrialissue).

**Check the price without running a job.** If you use MCPM, `mcpm search 'background worker' --table` finds [Primitive Systems Docs](mcp-clients.md). If your client is connected, ask with sample numbers only.

> Can the job fetch data over HTTPS? Check `job_limits`, then call `estimate_job` with `{"timeoutSeconds":120,"maxAttempts":1,"attemptSeconds":[90]}`.

The job can’t call external APIs. Pass a snapshot or choose a worker with network access. For 90 seconds including launch, expect to use $0.009 of a $0.018 hold before credits and tax. The lookup itself reserves and charges nothing.

**Already matched with a 120-second timeout?** Keep the original stage and input. Skip the 30-second commands below and [continue from the match](#compare-one-hosted-answer).

**Does the calculation take 30 seconds or more?** For a 45-second report, [stage it with a longer timeout](../examples/first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds) in a fresh folder. Use that guide through the preview. If you saved `sample-1`, replace `report-1` with `sample-1` in the staging command and set `local_id=sample-1` in the [terminal guide](../examples/bring-a-job/TERMINAL.md#save-the-answer). If the calculation finishes comfortably within 30 seconds, follow the commands below.

- `--timeout-ms` limits the local worker. It doesn’t carry over to the staged job.
- `--timeout-seconds` sets the staged job’s limit. Above 30, use the same value to stage, compare and check the preview. Changing a staged file invalidates the comparison.
- `--max-credit-micro-usd` checks the estimate for one run. The longer preview requires it. This local check can’t set an account spending limit.

**Already used TanStack Intent or the HTTP demo?** [Compare the saved `route-demo-1` forecast](../examples/bring-a-job/README.md#compare-a-forecast-saved-through-http). Skip the `demo-1` exercise below.

No calculation yet? [Run the stock forecast](../examples/first-worker-package/README.md#forecast-stock-for-a-serverless-app) with `--init --forecast`. Expect 623 stockouts in 10,000 simulated months. To stage it from the folder that contains `forecast-worker/`, replace the `npx` command in the staging block with `(cd ./forecast-worker && npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --stage-job demo-1 measure "$stage" < sample.json)`. Keep the `&&` after it. For the comparison, read `./forecast-worker/sample.json`. If each block runs in a fresh shell, print `$scratch` after staging and set `scratch` and `stage` to the same paths before each later block.

**Finished the invoice example?** From the folder that contains `invoice-worker/`, [stage and compare `demo-1`](../examples/first-worker-package/README.md#compare-the-invoice-before-choosing-a-host) with the original `sample.json`. If the comparison runs in a fresh shell, return to `invoice-worker/` and restore `scratch` and `stage` first. After a match, you can [check the cost](#check-the-cost-before-uploading-a-job) in the same shell.

For your own function, start with a completed synthetic request in a trusted `first-job/` directory. If the result is in `first-job-v2/`, [use the named worker steps](#stage-and-compare-a-named-worker) instead. Both queues can hold `sample-1`, and the commands below read only `first-job/`. Run these commands from its parent. Keep the original worker, source and exact input bytes. Staging runs the worker’s read-only `confirm` command, available since 0.11.0. If you use separate state, mount the original queue first.

Use a named export from one self-contained `.ts` or `.mts` file and a [small JSON object](../examples/bring-a-job/README.md#check-the-bundle) or top-level array. An array can hold 1–1,000 values of one type, either at the top level or in a field. Use numbers, strings of 1–100 UTF-16 code units, booleans or flat records with matching field names and types. For example, every item in `{"parcels":[{"grams":350},{"grams":420}]}` needs just one numeric `grams` field. Staging doesn't support `.mjs` entries or the generated CSV worker. [Check the entry](#can-the-function-run-on-its-own) before staging. Keep calculations that need other files or packages in the app's environment. For a different request, replace `sample-1` with its ID and `measure` with an unused job name.

**Passing a list of short strings or booleans?** [Compare a warehouse pick list](../examples/bring-a-job/README.md#compare-a-warehouse-pick-list) with the CLI from this checkout or use the npm commands below with your saved request. This needs first-worker 0.43.0 or later. With [gh-first-worker v1.16.0](https://github.com/primitivesystemsdev/gh-first-worker/blob/5701a76f890b3eee8258caf7f1d187d234d20de0/README.md#compare-a-warehouse-pick-list) or later you can stage the original list offline. Use npm with older extension versions.

For the 30-second path, stage the job in Bash or Zsh with npm 11. The review copy keeps your exact source bytes in `jobs/calculation.ts` inside an ESM package. The calculation runs in the comparison step.

The hosted limit of 256 KiB includes the `{"input":…}` wrapper and the `items` field added for a top-level array. Starting in 0.15.1, `--stage-job` checks the serialized request before writing any files. If it is too large, save a smaller sample under a new ID. Keep the original bytes for the original request.

**Passing a date range?** An object field can hold a flat record, as in `{"period":{"from":"2026-11-01","to":"2026-12-01"}}`. First Worker 0.47.0 can save this input but can’t stage it. Keep your original worker. Use the npm commands below with the saved ID and unchanged file. Skip setup and submission.

If your installed gh-first-worker supports your input, [stage and compare with GitHub CLI](#stage-and-compare-with-github-cli) instead.

#### Compare sample-1 locally

Use the ID you saved. Replace `sample-1` below with `report-1` if that was your request. For the [latency report](#start-a-report-inside-your-app-without-cloning), stay in the original `latency-report/` with `first-job/`, `report.mts` and `sample.json`. Use Bash or Zsh and npm 11 with permission to download First Worker. The first command checks the input and the export saved in `first-job/job.json` against the completed request. It makes a copy for review without rerunning the report. Leave `report.mts` where it is.

```sh
umask 077
scratch=$(mktemp -d "${TMPDIR:-/tmp}/bring-job.XXXXXXXX") &&
stage="$scratch/review" &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --stage-job sample-1 measure "$stage" < sample.json &&
cat "$stage/jobs/"*
```

**Stop on any error. Read all three files.** Check for secrets, network calls and file access. The next command runs the staged calculation with your normal permissions. Continue in the same terminal only if you trust all of it.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --compare-job "$stage" < sample.json
```

For the default name, expect `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. If you chose a different name, require that exact `job` instead. Stop on any error or [`hostedTrialIssue`](#if-a-match-shows-hostedtrialissue). This comparison stops at 30 seconds. If you hit that limit, skip the preview. [Stage it again with a longer limit](../examples/first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds) in a fresh path. To stay within 30 seconds, finish a smaller synthetic input locally under a new ID, then stage that request.

For the latency report, a match means the staged code reproduced the saved answer locally. Nothing was uploaded. Stop here or [check the cost of one attempt](#check-the-cost-before-uploading-a-job) with this stage. Keep `sample-1` as the local ID.

#### If a match shows hostedTrialIssue

With first-worker 0.71.0 or [gh-first-worker v1.17.0](https://github.com/primitivesystemsdev/gh-first-worker/releases/tag/v1.17.0), a match still exits 0. If the JSON includes `hostedTrialIssue`, stop before building or uploading.

- For `null-result`, return a value such as `{ found: false }`.
- For `artifact-reference`, rename an ordinary top-level `artifactId` label to `sourceId`. Keep real files out of this trial.

Keep the saved job. Make the change in [a worker with an unused name](#run-an-edited-or-second-function), then [compare a fresh sample](#stage-and-compare-a-named-worker).

#### Stage and compare with GitHub CLI

**Lost the staging reply?** [Check the existing directory](#did-github-cli-finish-staging) before running anything from it.

These commands use the 30-second default. For a 45-second report, [choose a longer timeout before staging](#take-the-finished-calculation-to-a-serverless-app).

Use macOS or Linux with gh-first-worker [v1.6.0](https://github.com/primitivesystemsdev/gh-first-worker/blob/d155df1eab39871637c40c7fc1c470c2c4e9fbb5/README.md#try-a-finished-report-as-a-primitive-job), [v1.7.0](https://github.com/primitivesystemsdev/gh-first-worker/blob/c5898314fbe5a21f2b78366edaea517e7485e34d/README.md#try-a-finished-report-as-a-primitive-job) or later. Start after `sample-1` succeeds. By default staging reads `first-job/`. For `first-job-v2/` on v1.8.0 or later, add `--name v2` immediately after `"$stage"` on the `stage` line only. For a named worker on older versions, [use the npm steps](#stage-and-compare-a-named-worker).

Your working directory needs the original worker and `sample.json` with the exact bytes you saved. The worker must be one you trust and include `confirm`. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x, and check the [source and input limits](#take-the-finished-calculation-to-a-serverless-app) first.

```sh
gh first-worker --help
```

Look for `stage`, `compare` and `check-preview`. If they're missing, leave your version in place and use the npm commands above. For a new install, [review v1.37.0](#try-your-function-before-setup). Keep the printed temporary path private so you can check the same copy after an interruption.

Staging runs your worker's `confirm` command. Comparing runs the calculation. Both run locally with your permissions, without a sandbox. No Primitive account or npm download is needed for these two steps. Start in Bash or Zsh.

```sh
umask 077
scratch=$(mktemp -d "${TMPDIR:-/tmp}/bring-job.XXXXXXXX") &&
stage="$scratch/review" &&
printf '%s\n' "$scratch" &&
gh first-worker stage sample-1 measure "$stage" < sample.json &&
cat "$stage/package.json" "$stage/comparison.json" "$stage/jobs/"*
```

##### Compare the staged job

**Stop and read every file.** If you trust the code, compare it in the same terminal.

```sh
gh first-worker compare "$stage" < sample.json
```

Expect `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. Stop on any error or [`hostedTrialIssue`](#if-a-match-shows-hostedtrialissue). With older versions, check the saved answer for those cases yourself. Keep this terminal open and leave the staged files unchanged for the cost check below. That step still needs the standalone CLI and an npm download for the builder.

#### Did GitHub CLI finish staging?

Wait for staging to stop. From the original trusted app, use the private folder printed before the interruption. If you closed the terminal, set `scratch` to that exact path and run `stage="${scratch:?}/review"`. Stop if you can’t identify it or `gh first-worker --help` lacks `check-stage`.

With [v1.37.0](https://github.com/primitivesystemsdev/gh-first-worker/blob/e17e8036a2c1b5e43f90048767ea944c71c13bcb/README.md#did-staging-finish), change only `stage` to `check-stage` in the original command. Keep the ID, job name, input bytes and any `--name` and `--timeout-seconds` options.

```sh
gh first-worker check-stage sample-1 measure "${stage:?}" < sample.json
```

This runs the original worker’s `confirm` and checks all five files without running the copy. Stop on any error or mismatch. A match can’t tell you who created the files or whether imports work. Read the files. If you trust them, run only the [compare command](#compare-the-staged-job).

### Check the cost before uploading a job

These commands use the 30-second default. For a 120-second match, [continue with your existing stage](../examples/bring-a-job/TERMINAL.md#start-with-the-local-match).

Stay in the same terminal. Use Node 24.24+ on 24.x, npm 11 and the [verified CLI 0.2.0](https://primitivesystems.dev/docs/install) installed in a separate project. Replace the example CLI path below. The npm command downloads the builder and its platform binary. Review those packages before you proceed. Validation and the dry run build locally.

Use the job name from the comparison. For example, if `sample-1` matched as `latency`, both commands need `jobs/latency.ts`. The block reads that path from the staged name and refuses to replace saved previews. If both previews already exist for this match, skip to the limit check.

```sh
cli=/absolute/path/to/cli-project/node_modules/.bin/primitivectl
(
  set -C
  unset CDPATH
  test -x "$cli" && test "${stage:?}" = "${scratch:?}/review" || exit 1
  entry=$(node --input-type=module -e '
    import { readFileSync } from "node:fs";
    const { name } = JSON.parse(readFileSync(process.argv[1], "utf8"));
    if (typeof name !== "string" || !/^[a-z][a-z0-9-]{0,30}$/.test(name) || name === "calculation") process.exit(1);
    console.log("jobs/" + name + ".ts");
  ' "$stage/comparison.json") || exit 1
  test -f "$stage/$entry" || exit 1
  npm install --prefix "$stage" --workspaces=false --ignore-scripts --include=optional --no-save --package-lock=false esbuild@0.28.2 &&
  (cd "$stage" && "$cli" validate "$entry" --json) > "$scratch/validate.json" &&
  (cd "$stage" && "$cli" deploy --dry-run "$entry" --json) > "$scratch/preview.json"
)
```

Stop on any error. Keep the stage and the two JSON files together and private. To check the reservation for one run, choose a limit in microdollars. This example sets it to one US cent.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --check-preview "$stage" "$scratch/validate.json" "$scratch/preview.json" --max-credit-micro-usd 10000
```

With gh-first-worker v1.6.0 or later, you can replace that npm command with this one after validation and the dry run succeed. It makes the same checks offline without running the report.

```sh
gh first-worker check-preview "$stage" "$scratch/validate.json" "$scratch/preview.json" --max-credit-micro-usd 10000
```

In our [stock forecast](../examples/first-worker-package/README.md#forecast-stock-for-a-serverless-app) test the preview reserved 9,000 microdollars. A limit of `9000` passed. Changing just the limit to `8999` stopped the check. Use the estimate from your files. A failed check can also mean a changed file, price revision or reservation. Read the message before changing the limit.

The [bundle check](../examples/bring-a-job/README.md#check-the-bundle) expects the original 30-second job with one attempt. The two saved estimates must agree on a 90-second reservation and show no added cost to deploy. The check reads local records. It cannot check a live balance, enforce a spending limit on the service or authorize an upload.

### Try your 90-second report on Primitive

Run the same report twice on your development machine. Save your function’s answer, then check that the reviewed Primitive job reproduces it. No account, upload or credit needed.

**Resuming?** After any submission attempt, [read the original records](../examples/bring-a-job/TERMINAL.md#read-the-original-records) only. Lost the upload reply? [Check deployment history and the active version](../examples/bring-a-job/TERMINAL.md#check-an-interrupted-upload). Already matched locally at 120 seconds? [Keep that stage](#compare-one-hosted-answer). Tried staging? [Check the existing copy](#check-the-existing-stage). Tried saving? Skip setup and use `confirm` below.

Use a named export from one `.ts` or `.mts` file without runtime imports, network, database or file access. Prepare a [synthetic `sample.json`](../examples/bring-a-job/README.md#input-and-result-limits) your function accepts. Keep the wrapped input within 256 KiB and the non-null inline JSON answer within 64 KiB.

**Check the sample and export.** Start in your app package on private persistent disk. Use Bash or Zsh on macOS or Linux, Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. Get approval for downloads. Set `entry` to your function. Keep the path quoted, especially in Next.js route folders. These checks run no app code and create no queue.

```sh
entry='./src/report.mts#buildReport'
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --check-stage-input < sample.json &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --check-entry "$entry"
```

Stop unless both exit 0 with `"ok":true` and [`Static ESM link passed`](#can-the-function-run-on-its-own). Keep lists unchanged even for `"inputEnvelope":"items"`. If a millisecond timestamp [exceeds the input limits](../examples/first-worker-package/README.md#will-the-hosted-trial-accept-this-sample), try an ISO string only if the function accepts it. Changed a saved sample? Use a new file and ID.

**Save one answer.** Stop if `first-job/` exists. With approval, create it in this shell. Skip the printed `demo-1` example.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --init --from "${entry:?}"
```

Review `first-job/job.json` and your source for `import()`, `require()` and side effects. Get approval to load the module. This runs top-level code with your permissions.

```sh
node first-job/worker.mjs check-module
```

Only after `{"status":"loaded"}` and exit 0, save once with approval.

```sh
node first-job/worker.mjs request report-1 < sample.json
```

**Check the save**, even after a lost reply. Never resubmit to check. Keep the original trusted worker, disk, ID and exact input bytes. Replace `first-job/`, `report-1` and `sample.json` throughout if different.

```sh
node first-job/worker.mjs confirm report-1 < sample.json
```

Check the ID and `status`. [Stop on error, wrong ID, missing status or `conflict`](#did-my-request-save), even at exit 0. For `succeeded`, skip to `result-checked`. For `pending`, run with your permissions only after approval and with no active worker.

```sh
node first-job/worker.mjs work-checked report-1 --timeout-ms 120000 < sample.json
```

After an error, timeout or lost reply, return to `confirm`. Once you see `succeeded`, check the saved answer against what you expect.

```sh
node first-job/worker.mjs result-checked report-1 < sample.json
```

**Stage the job.** Stop on error or an unexpected answer. For `first-job-v2/`, insert `--name v2` before `--timeout-seconds` when staging and checking. Use a private persistent directory outside Git and synced storage in place of `$HOME` if needed. Keep the printed path. If staging may have started, skip this block.

```sh
umask 077
local_id=report-1
scratch=$(mktemp -d "${HOME:?}/measure.XXXXXXXX") &&
printf 'Keep this scratch directory: %s\n' "$scratch" &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --stage-job "${local_id:?}" measure "$scratch/review" --timeout-seconds 120 < sample.json
```

#### Check the existing stage

Already matched locally? [Keep that result](#compare-one-hosted-answer). Already built? Keep the build and check the original records. This file check works only before building.

Stay in the app package. After an interruption, wait for staging to stop. Restore `scratch` to the printed path and `local_id` to the original ID (`report-1` here, `demo-1` in the [printed steps](#where-should-a-90-second-report-run)). Stop if unsure. Keep any `--name v2` and the original input file. This check runs no staged code.

```sh
stage= &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --check-stage "${local_id:?}" measure "${scratch:?}/review" --timeout-seconds 120 < sample.json &&
cat "$scratch/review/jobs/"* &&
stage="$scratch/review"
```

**Stop unless all five files match and `from` names the right worker.** Matching contents alone can’t identify the request. Read all three job files. Check for 120 seconds and one attempt. Get separate approval to run the reviewed copy with your permissions in this shell.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --compare-job "${stage:?}" --timeout-seconds 120 < sample.json
```

Expect `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. Stop on any error or [`hostedTrialIssue`](#if-a-match-shows-hostedtrialissue). A match verifies one answer locally. Nothing was uploaded. You can stop here.

#### Compare one hosted answer

Require `matchesSavedResult: true` at 120 seconds and no `hostedTrialIssue`. Keep the same shell, stage and input. If you need the offline estimate, run only the **build** block in the [120-second guide](../examples/first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds). At `usage-usd-1`, one attempt reserves 180 seconds, or $0.018. This sets no spending cap.

Stop here unless you want a paid run. [Get the terminal helper and save the answer](../examples/bring-a-job/TERMINAL.md#get-the-terminal-helper) before signing in. Set `worker`, `local_id` and `input_file` to the originals. Use a [development project with TypeScript deployments enabled](#check-a-development-project-before-uploading) and workspace credit. Get approval to deploy, then separate approval to send the input and spend credit.

After any submission attempt, [read the same run](../examples/bring-a-job/TERMINAL.md#read-the-original-records). Only `matched` confirms the answer. Never resubmit to check.

### Decide whether to move this calculation

**Already tried to submit?** Wait for the writer to stop. Set `records` to the original private folder and [check the approved review digest](../examples/first-worker-package/README.md#recover-a-saved-run-id-after-a-lost-reply) using First Worker 0.71.0 with `--expect-review`. Stop on mismatch. Older `gh first-worker inspect-trial "$records"` commands check the folder alone. An accepted receipt confirms only a private run ID. [Read the original records](../examples/bring-a-job/TERMINAL.md#read-the-original-records) and require `matched` to verify the answer.

A match covers this input on your machine. A hosted job starts with a new request and never reads your SQLite queue. Before uploading anything, [simulate a lost reply with your saved answer](../examples/bring-a-job/README.md#rehearse-a-lost-reply-offline) or [test the server-side handoff](../examples/bring-a-job/README.md#did-the-deployed-calculation-match) with simulated responses first. Before you [connect the app](../examples/bring-a-job/README.md#connect-the-app), check four things.

- The staged job defaults to 30 seconds and one attempt. The local worker accepts up to 256 KiB each way. Staging checks that the saved result fits in 64 KiB of UTF-8 JSON. For a hosted run, keep the request including its `input` wrapper within 256 KiB. For longer work, use a development project and [stage again with `--timeout-seconds`](../examples/first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds), up to [one hour per attempt](#choose-where-the-job-runs).
- The parser and schema come from one sample. Tighten both for your real inputs. Test valid and invalid inputs and validate again after editing.
- A hosted job can’t call an API or query your database. Read the data in your app and send only the fields the calculation needs. If the local input is a top-level array, the hosted job takes it as `items`. The invoice becomes `{"items":[50,75,125]}` and the function still receives `[50,75,125]`.
- Get approval to upload the code and set the active version. Ask separately before sending input or spending workspace credit on [one development run from the terminal](../examples/bring-a-job/TERMINAL.md).

#### Check a development project before uploading

The local match and [cost check](#check-the-cost-before-uploading-a-job) need no account. You can stop there. For one hosted run, review [pricing](https://primitivesystems.dev/pricing) and [limits](https://primitivesystems.dev/limits) first.

1. Use your verified account or [sign up](https://primitivesystems.dev/signup) and verify your email. In the [console](https://primitivesystems.dev/console), create or select an empty project and choose **development**. A **Saved trial** is read-only.
2. Only the workspace owner can open **Settings**. Under **Projects**, look for “TypeScript deployments enabled for this workspace.” Adding credit won’t unlock a CSV-only workspace. Check that the project is active and enough credit is available. Copy **Workspace ID** at the top and **Project ID** under **Projects**.
3. Keep the original stage. Skip the quickstart’s report starter. The [terminal guide](../examples/bring-a-job/TERMINAL.md#check-the-destination-before-you-deploy) uses a separate `read,deploy` CLI grant. The first offline preview can pass with no destination. Before uploading, [check the fresh development preview](../examples/first-worker-package/README.md#check-which-project-would-receive-the-job) with npm first-worker 0.71.0 or gh-first-worker v1.12.2. Pass `--development-project` last, after the credit limit.
4. Only after approval to spend credit, have the owner choose **Read and run** under **Settings → API keys → Key permissions** in development and select **Issue key**. Sign in again if prompted. Use **Read only** to check the result. Keep keys out of chat, logs and client code.

To write the adapter yourself, [compare the same function with an SDK job](../examples/own-function/README.md#compare-the-same-report-with-the-typescript-sdk). Check its parser, cancellation and output locally, then verify the bundle before deciding whether to deploy it.

### Did my request save?

**Restoring a local queue?** Stop the app and workers first. If a `-journal`, `-wal` or `-shm` file remains without its `requests.sqlite` or `first-export.sqlite`, keep the files together and find the original queue or a consistent backup. New workers from first-worker 0.42.1 on npm or gh-first-worker v1.15.0 stop in this case. Older copies stay unchanged. An empty folder can still start a new queue.

To check only, use `confirm` on a function or invoice worker generated by 0.11.0 or later. It never submits a request or runs your function. Check the original path with `pwd -P` and verify the original disk. Two queues can have the same ID and input.

Use the saved ID and original file. The raw bytes must match, including whitespace and the final newline. Pick one command and run it alone.

Run this from the app package. For a named worker, use its original directory instead of `first-job/`.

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

For confirmation alone, finish here. On 0.20.0+, skip straight to the checked commands for [your function](#save-and-finish-one-request) or [the invoice](#save-an-invoice-request). With approval, `work-checked` runs one matching pending job. `result-checked` prints only a matching completed result. Neither submits work. Stop on failure. After an interruption, confirm again.

Check the original `first-job/requests.sqlite` or the volume mounted at `first-job/state/` with `--separate-state`. Restore the original queue and code if needed. Never prepare a new queue to recover an ID. A match covers only one request.

From Node, authorize the caller and use `const reply = await readJobStatusChecked(id, bytes)` from `./first-job/client.mjs`. Continue only if `reply.ok` is true. Here a conflict is `{ ok: false, outcome: "conflict" }`. Stop on that or `unknown`. [See the complete check](../examples/first-worker-package/README.md#did-my-request-save).

Does your app already store the approved input? [Check a report after the browser closes](../examples/own-function/README.md#when-the-input-already-lives-on-your-server). The GET handler looks up the original bytes on the server and checks access again before showing the result.

A newer CLI leaves existing workers unchanged. If the generated guide lacks `work-checked`, keep the original worker, queue and instructions. Before 0.11.0 there is no `confirm`. Repeating a request can create work. Don't use it as a check.

### Queue it from your server

A function worker created with 0.3.0 or later includes `first-job/client.mjs`. After `sample-1` succeeds, replay it in Bash or Zsh from the same directory. This submits work if the request is missing.

```sh
node --input-type=module <<'JS'
import { readFile } from "node:fs/promises";
import { requestJob, readJobStatus } from "./first-job/client.mjs";

const id = "sample-1";
const saved = await requestJob(id, await readFile("sample.json"));
if (!saved.ok) throw Error(saved.outcome);
const current = await readJobStatus(id);
if (!current.ok) throw Error(current.outcome);
if (current.receipt.status !== "succeeded") throw Error(current.receipt.status);
console.log(JSON.stringify(current.receipt));
JS
```

Expect the same `succeeded` receipt with 64 bytes. The client never runs the calculation. [Try the HTTP handler](../examples/own-function/README.md#serve-a-report-from-a-node-app) to queue the same report for two users and download each result separately.

In your server, authorize the caller and save the owner, a stable ID and the original JSON bytes. Pass that ID and those bytes to `requestJob`. Keep the server and worker on the same machine. `not_started` means the arguments were rejected. On `unknown`, stop and [check the original ID and bytes](#did-my-request-save) with `readJobStatusChecked`. A newer CLI leaves an existing worker unchanged.

With the [HTTP handler](../examples/own-function/README.md#lost-the-save-reply), send the original bytes to `POST /reports/:id/confirm` as the same user. Only 200 confirms a save. Stop on 409 (conflict) or 503 (unknown). An older handler may return 404. Repeating the original POST can create work.

### Keep the worker running beside your app

Start one worker alongside the app. For a function worker generated by first-worker 0.5.0 or later, run this from the app directory.

```sh
node first-job/worker.mjs serve --timeout-ms 120000
```

It checks for new requests on its own and waits up to ten seconds between empty checks. Stop it with Ctrl-C before trying `work-next` by hand. If a call fails or times out, the worker exits. Check `node first-job/worker.mjs pending` and the saved status before you run it again. The oldest request goes first.

On a Linux VPS, use a [systemd user service](../examples/own-function/systemd/README.md). If your app already uses PM2, [run the worker with PM2](../examples/own-function/pm2/README.md) instead. Keep the app and worker on the same private disk. Give each queue one worker.

In your app, look up the request ID for the signed-in user. Read a finished report with the receipt from that queue. After `sample-1` succeeds, run this in Bash or Zsh from the directory that contains `first-job/`. Expect the same JSON as the `result` command above.

```sh
node --input-type=module <<'JS'
import { readJobStatus, readJobResult } from "./first-job/client.mjs";
const current = await readJobStatus("sample-1");
if (!current.ok) throw Error(current.outcome);
if (current.receipt.status !== "succeeded") throw Error(current.receipt.status);
const saved = await readJobResult(current.receipt);
if (!saved.ok) throw Error(saved.outcome);
console.log(JSON.stringify(saved.value));
JS
```

### Run a 15-minute calculation

[Save the request](#queue-it-from-your-server) and return 202 once the save is confirmed. The worker can finish after the gateway stops waiting.

These steps run one saved request, `report-1`, with a 20-minute limit. Use macOS or Linux and a worker generated by **0.21.0 or later**. For an existing queue, [check its version](#older-workers) first.

Use a trusted, repeatable calculation. Return a JSON value. Avoid console output, side effects and subprocesses. It runs in a child process with an empty environment and your local permissions.

Work from the app directory. Replace `report-1` and `sample.json` with the original ID and unchanged file in every command. For a named queue, replace `first-job` too.

1. Stop every worker on this queue and wait for them and their children to exit. Then confirm the request.

   ```sh
   node first-job/worker.mjs confirm report-1 < sample.json
   ```

2. Read the JSON `status`. Exit code 0 alone doesn't mean a match.

   - For `pending`, continue only if this calculation is approved to run now.
   - For `succeeded`, skip to step 4.
   - For `conflict`, stop even though the exit code is 0. The input or job definition differs.
   - On any error, stop and [check the original queue](#did-my-request-save).

3. Run only that request. The command checks the original input again before starting.

   ```sh
   node first-job/worker.mjs work-checked report-1 --timeout-ms 1200000 < sample.json
   ```

   The limit includes child startup. The maximum is one hour. Older pending requests keep their place.

4. After `succeeded`, read the result.

   ```sh
   node first-job/worker.mjs result-checked report-1 < sample.json
   ```

**Timeout, lost reply or Ctrl-C?** The result may already be saved. Go back to step 1 with the same ID and file. Ctrl-C lets the child finish within its limit. Killing the parent can leave the child running, so check that both have stopped. Retry only if `confirm` then says `pending`. The calculation starts from the beginning.

#### Older workers

Updating the CLI leaves existing workers unchanged. Finish their requests with the original worker and queue. Follow steps 1 and 2, then use the row for the version that generated the worker.

| Version | Pickup | Input checked at pickup | Time limit | Read the result |
| --- | --- | --- | --- | --- |
| 0.20.0 | `work-checked report-1 < sample.json` | Yes | No | `result-checked report-1 < sample.json` |
| 0.17.0–0.19.x | `work-next --id report-1 --timeout-ms 1200000` | No, ID only | Yes | `result report-1` |
| 0.11.0–0.16.x | `work-next --id report-1` | No, ID only | No | `result report-1` |
| Before 0.11.0 | Stop. There is no `confirm`. Follow the worker's own guide. For the completed [0.3.0 Exchange sample](#optional-file-for-the-030-agent-skill-exchange-exercise), you can save the CSV. | | | |

Put `node first-job/worker.mjs` before each command. On 0.20.0, `work-checked` rejects `--timeout-ms` without running the job. If you require both an input check at pickup and a time limit, stop here. An ID-only pickup cannot enforce both.

#### Run the whole queue

If the worker supports `serve` and every request can run, [start the loop](#keep-the-worker-running-beside-your-app) with `serve --timeout-ms 1200000`. It takes the oldest pending job first and processes new arrivals too.

If the app can't share persistent disk with a worker, [check where the worker can run](#where-will-the-worker-run).

### Run an edited or second function

Keep the original code and dependencies until the queue is empty. A job pins the entry file. An imported helper can still change its answer while a request waits. For a new local queue, [check one rule before each pickup](../examples/bring-a-job/README.md#check-a-helper-at-pickup). The example pauses a report if a helper starts counting requests at the exact time limit as late.

Use the commands below for a new job on persistent disk. If the original worker uses `--separate-state`, [give the next version a new volume](../examples/first-worker-package/README.md#keep-the-queue-on-a-docker-volume). Append `--separate-state` after `--name v2` and stop after setup. Mount the new volume at `first-job-v2/state/` and prepare it once before the first request. Keep the original volume for old IDs.

If `first-job-v2` exists, choose an unused label and change it on every line. Stop if setup fails. After editing `buildReport`, create a separate worker from the same directory in Bash or Zsh. For a second function, put it in its own file and change the path, export and sample below. Adding it to `report.ts` changes the entry that `first-job` checks.

With pnpm, stay in the app package and replace `npx --workspaces=false --ignore-scripts --yes` on the first line with `pnpm --config.ignore-scripts=true dlx`.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --init --from './src/report.ts#buildReport' --name v2
```

Review the new entry and dependencies. With permission to run their top-level code, check the new worker.

```sh
node first-job-v2/worker.mjs check-module
```

Stop unless the command exits 0 and prints `{"status":"loaded"}`. Get permission to run the calculation before continuing.

```sh
node first-job-v2/worker.mjs request sample-1 < sample.json &&
node first-job-v2/worker.mjs work-checked sample-1 < sample.json &&
node first-job-v2/worker.mjs result-checked sample-1 < sample.json
```

Expect `pending`, `succeeded` and the new result. If pickup fails and you fix the entry file, use another new label. Considering a serverless host? [Stage and compare this result](#stage-and-compare-a-named-worker) first.

For new requests, change your server's import to `./first-job-v2/client.mjs`. Each directory has its own IDs, so `sample-1` here is separate work. Keep `first-job/` where it is and read its earlier requests there.

If you edited the entry while `first-job` had pending requests, set the edit aside and restore the exact earlier file and dependencies. Run `node first-job/worker.mjs work-next` for each pending request. Stop and inspect any failure. Once the old queue is idle, put the edit back before using `first-job-v2` again.

After an edit, a `first-job` created with 0.4.0 or later rejects new IDs with `No new request saved`. Its `requestJob` returns `unknown`. With 0.11.0 or later, use `confirm` with the original ID and bytes to look for a saved request. It compares the recorded job definition in `job.json`. It can still match after an entry file edit. Restore the original code before pickup. A worker older than 0.4.0 may save the request and fail at `work-next`.

#### Stage and compare a named worker

Start after `sample-1` succeeds in `first-job-v2/`. Use Bash or Zsh with npm 11 in the directory that contains it. Keep the original `sample.json` bytes and any separate state volume in place. Check the [source and input limits](#take-the-finished-calculation-to-a-serverless-app). For 30 seconds or more, [set a longer timeout](../examples/first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds).

Use the label from setup. **Without `--name v2`, staging reads `first-job/`**, which can hold the same ID and input with a different answer. Use CLI 0.30.0 or later to select a named worker.

```sh
umask 077
scratch=$(mktemp -d "${TMPDIR:-/tmp}/bring-job.XXXXXXXX") &&
stage="$scratch/review" &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --stage-job sample-1 measure "$stage" --name v2 < sample.json &&
cat "$stage/jobs/"*
```

Look for `from first-job-v2/` in the first line of output. Stop on any error or another directory name. **Read all three files.** Check that `jobs/calculation.ts` in the new folder matches the function you meant to use. Staging copies the code without running the calculation. The next command runs it with your permissions. Continue in the same terminal only if you trust it.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --compare-job "$stage" < sample.json
```

Expect `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. Stop on any error or [`hostedTrialIssue`](#if-a-match-shows-hostedtrialissue). `--compare-job` rejects `--name`. It checks the result digest that staging saved from `first-job-v2/`, so it can't switch queues.

Both steps run on your machine. Nothing is uploaded or deployed. You can [check the build and cost](../examples/first-worker-package/README.md#check-a-30-second-job-locally) in the same terminal, then [decide whether to move the calculation](#decide-whether-to-move-this-calculation). Uploading code and paying for a run need separate approvals.

## Start a new Node.js project on GitHub

Open the [Node background worker template](https://github.com/primitivesystemsdev/node-background-worker) and choose **Use this template → Create a new repository**. Clone your copy. These steps were checked on [`525a9a06`](https://github.com/primitivesystemsdev/node-background-worker/tree/525a9a060545210f167651e5d3e15d797a813588) with Node 24.24+ on 24.x and SQLite. There are no dependencies to install.

Use Bash or Zsh on macOS or Linux. From the project root, run `node --test first-export/worker.test.mjs`. Request November once. If you already tried, even if the reply was lost, skip to the next block in the original checkout.

```sh
node first-export/app.mjs request november 2026-11
```

Close the terminal. Return to the same project root with no other worker running. `work-checked` checks the saved month before pickup or replay. If the file already exists, this block only verifies it.

On an older checkout, run `node first-export/worker.mjs --help` first. If it omits `work-checked`, [follow the older copy instructions](https://github.com/primitivesystemsdev/node-background-worker#recover-an-export-after-a-lost-reply) instead.

```sh
(
  if [ ! -e first-export/november.csv ] && [ ! -L first-export/november.csv ]; then
    node first-export/app.mjs status november 2026-11 || exit 1
    node first-export/app.mjs work-checked november 2026-11 || exit 1
    node first-export/app.mjs save november 2026-11 november.csv || exit 1
  fi
  node first-export/app.mjs save --check november 2026-11 november.csv
)
```

Open `first-export/november.csv` only after you see `verified`, 100,000 rows and 2,377,880 bytes. On any error, keep the queue and file intact and [check the original request](https://github.com/primitivesystemsdev/node-background-worker#what-happens-if-a-reply-goes-missing).

For a replay in VS Code, use **Tasks: Run Task → Worker: Run November and check replay**. It targets November by ID and leaves other requests alone.

## Add a local worker to an existing app with shadcn

If your host has only temporary disk, [test the approval and status routes offline](https://github.com/primitivesystemsdev/typescript-sdk/blob/c22b05664f05a2ffd958d964f638c59f6b566eea/skills/serverless-worker-routes/SKILL.md#3-run-the-fixture). Simulate two approvals and a lost reply before you connect a service.

For a Next.js 16 App Router project with sign-in and PostgreSQL, [preview the 18 files shadcn would add](https://github.com/primitivesystemsdev/typescript-sdk/blob/c22b05664f05a2ffd958d964f638c59f6b566eea/examples/forecast/next.md#add-the-example). The owner can review the price, approve once and reopen the same forecast by ID.

- If you approved a stock forecast in AI SDK Chat, [check the saved decision](shadcn.md#recover-an-ai-sdk-chat-decision) before setting up another worker.
- For a team using shadcn MCP, [compare the eight items](shadcn.md#search-github-without-changing-the-project) or [preview a PostgreSQL worker](shadcn.md#search-before-installing). The direct installs below work without adding a registry.
- For a Node HTTP handler and a background job, [install the report worker](../examples/own-function/README.md#install-the-report-in-an-existing-app). Run the sample from your app root and check the 64-byte download. If your app already has a reports endpoint, [bind the next calculation to a separate path](../examples/own-function/INSTALL.md#add-a-second-job-without-replacing-the-first).
- For a CSV export and a 100,000-row retry check, follow the steps below.

**Already installed?** Skip setup. If you may have sent a request, return to the original app root with the same database. Run only the check for that request. Stop on any error or if you’re unsure which request you sent.

- **TypeScript report demo** — Run `node report-worker/report-demo.mjs confirm` with the original `report-worker/sample.json` bytes. The temporary `check-approved.mjs` test leaves no request here. For your own app, [check the handler you used](../examples/own-function/README.md#install-the-report-in-an-existing-app).
- **CSV demo** — After `first-export/demo.mjs`, including `--request-only`, run `node first-export/app.mjs status demo-november 2026-11`. If it’s still pending and you’re ready to run the export, use `node first-export/demo.mjs --finish`.
- **CSV requested with `app.mjs`** — [Check the saved export](#finish-the-saved-export) with your original ID and month. The example uses `weekly`.

For a fresh install, review the [registry item](https://github.com/primitivesystemsdev/node-background-worker/blob/525a9a060545210f167651e5d3e15d797a813588/registry.json), [demo](https://github.com/primitivesystemsdev/node-background-worker/blob/525a9a060545210f167651e5d3e15d797a813588/first-export/demo.mjs) and [app helper](https://github.com/primitivesystemsdev/node-background-worker/blob/525a9a060545210f167651e5d3e15d797a813588/first-export/app.mjs). From an npm app root with shadcn configured and `tsconfig.json` or `jsconfig.json`, use Bash or Zsh with Node 24.24+ on 24.x and npm 11.

```sh
test ! -e first-export.sqlite && test ! -L first-export.sqlite &&
mkdir -m 700 first-export &&
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add primitivesystemsdev/node-background-worker/first-export#525a9a060545210f167651e5d3e15d797a813588 --yes &&
node first-export/demo.mjs
```

Keep both checks. If the app already has a database or a directory with those names, stop and inspect it. Shadcn copies seven files without adding dependencies, app scripts or a nested package. The demo checks a 100,000-row CSV offline. Keep `first-export/first-export.sqlite` private.

For a restart, replace the last line with `node first-export/demo.mjs --request-only`. After `pending`, run `node first-export/demo.mjs --finish` from a new terminal in the app root. Expect `succeeded` and 2,377,880 bytes. A retry returns the same receipt.

For a new request, use a fresh ID in the app root. Skip this step if you may already have requested the export.

```sh
node first-export/app.mjs request weekly 2026-11
```

### Finish the saved export

After closing the terminal or losing a reply, return to the same app root. Use the original ID and month throughout. Stop on any error.

```sh
node first-export/app.mjs status weekly 2026-11
```

**Older install?** If `node first-export/worker.mjs --help` omits `work-checked` (including `7c1dfe0b`), skip the block below. For a matching `pending` request with no active worker, use `node first-export/app.mjs work weekly`. After success, use `node first-export/app.mjs save weekly 2026-11 weekly.csv` only for a new file. For an existing file, compare its byte count and SHA-256 with the saved receipt.

With the current install and no other worker running, finish or replay just this request. On macOS or Linux with local hard link support, this saves a new file or checks the existing one.

```sh
(
  if [ ! -e first-export/weekly.csv ] && [ ! -L first-export/weekly.csv ]; then
    node first-export/app.mjs work-checked weekly 2026-11 || exit 1
    node first-export/app.mjs save weekly 2026-11 weekly.csv || exit 1
  fi
  node first-export/app.mjs save --check weekly 2026-11 weekly.csv
)
```

Expect `verified`, 100,000 rows and 2,377,880 bytes for `first-export/weekly.csv`. Keep any mismatched file intact.

If the status looks wrong, check for a second database. Running `worker.mjs` directly from the app root can create an unignored `first-export.sqlite` there. The helper stops if it sees that file.

In a trusted local Node.js or Next.js app, import `requestCsv` and `csvStatus` from [the helper](https://github.com/primitivesystemsdev/node-background-worker/blob/525a9a060545210f167651e5d3e15d797a813588/first-export/app.mjs). Return HTTP 202 for a pending receipt. Keep the worker in a separate process on the same persistent disk. For multiple users, [check who owns the request before serving it](https://github.com/primitivesystemsdev/nextjs-background-jobs).

## What if the request is a file upload or a webhook?

Pick an ID that survives the next attempt. Keep it separate from the check that a caller can see the result.

- **An Excel workbook** can change under the same filename. [Reconcile orders and deliveries](../examples/workbook-receipts/README.md) from the saved bytes in a separate process. Use trusted files up to 180 KiB. Keep the original bytes for retries.
- **A CSV import into SQLite** needs a separate receipt for the database write. [Stop after validation](../examples/csv-import-worker/README.md) or [resume a large file after 500 records](../examples/csv-import-worker/stream/README.md). A worker can finish while the app still has rows to save.
- **A CSV upload** can arrive with a different filename or multipart boundary. The [Fastify route](../examples/fastify-report/README.md#upload-a-csv-from-a-form) hashes the file bytes and scopes the job to the signed-in owner. Try a second upload with a new filename. You should get the same report.
- **A paid order webhook** can lose the acknowledgement after the save. [Check one delivery ID against the original body](../examples/paid-order-retry/README.md#inspect-your-own-delivery) without printing the order or resubmitting it.
- **A completed GitHub Actions job** already has a delivery ID. The [webhook receiver](../examples/workflow-job-report/README.md) saves the step timings and exits. Drop its reply, run the worker and read the slowest step before redelivering the event.

The upload and webhook examples use a local queue. To pick up their later requests automatically while a terminal stays open, run the [foreground worker](../examples/own-function/README.md#keep-a-worker-running-in-a-terminal) beside the generated directory.

## Queue a report from a React Router action

[Create a React Router 8 app](../examples/react-router-worker/README.md) that suggests text colors for a palette. A single contrast check fits a normal request. Finding the nearest replacement across many pairs takes more work.

With the sample palette, queue a report and bookmark its URL. Stop the dev server, run `npm run work` once and restart the app. The bookmark should show 22 proposed changes. Submit the same palette from the original browser. With no other work waiting, the next worker should return `idle`.

Using Epic Stack? [Pick a stock level](https://primitivesystemsdev.github.io/examples/stock/) and try the local worker with the downloaded calculation. In the [full app](https://github.com/primitivesystemsdev/epic-stack-with-primitive/blob/1f20cf6b0897892623cc7aa2791b94a9e1c6dd5f/README.md#try-it-locally), stop the dev server after saving the request. Finish the job in another process and sign back in to see the result.

## Run a monthly export in Solid 2

[Review the template in our fork](https://github.com/primitivesystemsdev/templates/tree/34c78357d8407b1ba05752ef53b03aeabf210e5d/solid-v2/with-background-job). You can use this revision while [the upstream proposal](https://github.com/solidjs/templates/pull/375) is under review. Use Node 24.24+ on 24.x and pnpm 10.14.0 in a directory where you can create a new app.

```sh
mkdir monthly-report && cd monthly-report &&
pnpm dlx degit@3.10.1 'primitivesystemsdev/templates/solid-v2/with-background-job#34c78357d8407b1ba05752ef53b03aeabf210e5d' . &&
pnpm install --frozen-lockfile --ignore-scripts &&
pnpm setup:worker &&
pnpm dev
```

1. Open the local URL. Choose November 2026, click **Save or check** and close the tab while the export is pending.
2. In another terminal in `monthly-report`, run `pnpm worker`. It saves the file in SQLite and exits. Run it again to see `idle`.
3. Reopen the app in the same browser session. Pick November again and click **Save or check**. **Download CSV** returns 100,000 rows plus a header, 2,377,880 bytes in all.

Both processes need the same writable directory. The example uses synthetic data and a temporary browser cookie. In a shared app, use the signed-in account and report version to identify the request. Check access again when serving the file.

## Run the worker from Nx Console

If the export finished but Nx still says `pending`, check whether the status target is cached. The database changes even when every source file stays the same.

[Install the four Nx targets](https://github.com/primitivesystemsdev/node-background-worker/blob/6f9cca447b60e1b676f5c4e626ceb58ef790f10a/nx/README.md) from a trusted workspace root. Check for an existing project, directory or SQLite queue before installing. Run `csv-request`, `csv-status`, `csv-finish` and `csv-status` in that order. The last status changes to `succeeded`. [Each target runs with caching off](https://github.com/primitivesystemsdev/node-background-worker/blob/6f9cca447b60e1b676f5c4e626ceb58ef790f10a/nx/first-export.json) so the result reflects the local SQLite file.

## Keep a worker you can edit

**Returning to an old or restored folder?** Skip setup. Running `--init` can't recover a request, and a new folder starts an empty queue. Stop the app and workers, then [check the original request](#save-a-csv-from-an-older-starter) before running `worker.mjs`.

**Node without npm?** If you already requested November in the ZIP project and haven't restored it from a backup, start at step 2 of `FIRST-WORKER.md` in the original folder. For a new export on macOS or Linux, [download the ZIP and SHA256SUMS](https://github.com/primitivesystemsdev/node-background-worker/releases/tag/first-worker-v1.0.0) and [check the ZIP before extracting it](https://github.com/primitivesystemsdev/node-background-worker/blob/first-worker-v1.0.0/devcontainer-download/README.md#check-and-open-the-project). From `first-worker/`, follow the five terminal steps in `FIRST-WORKER.md`. Once you verify 100,000 rows, skip the npm setup and [return the saved CSV from Node](#return-a-saved-csv-from-node).

Queue two reports, close the terminal and finish November while October stays pending. Start in a private app directory with no `first-export` entry. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. Read the [worker](../examples/first-export/worker.mjs) and [tests](../examples/first-export/worker.test.mjs) before running it.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --init &&
cd ./first-export &&
pwd -P &&
node --test --test-name-pattern=work-checked worker.test.mjs &&
node worker.mjs request october 2026-10 &&
node worker.mjs request november 2026-11
```

The installer prints a separate example for one report. Use the two requests above for this walkthrough. Once both say `pending`, close the terminal. Reopen the directory printed by `pwd -P` and run `node worker.mjs status november`. Check for `november`, `2026-11` and `pending`. On macOS or Linux with local hard link support, finish that request and save its CSV.

```sh
node worker.mjs work-checked november 2026-11 &&
node worker.mjs status november &&
node worker.mjs status october &&
node save-csv.mjs november 2026-11 november.csv
```

November should say `succeeded` and October `pending`. Expect `"status":"saved"` with 100,000 rows and 2,377,880 bytes. The save command never replaces an existing file.

**Lost the reply?** If you restored the folder or `node worker.mjs --help` lacks `work-checked`, [follow the older starter steps](#save-a-csv-from-an-older-starter) instead. Otherwise run `node worker.mjs status november` in the same directory. Stop on an error or a different ID or month. If still `pending` with no worker running, repeat `node worker.mjs work-checked november 2026-11`. It checks the month again before pickup or replay. Once `succeeded`, [compare the file with the saved report](../examples/first-export/README.md#did-the-file-save).

```sh
node save-csv.mjs --check november 2026-11 november.csv
```

Expect `"status":"verified"` with the same row and byte counts. Every byte matches the report saved for that ID and month, though this can't tell you who created the file. The check only reads and never runs a job.

- **Missing file.** Run `node save-csv.mjs november 2026-11 november.csv` to save it.
- **Mismatched file.** Leave it alone and save under an unused name such as `november-2.csv`.
- **Any other error.** Stop and check the directory, ID and month. Keep the original database with any `-journal`, `-wal` or `-shm` files and don't submit the request again.

The `--workspaces=false` flag keeps npm in the directory you chose. If your app uses npm or pnpm workspaces, choose a destination outside their package patterns. A matching `first-export/package.json` can make the starter a workspace member on the next install. Run the Node commands directly to leave the parent lockfile alone.

Plain `--init` creates a new `first-export` directory with the worker, CSV saver, tests, optional TypeScript job, private package manifest, README, license and Git ignore file. It refuses an existing destination. The SQLite worker uses Node alone. The optional [TypeScript version](../examples/first-export/README.md#try-the-same-export-as-a-typescript-job) uses the public SDK. If you already ran that job, [compare its selected file with the local export](../examples/first-export/README.md#verify-a-saved-run-against-the-local-csv).

**Changed the worker?** [Compare the November CSV with the TypeScript job offline](../examples/first-export/COMPARE.md). The 0.1.1 starter includes the command.

`node worker.mjs work-next` [takes the oldest pending request](../examples/first-export/README.md#find-a-request-after-the-app-stops). Here it would start October. Don't use it to recover a lost reply. [Save a copy and adapt the calculation](../examples/first-export/README.md) before wiring it into your app.

[Check the November total in Python](#check-the-november-total-in-python) without saving another file. [Return this CSV from a private Node API](#return-a-saved-csv-from-node) using the same queue. Expect 202 for October and 200 for November.

If you save the CSV with a shell redirect, a second `>` can truncate a good file before the job lookup fails. Use `save-csv.mjs` instead. To check a saved file again later, [compare it with its receipt using Python](verify-a-job-output.md). Only have the downloaded sample? [Check every row with Node](verify-a-job-output.md#check-a-download-on-another-machine).

Prefer GitHub? With Git installed, use `npm exec --workspaces=false --ignore-scripts --yes --package=github:primitivesystemsdev/examples#2f4894b5440a258f2326d7d0bb197a72e580633b -- primitive-first-worker --init` for the same starter from source.

Creating a TanStack Start app? [Include the SQLite worker and a read-only status page](../examples/tanstack-worker/README.md). You can test the export before installing app dependencies.

Using Pi? [Load the extension for one session](../examples/pi-first-export/README.md#use-the-pinned-git-extension), then choose `/first-job` from the slash menu to save one input for your function. After reopening Pi, [check the original save](../examples/pi-first-export/README.md#check-the-save-after-reopening-pi) with `/check-first-job`. Run the worker from a fresh terminal only if the request matches and is pending. Choose `/first-export` for the full CSV example with a retry.

### Check the November total in Python

Say the order ledger shows 49,796,904 cents. Does the finished export add up to that? Use Python 3.11+ on macOS or Linux with the [local worker above](#keep-a-worker-you-can-edit). If you already have an export, keep its original directory. Skip setup and pickup.

**Using First Worker 0.1.1 from [Claude Code Templates](https://github.com/davila7/claude-code-templates/blob/d109afee5ee0dd14e17cc3dbd2465531246349d7/cli-tool/components/skills/development/first-node-csv-worker/source.json)?** It came without `save-csv.mjs`. [Read that export from a separate folder](#check-the-original-claude-code-templates-export).

If your private `first-export/` directory already has a trusted `save-csv.mjs` and `node save-csv.mjs --help` lists `--stdout`, read and copy [month_end_total.py](../python/month_end_total.py) beside it.

```sh
python3 -I month_end_total.py november 2026-11 49796904
```

Expect `rows=100000 total_cents=49796904` and exit 0. Try 49796905 instead. The check fails and prints no total on stdout. If the worker's reply went missing, repeat the check with the original amount. It never picks up a job or opens a downloaded CSV. To see whether the request is still pending, run `node worker.mjs status november` in that directory. For an older or restored folder, [use the read-only check](#save-a-csv-from-an-older-starter) instead.

Node checks the saved month, size and SHA-256 before sending any CSV. Python waits for Node to exit successfully. It then checks the unedited starter’s header, account, month and all 100,000 row numbers in order. Both processes hold the CSV in memory. For your own export, adapt those checks and get the expected cents independently. A matching total alone can't tell you that every order is correct.

#### Check the original Claude Code Templates export

Leave the original `first-export/` in place. If you restored it, [check the request](#save-a-csv-from-an-older-starter) first. Use Node 24.24+ on 24.x. In a separate new private folder, review and save the raw [Python checker](../python/month_end_total.py) and [Node reader](https://github.com/primitivesystemsdev/examples/blob/f744523d1db1275dd0eb3f794079d0a5ca63330e/examples/first-export/save-csv.mjs). The checker uses the reader beside it. Only the database comes from `--export-dir`.

Start in the parent of the original `first-export/`. In Bash or Zsh, set `tools` to the absolute path of the separate folder. This example uses `$HOME/november-total`. On Linux you can replace `shasum -a 256` with `sha256sum`.

```sh
tools="$HOME/november-total"
export_dir="$(pwd -P)/first-export"
(cd "$tools" && printf '%s  save-csv.mjs\n' 9bc6206e99d184aa1b37e648d70579fecb3a55d1b6c10eebd66ca94e250006a5 | shasum -a 256 -c -) &&
  python3 -I "$tools/month_end_total.py" --export-dir "$export_dir" november 2026-11 49796904
```

Expect `rows=100000 total_cents=49796904` for the unedited November sample. On any error, stop. [Check the original receipt](#save-a-csv-from-an-older-starter) before deciding whether work remains. This check never runs the worker or writes a CSV.

### Return a saved CSV from Node

A private, single-user app on the same machine can return the CSV straight from SQLite. This also works with First Worker 0.1.1 from [Claude Code Templates](https://www.aitmpl.com/component/skills/development/first-node-csv-worker) on Node 24.24+ within 24.x.

In the original `first-export/`, run `node worker.mjs status november` with your ID. For an older or restored folder, including 0.1.1, [use the read-only check](#save-a-csv-from-an-older-starter) instead. Stop on error or if the ID or month differs. Keep the worker and database in place. Skip setup and submission.

Start in the parent of `first-export/`. The `first-worker-v1.0.0.zip` project already includes the exact helper. Keep it in place. If the path is unused, review and copy only [`app.mjs`](https://github.com/primitivesystemsdev/node-background-worker/blob/c90529d5a4b48528779fc831159ea71896944efc/first-export/app.mjs) to `first-export/app.mjs` with permission. Stop if a different file is there.

In Bash or Zsh, test the approved ID and month without printing the CSV or opening a port.

```sh
node --input-type=module -e '
import { csvResponse } from "./first-export/app.mjs";
const response = await csvResponse("november", { month: "2026-11" });
console.log(response.status, response.headers.get("content-type"));
if (response.status !== 200) process.exitCode = 1;
'
```

Expect `200 text/csv; charset=utf-8` after the byte count and SHA-256 match the receipt. A pending request returns 202. Check the same request later and don't start a worker based on 202 alone. A different month returns 409. The command exits with 1 in both cases. Stop on 409 or an error and check the original request.

In a GET handler, check access first and [return the response](https://github.com/primitivesystemsdev/node-background-worker/blob/c90529d5a4b48528779fc831159ea71896944efc/README.md#return-the-csv-from-a-node-app) using the ID and month from your saved approval. Calling `csvResponse(id)` alone skips the month check. The helper buffers the CSV and limits worker output to 4 MiB.

### Save a CSV from an older starter

Keep the original `first-export/` directory. The CSV and receipt live in its `first-export.sqlite`. Workers generated before 0.50.0 can report `pending` when a restored row still holds CSV data but has lost its digest. Running `work` then overwrites that data, so check the row before using `worker.mjs`.

Stop the app and all workers. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. From the original directory, run **one** of these checks with the original ID and month. Both are read-only and never load your worker.

**With npm 11.** Get approval to download the package. If 0.91.0 is already in the npm cache, add `--offline` after `npx`.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.91.0 --check-csv november 2026-11
```

**With a trusted checkout of this repository.** This works offline without npm. Review [`check-csv.mjs`](../examples/first-export/check-csv.mjs) and set its absolute path. It comes with the checkout, so don't expect it in your starter folder.

```sh
CHECK_CSV="/absolute/path/to/checkout/examples/first-export/check-csv.mjs"
node "$CHECK_CSV" november 2026-11
```

If you can't run either check, stop. A missing helper or npm cache entry tells you nothing about the export. Trust a status only when the command exits 0.

- **`{"status":"succeeded"}`** means the saved CSV matches its byte count and SHA-256 for that month. It doesn't recount rows. The report is ready to save.
- **`{"status":"pending"}`** means all four result fields are empty. A restore that lost all four looks the same, and so does a job that is still running. If you restored the folder or don't know its history, stop even though the check passed. Otherwise, only with approval and no active worker, run `node worker.mjs work-checked november 2026-11`. If `node worker.mjs --help` lacks that command, stop before pickup. Older workers can’t bind the month to that command. After pickup, repeat the read-only check.
- **Any error** means stop. The check refuses `-journal`, `-wal` and `-shm` files and any database in WAL mode. Keep all the files together and don't delete or convert them to make it pass. If a worker was still writing, let it exit and check again. Otherwise find the original directory or a consistent backup. Don’t resubmit or run the worker to repair missing data.

Avoid `work-next` here because it can start a different pending export. To read the result in your app instead of writing a file, [test the Node response](#return-a-saved-csv-from-node).

After `succeeded`, you can save the file on macOS or Linux without replacing the worker. Keep the directory private on a local disk that supports hard links. We checked the save helper with databases from 0.1.1 on Node 24.24 and from 0.26.0 on Node 24.24 and 26.15.1.

**Offline with a checkout?** Review its [`save-csv.mjs`](../examples/first-export/save-csv.mjs), set `SAVE_CSV` to that absolute path and skip the download and SHA-256 check below.

Otherwise, with approval to download, review [the helper at the pinned commit](https://github.com/primitivesystemsdev/examples/blob/142bd781a0a63cb0473603da29e69fce3744612c/examples/first-export/save-csv.mjs). Save the raw file outside the project. Set `SAVE_CSV` to its absolute path in Bash or Zsh. On Linux you can use `sha256sum` if `shasum` is unavailable.

```sh
SAVE_CSV="$HOME/Downloads/save-csv.mjs"
shasum -a 256 "$SAVE_CSV"
```

Continue only if the SHA-256 is `260d48395c54dad18bdb9af0a5cb3aaa03ecf5861a7fcfdabea6cd1bee27128c`.

**Did my file save?** Return to the original database directory. In a new terminal, set `SAVE_CSV` again and verify it if you downloaded it. Set `CSV_FILE` to the exact name you chose. For a first save, choose a new name here ending in `.csv` (up to 128 characters total). Start with a letter or digit and use only ASCII letters, digits, dots, underscores and hyphens.

```sh
CSV_FILE=ledger-2026-11.csv
node "$SAVE_CSV" --check november 2026-11 "$CSV_FILE"
```

- `"status":"verified"` means every byte matches. Use the file named in the receipt. This check never runs a job.
- If the file differs or a redirect left it empty, leave it alone. Set `CSV_FILE=ledger-2026-11-v2.csv` or another unused name and repeat the `node` check.
- Only if the **output file does not exist**, run the save command below. Stop on any other error.

```sh
node "$SAVE_CSV" november 2026-11 "$CSV_FILE"
```

Expect `"status":"saved"`. This checks the saved month, byte count and SHA-256 before writing. If the reply goes missing, check the same filename again.

An interrupted save can leave private CSV data in `.save-csv-*.tmp`. Keep those files out of Git. The 0.1.1 starter doesn’t ignore them.

## Would a worker thread be enough?

From the examples repository root, use [the same CSV calculation](../examples/first-export/preview.mjs) twice. The first run stays on the main thread. The second starts a worker thread, waits for it to load and sends back the whole CSV. Neither run saves a request or calls a service.

```sh
node examples/first-export/preview.mjs 100000
node --test examples/first-export/preview.test.mjs
```

First compare `rows`, `bytes` and `sha256`. Both runs should produce 100,000 data rows and 2,377,880 bytes with the same digest.

Then compare `timerWaitMs`. This is how long the main thread took to answer a 1 ms timer scheduled just before the calculation. A shorter wait can matter to another customer using the app, even if the file takes longer to build. The timer can fire before the CSV comes back. Check `startupMs` and `roundTripMs` as well to see what starting a thread and returning the file cost. Repeat the test under typical load.

If keeping the app responsive is enough, a thread may solve the problem. If you already promised the customer a file, [stop the app after it accepts the request](../examples/first-export/stop-after-save.mjs).

```sh
node examples/first-export/stop-after-save.mjs
```

The app hands one request to a thread and saves another in SQLite. The thread confirms it still has its request. Then the app exits on purpose with code 42 before either export starts. A fresh process can only find the saved request. It finishes that export and checks every byte. The demo uses its own temporary directory and removes it when it finishes.

Already using a pool? [Try the same packing report with and without a saved request](../examples/piscina-report/README.md). Two Piscina threads can check 3,628,800 parcel orders. With the request saved in SQLite, you can close the terminal before the calculation starts and pick it up later on the same machine.

## Will the job finish if the customer never retries?

**Already sent a request or lost the reply?** Skip setup and submission. Keep the original worker, database and account. For a query, [confirm the same ID and input](../examples/postgres-report/README.md#check-the-request). For the monthly orders sample, [confirm the ID and month](../examples/postgres-worker/route.md).

**Must a PDF still match an approved statement?** Save the account, revision and ordered pages before returning `202`. [Try an app and worker that share only PostgreSQL](../examples/statement-pdf/shared/README.md) or [use a private disk on one host](../examples/statement-pdf/postgres/README.md). Check the original link after a correction. Revoking access to one page should block the whole file.

**New slow query on a shared PostgreSQL primary?** [Try the overdue bills worker without a query file](#preview-a-live-query) or [run your query in a separate process](../examples/postgres-report/README.md#use-your-own-tables).

**Trying the sample orders?** If the app and worker can reach the same database, [create a month-end report with npm](../examples/first-worker-package/README.md#start-a-postgresql-worker). The two route tests run before you install the driver. Then [try the report in a disposable database](../examples/postgres-worker/README.md). Stop the app before running the worker. Look for two exceptions in November’s five orders.

Pause the worker, submit an export and close the client after the server accepts it. A new worker should find the pending job on its own. Repeating the request first can recreate a missing job and make the test pass.

Without a checkout, [queue two CSV exports and recover one by ID and month](#keep-a-worker-you-can-edit). To test automatic pickup from the root of this checkout, try the [SQLite worker](../examples/first-export/worker.mjs) with Node 24.24+ on 24.x. It needs no packages or network access.

```sh
node --test examples/verify-pickup.test.mjs
```

Expect four passing tests. Each command runs in a separate process against a temporary SQLite database. The [first check](../examples/verify-pickup.mjs) reads the saved bytes before retrying. The three controls prove the check catches a lost request, a wrong file and extra work queued by a retry.

To test your own worker, adapt the [four functions](../examples/verify-pickup.test.mjs) in a disposable test project. Use a fresh store, synthetic input and a known result digest. Let the submitting process exit before pickup. Give the worker the store location and leave it to discover the job ID. For an HTTP API, save the original status URL and read it before repeating the POST.

This checks the final file and number of saved results. Two processes could still repeat the calculation. Test external effects such as sending email separately.

For a first NestJS controller, [save a stock report and check it after the app exits](../examples/nest-report/README.md). The GET checks the same plan and revision without queuing a second job.

You can also [finish one approved invoice from a standalone command](../examples/invoice-nest/README.md). It checks the original request, runs just that ID and closes the app even if the calculation fails.

Using Croner? [Recover both 1 a.m. reports after a worker restart](../examples/hourly-reports/README.md). Each report has its own UTC end time, even when the same hour appears twice on the clock.

### Did my node-cron task save the request?

SQLite can save a request before `execute()` rejects. `executeTimeout` limits the caller's wait. Use a stable ID per account and reporting period. Give each queue one worker because `noOverlap` covers only one task in one process.

**Following [node-cron #654](https://github.com/node-cron/node-cron/pull/654)?** The pinned example has no `npm run handoff`. Its `npm test` removes the temporary queue. If you kept a worker, check it on the original disk.

The manual demo asks you to repeat `request` after reopening the terminal. That can **create** a missing job. And `status october` can find a job for different input. To check the original request without submitting anything, stop the scheduler and worker first. Use your trusted local queue and the exact file you sent, including its final newline.

Review [check-original.mjs](../examples/invoice-node-cron/check-original.mjs) and save the raw file to Downloads. It needs Node 24.24+ on 24.x or 26.15.1+ on 26.x and no packages. Use just the command for your example.

For the manual 0.8.1 demo, run this in the original `billing-demo/invoice-worker` folder.

```sh
node "$HOME/Downloads/check-original.mjs" october './report.mts#buildReport' sample.json
```

For the 0.9.0 function in the linked guide, run this from your app. Use your saved ID, original function and input file.

```sh
node "$HOME/Downloads/check-original.mjs" report-1 './src/report.ts#buildReport' sample.json
```

The check opens `first-job/requests.sqlite` read-only. It matches the ID, input bytes, job definition and entry file without importing your code. It can't check dependencies or tell whether another process is still running. Keep the files unchanged. For your own function, replace `october` below with your saved ID.

- For `pending`, review the function and its imports before running `node first-job/worker.mjs work-next --id october`. These versions have no time limit. Check the same ID again after pickup.
- For `succeeded`, skip pickup. Add `--result` before the ID in the same check command. This reads the total only if the original input, job and result digest still match. The old worker’s `result` command takes only an ID.
- On any error, stop. Check the original files and queue. Neither version supports `confirm`. Don't retry `request` as a check.

For the completed October demo, expect `{"count":3,"total":250}`.

```sh
node "$HOME/Downloads/check-original.mjs" --result october './report.mts#buildReport' sample.json
```

**Did `serve` stop after 30 seconds?** Pause scheduled pickups. On macOS or Linux with a worker generated by 0.21.0 or later, [follow steps 1–4 for one saved request](#run-a-15-minute-calculation). Start at step 1 with the original worker, ID and unchanged input. For a 90-second report, use `--timeout-ms 120000` in step 3. Run that step only for an approved `pending` request with no other worker active.

**Starting fresh?** [Recover two invoices after both calls reject](../examples/invoice-node-cron/README.md). Complete the setup in the current example before running `npm run handoff`. The optional scheduled pickup allows five seconds for a small sum.

## See what happens when the worker stops

[Rewind to the crash](https://primitivesystemsdev.github.io/examples/retry/) and run both retries in your browser. Download one CSV and check its hash. To count the actual SQLite records, run the check below.

With Node 24.24+ on the 24.x line, run this from the examples checkout. It needs no packages, network or account.

```sh
node examples/check.mjs
```

The [worker](../examples/worker-crash.mjs) commits a CSV to SQLite and exits with code 42 before acknowledging the write. The retry exits with code 0. [The check](../examples/check.mjs) repeats the experiment with a different request ID on retry.

| Request ID on retry | Saved records | Rows per CSV |
| --- | ---: | ---: |
| Same | 1 | 100,000 |
| Changed | 2 | 100,000 |

Both experiments print the same file hash. Counting records catches the duplicate. This is a local crash after commit. The next step tests the web request.

## Pick an app

- **Next.js** — [Run the private CSV app](nextjs.md#try-the-private-csv-app-locally). Recover the receipt after a restart and check that another owner cannot download the file.
- **Chat SDK for Slack** — [Check a staffing report after the bot restarts](../examples/chat-sdk-worker/README.md). The person who requested it can check from a different channel using the plan name.
- **Slack Bolt for Python** — [Run a slash command after the bot stops](../python/slack_stock/README.md). Ask for progress with a fresh command from the same workspace and user.
- **Streamlit** — [Queue a forecast and stop the app](../python/README.md#can-a-streamlit-forecast-finish-after-the-tab-closes). A new tab can read the answer after a separate worker finishes.
- **marimo** — [Run a saved forecast after closing the notebook](../python/marimo_stock/README.md). Reopening it or moving a slider doesn't approve another calculation.
- **Social cards** — [Render wide and square WebPs with Takumi](../examples/event-cards/README.md). Save one event, close the terminal and finish both images from the same input.
- **Node.js PDF reports** — [Queue a 50-page statement in Next.js](../examples/statement-pdf/next/README.md#try-one-statement). On one persistent host, return 202 and use the same URL to download the file after a restart.
- **Python PDF reports** — [Generate a PDF with ReportLab after FastAPI stops](../python/forecast_pdf/README.md). Recover the same bytes even if the worker exits before confirming the save.
- **FastAPI** — [Run a local worker in a second terminal](../python/first_worker/README.md#try-it-from-github-with-uv). Stop FastAPI before the calculation starts and reopen the same status URL after it finishes. [Compare an in-process callback](../python/first_worker/README.md#can-fastapi-backgroundtasks-pick-up-the-job) that runs after HTTP 202. [Lose the reply and reopen SQLite](../python/README.md#reproduce-the-lost-reply-offline). Run `python3 -B python/test_forecasts.py` on Python 3.11+ with SQLite. Two identical requests produce one accepted operation. [Poll after HTTP 202](../python/README.md#how-do-i-poll-after-fastapi-returns-202) without submitting again.
- **Hono** — [Start a capacity report](../hono/README.md#try-it-locally). At 70 requests a minute the simulation reports 1,036 overloaded days and a peak backlog of 281.
- **SvelteKit** — [Submit a saved plan from a form](../sveltekit/README.md). See how a second tab gets a conflict and the original tab can still recover its plan.

These exercises simulate the hosted service. The Node apps download dependencies during setup. The Python command uses the standard library.

Building a Solara dashboard? [Reopen a forecast after a server restart](../python/README.md#how-can-a-solara-app-resume-a-forecast-after-a-restart). The offline demo loses the first reply, recovers the saved request and checks a simulated result without starting a second forecast.

If you maintain an internal developer portal, [offer the CSV exercise in Backstage](../examples/backstage/README.md). Let a teammate choose whether the worker should stop before or after saving the file.

## Choose where the job runs

Use a worker you already operate if it meets the delivery deadline. Keep jobs that need network access, a live database or native binaries on a [runtime that supports them](compare.md).

A [Primitive Systems job](https://primitivesystems.dev/docs) can run a bounded TypeScript calculation after your web process stops. Read the source data in the app. Send at most 256 KiB of non-sensitive JSON, use pure JavaScript dependencies and allow for a [one-hour limit per attempt](https://primitivesystems.dev/limits). Verify authorization again when someone requests the result.

Using Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11 in Bash or Zsh, check the original JSON bytes before a parser can round this synthetic ID.

```sh
printf '%s' '{"orderId":9007199254740993}' | npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --check-input
```

Expect exit 1. If your schema accepts string IDs, quote the digits and try again. Exit 0 reports byte counts. From a checkout, pipe the same input to `node examples/first-worker.mjs --check-input`. This command uses the [job input checker](check-job-input.md) and also flags integers outside JavaScript's safe range, even if they round-trip. It accepts one synthetic value on stdin and never saves or submits it.

[Check the earliest delivery deadline](plugins.md#can-one-worker-finish-in-time) before choosing a worker. If you lost a submission reply, look up the saved request first. Repeat the same target, input and key only when starting the job late would still be safe.

To see a real hosted run without deploying a job, review the [optional `--run-free-sample` command and its cleanup steps](hosted-export.md#try-the-export-without-cloning-the-repo). It sends fixed synthetic data and uses shared trial capacity. Get approval before running it. For your own report, [compare the same TypeScript calculation and check its estimate](#try-your-90-second-report-on-primitive).
