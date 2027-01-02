# Try a worker before changing your app

Can a second process finish a job after the first one exits? [Run the Python forecast](#try-a-python-worker) or [save an invoice with Node](#start-without-a-function). To see what happens when the reply goes missing, [try a temporary queue](#recover-a-lost-reply-with-github-cli).

Already sent a request? Skip the demos. [Check the original job](first-worker.md#did-my-request-save) or [confirm the invoice over HTTP](#recover-a-lost-http-reply).

## Try a Python worker

From the root of a reviewed checkout, run this [offline forecast](../python/test_async_stock.py) in Bash or Zsh with Python 3.11+ and SQLite. It uses the standard library and starts no server.

```sh
PYTHONPATH="$PWD/python" python3 -BPS -m unittest -v \
  test_async_stock.AsyncStockTest.test_fresh_process_handoff
```

Expect one test and `OK`. The caller exits after approval. A worker in another process saves the result. The test checks for 49,415 stockouts in 100,000 simulated months, verifies that a second pickup saves nothing and removes the temporary database.

To keep the result, [run the steps by hand](../python/async-stock.md#try-a-local-forecast). In FastAPI, [add the router behind your sign-in](../python/first_worker/README.md#add-a-worker-to-an-existing-fastapi-app) and [test a lost 202](../python/first_worker/README.md#test-a-lost-202). Check that another account can’t read the result.

<details>
<summary>Python without a checkout, uploads and downloads</summary>

- [Download a timesheet worker](../python/first_worker/README.md#run-a-batch-without-http). Approve in one shell, finish in another and edit only a fresh copy.
- Compare BackgroundTasks [in your browser](https://primitivesystemsdev.github.io/examples/fastapi/), [with GitHub CLI](../worker-pilot/fastapi/README.md#compare-backgroundtasks-with-a-saved-request) or [by stopping Uvicorn](../worker-pilot/fastapi/README.md#run-it-without-cloning). Both local tests require macOS or Linux and stop only their own processes.
- [Check a CSV upload](../python/first_worker/README.md#check-an-invoice-upload-before-queuing-it). A valid last row can hide a missing invoice.
- [Resume a PostgreSQL download](https://primitivesystemsdev.github.io/examples/fastapi/resume/) after the underlying rows change. On a [disposable database](../python/postgres_reports/readings/README.md) or with [Docker Compose](../python/postgres_reports/readings/compose/README.md), restart just the API before starting the worker. Check access to both parts as another owner.
- After restart, let the signed-in owner download a [CSV](../python/first_worker/README.md#download-a-saved-invoice-csv) or [PDF](../python/first_worker/README.md#download-a-saved-invoice-pdf).

</details>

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

## Start without a function

Try one TypeScript job with SQLite on macOS or Linux. No checkout, account or server needed. The worker adds three amounts in cents so you can check the answer by hand. Keep a sum this small inline in a real app.

Already have `invoice-worker/`? [Check the original](first-worker.md#did-my-request-save) and skip setup. Otherwise, start in an empty private folder on persistent disk. Use Bash or Zsh, Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. With approval to download the CLI and write files, run once.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.93.0 --init --example &&
pwd -P
```

Stop on failure. Record the parent path. Keep the `./invoice-worker/` prefix throughout. A bare `first-job/` could use a different queue. Choose the steps below or the [HTTP test](#recover-a-lost-http-reply). Skip the commands printed by setup.

### Save an invoice request

Already tried saving? Skip to `confirm` below. For a new request, review `report.mts`, `first-job/job.json` and `sample.json` in `invoice-worker/`. Expect `[50, 75, 125]`. Leave every byte unchanged, including the newline. Keep other workers stopped. From the parent directory, with permission, save once.

```sh
node ./invoice-worker/first-job/worker.mjs request demo-1 < ./invoice-worker/sample.json
```

Expect `pending`. Stop on failure. Close the terminal. Even after a lost reply, reopen the same parent folder and verify `pwd -P` and the disk. Run this read-only check alone.

```sh
node ./invoice-worker/first-job/worker.mjs confirm demo-1 < ./invoice-worker/sample.json
```

Read [the JSON status](first-worker.md#did-my-request-save). Stop on an error, missing or wrong ID, missing status or `conflict` even at exit 0. For confirmation alone, stop here. For `succeeded`, skip pickup.

Only for `pending`, with approval and no active worker, give the calculation one minute including startup. It runs with your permissions.

```sh
node ./invoice-worker/first-job/worker.mjs work-checked demo-1 --timeout-ms 60000 < ./invoice-worker/sample.json
```

Expect `succeeded` and 23 bytes. On error, timeout or lost reply, run `confirm` again. A pending job may still be running. Wait for it to stop before considering a retry. Never resubmit to check. Only after `succeeded`, read the saved answer.

```sh
node ./invoice-worker/first-job/worker.mjs result-checked demo-1 < ./invoice-worker/sample.json
```

Expect `{"count":3,"total":250}`. The saved request survived the caller’s exit. For [automatic pickup](worker-function.md#keep-the-worker-running-beside-your-app), get approval for every queued and incoming job. Run `serve` from inside `invoice-worker/` using its own `first-job/README.md`.

<details>
<summary>Older workers, counts and comparisons</summary>

`confirm` requires 0.11.0+, checked pickup and results require 0.20.0+, and timed pickup requires 0.21.0+. On 0.20.0 omit `--timeout-ms 60000` only if you accept an unlimited pickup. Keep older queues with their workers and follow the original `first-job/README.md`.

On macOS, you can [watch this ID in xbar](../examples/own-function/xbar/README.md) after closing the terminal. The menu only checks the queue.

Finish pending work before editing the function. To call it from Node or set up a separate queue after an edit, change to `invoice-worker/` and follow its `first-job/README.md`.

After the job finishes, run `node ./invoice-worker/first-job/worker.mjs summary` (0.9.0+) to count jobs without printing IDs. With only `demo-1`, expect `{"pending":0,"completed":1}`.

- Zero pending means every request saved in this queue has a result.
- With no queue, `summary` fails instead of printing zeros. Any failure leaves the counts unknown.
- Counts don't confirm a save. After a lost reply, [check the original ID and bytes](first-worker.md#did-my-request-save).

[Compare the saved `demo-1` result with a TypeScript SDK job](../examples/invoice-job/README.md) before deciding whether a longer calculation needs hosting. For a standalone copy of the same function, [stage and compare `demo-1`](../examples/first-worker-package/README.md#compare-the-invoice-before-choosing-a-host) on your machine with the unchanged `sample.json`.

</details>

### Recover a lost HTTP reply

Review `invoice-worker/report.mts`, [the route](../examples/invoice-job/route.mjs) and [its tests](../examples/invoice-job/route.test.mjs.template). Run this against an unedited example from 0.8.0 or later. If an older project lacks the route, keep it intact and generate the example in a different directory.

```sh
node --test ./invoice-worker/route.test.mjs
```

The tests use Web `Request` objects, a temporary SQLite queue and a separate worker. Two owners can use the same invoice ID and still get their own totals.

For your app, [connect the handler](../examples/invoice-job/route.md) and derive the owner from the signed-in session on every request. The trial folder's relative paths stop here. In your worker service, set the working directory to the absolute path of `invoice-worker/`, then [run one worker](worker-function.md#keep-the-worker-running-beside-your-app) on the same persistent disk as the app. Send `POST /invoices` with `Content-Type: application/json` and this body.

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

Older handlers lack the confirmation route. Installing a new CLI leaves them unchanged. With a worker generated by 0.11.0 or later, [CLI `confirm`](first-worker.md#did-my-request-save) needs the internal queue ID and exact saved bytes. The URL ID alone is insufficient. Repeat `POST /invoices` with the same owner and input only if the original queue is intact and creating a missing job is still intended.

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

Use macOS or Linux with Node 24.24+ on 24.x or 26.15.1+ on 26.x. Check `gh extension list` for `primitivesystemsdev/gh-first-worker` v1.7.0 (`c5898314`) or later. If the extension is missing, [review it before installing](worker-function.md#try-your-function-before-setup). On v1.4.0 through v1.6.0, keep your version and [try the original demo](#recover-a-lost-reply-with-github-cli) instead. Run this in a terminal.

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

If you already sent `wait-1`, skip submission. From the folder containing `invoice-worker/`, run `node invoice-worker/first-job/worker.mjs confirm wait-1 < invoice-worker/sample.json`. [Check the reply](first-worker.md#did-my-request-save) before starting another worker.

## Try a worker without cloning this repository

A worker saves a 100,000-row CSV and stops before acknowledging the job. Reuse the request ID on retry and you get one saved record. Change it and you get two with identical CSVs. This command tries both.

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. Review the [command](../examples/first-worker.mjs) and [worker](../examples/worker-crash.mjs), then approve the download and run.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0
```

npm may cache the package. The worker runs offline with temporary SQLite files and needs no account or API key. It never creates a project, submits a job or changes the app. On a restricted runner, set `TMPDIR` (`TEMP` on Windows) to a writable local directory before starting npm.

For a script, append `--json`. Check for a zero exit code, `schemaVersion` 1 and two cases. Each should show the first attempt exiting with 42 and its retry exiting with 0. The two record counts should be 1 and 2. Treat a failed check as inconclusive.

The [free hosted sample](hosted-export.md#try-the-export-without-cloning-the-repo) runs a preset 200-row CSV export. Get permission before using shared capacity.

**Have your own TypeScript function?** [Try a sample](first-worker.md#try-the-report-in-your-app) or [check where it can run](worker-placement.md#where-should-a-90-second-report-run) with seven answers about your app. If you get `compare_hosted`, [check the function’s named export](worker-function.md#can-the-function-run-on-its-own) and [finish one synthetic request locally](worker-function.md#save-and-finish-one-request). Already finished one in `first-job/`? [Compare the saved result](worker-hosting.md#take-the-finished-calculation-to-a-serverless-app).

### Recover a lost reply with GitHub CLI

**Lost the reply to a hosted TypeScript run?** [Read the original trial records](../examples/bring-a-job/TERMINAL.md#read-the-original-records). The demo below creates a different job.

If the app loses the reply after saving a job, can a worker still pick it up? With [gh-first-worker](https://github.com/primitivesystemsdev/gh-first-worker/blob/4dd877d250b22fb350e3d5ccef49cfd4e9dd4b5a/README.md#install) v1.4.0 or later installed on macOS or Linux, run this offline. Use the same Node versions as above and a writable temporary directory outside your project.

```sh
gh first-worker demo
```

The app saves an invoice and drops the reply. The same ID goes from `pending` to `succeeded`. Look for 250 cents and one completed job. The demo removes its temporary files. To keep the invoice and run each step yourself, [start with an editable worker](#start-without-a-function).

**Already installed `try-first-worker`?** [Use the folder check and the invoice sample](plugins.md#did-you-install-try-first-worker-with-github-cli). If a step fails, [tell us which one](https://github.com/primitivesystemsdev/examples/issues/new?template=worker-example.yml) using made-up data. Skip any repeat submission.

---

[First worker guide](first-worker.md) · [Check a saved request](first-worker.md#did-my-request-save)
