# Add a first background worker to Django or FastAPI

**Already sent a request or unsure?** Read the original status URL as the same user. [Find a Django import with the original CSV](django_csv_import/README.md#find-an-import-after-closing-the-tab) or [check a FastAPI order by ID](own_calculation/CARTON-DEMO.md#if-you-lose-a-reply). Never resubmit, prepare or approve again to check.

For a saved `first_worker` batch, run `python3 -EBS -m first_worker receipt` in the original folder after the process stops. [Check the revision](first_worker/README.md#check-a-saved-batch). Stop on error or mismatch.

**Need work to survive a restart?** Save the request before returning `202`. Both local trials use CPython 3.14 and a fresh SQLite database.

- [Download the Django import demo](https://github.com/primitivesystemsdev/examples/releases/tag/django-invoice-import-98a38ba9) and [try your own synthetic invoice CSV](django_csv_import/README.md#rehearse-a-restart-with-your-own-csv). The first worker stops with zero committed lines. The next resumes the same upload. Check for `ready` and the original row count. [Connect your Django app](django_csv_import/README.md#connect-a-development-project).
- [Download the FastAPI carton demo](https://github.com/primitivesystemsdev/examples/releases/tag/fastapi-cartons-23308fa4) and [run the test](own_calculation/CARTON-DEMO.md#run-it). It sends one order, discards the reply and stops the API. A worker calculates how to pack 41 items. Reopening the app returns **7 cartons** and **1 empty slot** without another POST. [Mount the route in your app](own_calculation/CARTON-DEMO.md#move-it-into-an-app).

## Should I use FastAPI BackgroundTasks or a separate worker?

Keep quick work in the request. Use [BackgroundTasks](https://fastapi.tiangolo.com/tutorial/background-tasks/) if losing the work on restart is acceptable. Otherwise let a separate worker pick up the saved request.

If speed is the issue, [time two ways to match the same 100 invoices](#does-the-invoice-match-need-a-worker) before adding a worker. No install or account needed.

- **One server with a persistent disk.** [Add a local SQLite worker to a FastAPI app with sign-in](first_worker/README.md#add-a-worker-to-an-existing-fastapi-app) or [download one customer's invoice match as a CSV](first_worker/README.md#download-a-saved-invoice-csv).
- **Ephemeral server with Postgres.** Share the database between the app and worker. [Export a day of readings from FastAPI](postgres_reports/readings/README.md). Each download checks access again.

## Try a Python calculation from the terminal

[Run a timesheet from a ZIP](first_worker/README.md#run-a-batch-without-http) with Python 3.11+, SQLite, Bash or Zsh, `curl` and `shasum`. Expect 75 minutes, 13,500 cents and one duplicate. No install or account needed. Or [edit one function](first_worker/README.md#run-your-own-function).

**Already tested `calculate(batch)`?** [Check the ZIP trial](own_calculation/ZIP.md#already-started-or-lost-the-reply) or [read the checkout receipt](own_calculation/README.md#check-the-receipt) without running it again. For a fresh test, [check one known case](own_calculation/README.md) with synthetic data from a [source ZIP](own_calculation/README.md#start-with-the-source-zip) or checkout.

**Have a pure Python function?** [Save a file or package with its input](../examples/python-project-job/README.md) on one private, persistent disk. Try synthetic input and standard-library imports. Keep side effects out because interrupted work can repeat. [Need installed packages?](first_worker/README.md#try-an-existing-function-with-its-python-packages)

**Saved ElevenLabs Scribe transcripts?** For one call, run `speaker_time.py` directly. For several, [resume from SQLite](scribe_batch/README.md) to calculate speaker time without transcribing again.

**Two customers requested `may`?** [Finish one approved report from the terminal](first_worker/finish_approved/README.md). The other customer's report can stay pending, even if it arrived first.

## How can FastAPI start a TypeScript job and get the result after a restart?

Save the stock revision and a private request key in the app database **before** sending a job. After a disconnect, check the saved receipt. If the receipt is missing, repeat the same input and key only with approval. Return the result only if the signed-in owner still owns that revision.

[This Python app](forecasts.py) asks [one TypeScript model](../jobs/inventory.ts) how often a shop with 300 units runs out of stock across 100,000 simulated months. The worker receives only stock, seed and trial count. The app keeps its credentials, customer identity and database connection.

Use this pattern when a Python server calls an existing TypeScript calculation. For small models, run them locally. For work that needs Python libraries, a GPU or live database access, use a worker with those capabilities. [FastAPI's background tasks](https://fastapi.tiangolo.com/tutorial/background-tasks/#caveat) work well for small tasks in the serving process. Primitive runs isolated JavaScript and TypeScript with [bounded JSON and no outbound network](https://primitivesystems.dev/limits).

Considering Primitive for this stock forecast? [Compare both calculations locally](#connect-a-development-project) before choosing where to run it.

Have a Stockroom download or a CSV of weekly sales? [Check the forecast in Python](stockroom/README.md) and finish it in a separate process using only the standard library. [Backtest a forecast against later sales](stockroom/README.md#would-the-forecast-have-covered-last-weeks-sales) from the [worker ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/stockroom-weekly-v0.3.0) or [check two four-week deliveries](stockroom/README.md#compare-a-four-week-delivery).

Compare delivery dates in [Jupyter](stockroom.ipynb) or [marimo](stockroom/README.md#how-many-weeks-can-you-wait-for-a-delivery). After closing the notebook, [price two case sizes from the saved forecast](PACKING.md). To see the shortfall for your own CSV, [run the Streamlit planner](stockroom/README.md#compare-an-on-time-delivery-with-a-delay-in-streamlit).

Starting with Docker? [Save a FastAPI export before starting the worker](postgres_reports/readings/compose/README.md). Restart the API, find the same pending request and verify the CSV. Compose supplies a temporary PostgreSQL database.

With JsWeb, [try losing the reply after HTTP 202](jsweb_receipt/README.md). The callback never runs. A fresh app still finds the report. [Download just the JsWeb example](https://github.com/primitivesystemsdev/examples/releases/tag/jsweb-receipt-3099797e).

Have a saved Node export? [Compare its total with your ledger in Python](../docs/first-worker.md#check-the-november-total-in-python). The read leaves other reports pending.

Checking the first export? [Retry a CSV write after losing the reply](#compare-two-csv-retries-with-python) or [compare delivery time with a deadline in Jupyter](#did-my-first-export-meet-its-deadline).

Can an interrupted upload look like a complete CSV? [Test both files in FastAPI](first_worker/README.md#check-an-invoice-upload-before-queuing-it) before queuing an invoice match.

Using FastAdmin? [Refresh a stock report without starting a second job](fastadmin_stock/README.md). Stop FastAPI while the forecast runs, then reopen the dashboard for the result.

Using SQLAdmin? [Queue an invoice match from the payment page](sqladmin_reports/README.md). Close FastAPI, let a worker finish the calculation, then reopen the bookmark. The example checks that a second click saves no extra work.

Using Starlette-Admin? [Match one approved payment](starlette_admin_reports/README.md#try-a-lost-reply) from a SQLAlchemy view. One action queues the job. A second action checks the saved answer if the first reply goes missing.

Using DuckDB? [Run a report while the warehouse stays open](first_worker/README.md#keep-a-duckdb-report-current) and withhold the old answer when the inputs change. No clone or account needed.

Need to share the results without the queue? [Export two saved invoice checks as a Frictionless Data Package](invoice_package/README.md).

Already have a Python app? In the `python/` directory of this checkout, [run a forecast across process exits without an HTTP server](first_worker/PROJECT.md#run-the-worker-without-http). The caller and worker use only the standard library.

Using Streamlit? [Show the finished FastAPI forecast](first_worker/README.md#give-a-dashboard-the-result-without-the-queue) after the API and worker have both stopped. The viewer only needs one JSON file.

Using asyncio? [Check what was saved after cancelling an await](async-stock.md) and finish the forecast in a separate process.

Using aiohttp? [Recover a CSV after a client disconnects](aiohttp_reports/README.md#try-the-disconnect-without-opening-a-port). Drop the connection before and after the commit, then read the same URL after a restart.

Using Nushell? [Find a missing forecast in two overlapping exports](nushell_receipts/README.md#from-nu_scripts) from the local SQLite worker.

Starting a FastAPI app? [Create an editable project with uvx](first_worker/README.md#create-an-editable-project). [Accept a job, stop the API and finish the forecast in another terminal](first_worker/README.md). The worker uses Python and SQLite. [Replace the model and check the saved answer after a lost reply](first_worker/own-forecast.md). [Try FastAPI BackgroundTasks on the same saved request](first_worker/README.md#can-fastapi-backgroundtasks-pick-up-the-job) and see what survives an abrupt stop.

Using Streamlit? [Recover the same result in a fresh tab](#can-a-streamlit-forecast-finish-after-the-tab-closes) even if the first approval reply never arrived.

Using Ludic? [Finish a settlement report while the web server is down](ludic_report/README.md). Reopening the page checks the saved request.

Using Gradio? [Save a forecast and finish it after the server stops](gradio_stock/README.md). Reopen the app and change the margin without rerunning the simulation.

Using Shiny for Python? [Create a stock simulator with the Shiny CLI](shiny_stock/README.md). Change the next order while a separate process works on the first one.

Building a Slack bot? [Acknowledge a slash command and compare two stock levels after the bot restarts](slack_stock/README.md). You can try both commands locally without a workspace.

Building a WhatsApp bot with Flask and Twilio? [Save an invoice check before the webhook times out](whatsapp_report/README.md). Read the result from a new message after the worker finishes. The demo sends nothing.

Using Jupyter or Voilà? [Queue an invoice match from a widget](invoice_widget.ipynb), stop the kernel and reopen the result after a separate worker finishes. Rerunning the cells only checks the saved request.

Using marimo? [Approve two stock forecasts and compare their results after restarting the notebook](marimo_stock/README.md). Each local worker finishes one approved calculation.

Need a PDF? [Reopen a stock forecast after FastAPI stops](forecast_pdf/README.md) with just Python and SQLite. For a year of sales, [check your original PDF request](fpdf_report/ZIP.md#check-the-original-request) or [get the FastAPI PDF ZIP and checksum](https://github.com/primitivesystemsdev/examples/releases/tag/fastapi-pdf-015db4a6) for a fresh trial.

Building a Solara dashboard? [Recover a forecast after restarting the server](#how-can-a-solara-app-resume-a-forecast-after-a-restart).

[Why does a Django request still wait after `enqueue()`?](django_invoice/request.md) Compare the task, transaction and response in a real test client. [`django-invoice-request.zip`](https://github.com/primitivesystemsdev/examples/releases/tag/django-invoice-19f7f7f7) includes this test and the `work_invoice` and `record_match` commands.

Starting with Django Tasks? [Review the Django worker skill](../skills/first-django-worker/SKILL.md) or [try `django-invoice.zip` (39,002 bytes) without a checkout](django_invoice/README.md#start-from-an-empty-folder). [Queue a local invoice calculation and read the result after a restart](django_invoice/README.md). After a read shows `march-close READY`, [finish only that approved request](django_invoice/README.md#create-a-queue) with `--work-demo` on the same disk.

Do several customers have a December review? [Queue each approved invoice batch under its owner](django_billing/README.md) and read the result after a restart.

Need to finish one specific request? [Run just that invoice from `manage.py`](django_invoice/request.md#finish-one-invoice-request-with-managepy) and leave other pending work alone.

Importing a CSV with **django-import-export**? If you already sent a file, [check the original receipt](django_csv_import/README.md#check-the-original-request). Lost the ID? [Find it with the original file](django_csv_import/README.md#find-an-import-after-closing-the-tab). For a fresh trial, [download the local Django app and checksum](https://github.com/primitivesystemsdev/examples/releases/tag/django-invoice-import-7143c6d0). Preview five invoices before importing or let the worker import them directly. To test rollback without a server, [stop a worker after it inserts five rows](django_csv_import/README.md#try-a-restart).

Does your **Django admin export** need to run a calculation first? Download [`django-billing-csv.zip` (63 KB)](https://github.com/primitivesystemsdev/examples/releases/download/django-invoice-19f7f7f7/django-billing-csv.zip) and [check the SHA-256](https://github.com/primitivesystemsdev/examples/releases/download/django-invoice-19f7f7f7/SHA256SUMS) before extracting. Follow the setup in `django-billing-csv/README.md` and run the demo from `django-billing-csv/python/`. The worker finishes just the selected matches. If the results are ready, the [django-import-export action](django_billing/CSV.md) returns the file immediately. Already use django-tables2? [Preview the table export](django_billing/CSV.md#try-the-same-selection-with-django-tables2) using `python -B -m django_billing.demo_csv --csv --tables2`.

Using Django admin? [Queue an approved invoice match and reopen it from the same row](django_invoice/admin_report.md), then [save the result in your billing app](django_invoice/request.md#record-the-result-in-your-own-app). For inventory, [add stock reports to your app](stock_reports/README.md#use-it-in-a-development-app). [Approve a stock forecast, stop Django and collect the CSV after a local worker finishes](stock_reports/README.md). [Export completed rows to Excel with django-import-export](stock_reports/EXCEL.md) or [get the standalone example](https://github.com/primitivesystemsdev/examples/releases/tag/django-stock-b80dc26a). [Download one saved report with Django Ninja](stock_reports/README.md#download-one-report-with-django-ninja).

## Can a Streamlit forecast finish after the tab closes?

Yes. A button in [this Streamlit app](streamlit_stock.py) approves one
local forecast. A separate process picks it up from SQLite. A new tab
can read the saved answer without the old tab’s Session State.

Use Bash or Zsh and Python 3.11+ with SQLite. Start in an empty private
folder or at the root of a fresh checkout. Everyone who can reach the app
shares one synthetic shop.

If you don't have an active environment with Streamlit 1.69.0, create one.

```sh
python3 -m venv .venv &&
. .venv/bin/activate &&
python3 -m pip install streamlit==1.69.0
```

**Without a checkout**, use curl and shasum to set up the app below.
Download the [worker wheel](https://github.com/primitivesystemsdev/examples/releases/tag/python-worker-fbc17a67),
generate the project and verify the two scripts. Skip the generator's
FastAPI quickstart. Neither FastAPI nor Uvicorn is required. After setup
you can work offline without an API key or hosted job.

```sh
wheel=primitive_fastapi_forecast_demo-0.0.5-py3-none-any.whl
src=https://raw.githubusercontent.com/primitivesystemsdev/examples/b93d08ccdf5cb4a6bbe8cfcc903e81e2f15931f1/python
python3 -m pip download --no-index --no-deps \
  "https://github.com/primitivesystemsdev/examples/releases/download/python-worker-fbc17a67/$wheel#sha256=b98ca667c48d3000dc0000b0ea98b3fd9a1c6f4d82e5fd43765f811a21327ea4" &&
  PYTHONPATH="./$wheel" python3 -BPS -c 'from first_worker.scaffold import main; main()' python &&
  curl -qfsSL --proto '=https' --proto-redir '=https' --max-filesize 10000 \
    -o python/async_stock.py "$src/async_stock.py" \
    -o python/streamlit_stock.py "$src/streamlit_stock.py" &&
  shasum -a 256 -c - <<'CHECK'
6c7a63dbfb34c0ce90d025fe8cb56c988bfc60ff9fab9a54eb48a9d55167a49f  python/async_stock.py
8f6e7db56e8b498a3271da76d057ae9c85b687693dc363fd889528bbe3c4ee71  python/streamlit_stock.py
CHECK
```

Continue only if both checks print `OK`. Review the files.

**From either the new folder or a fresh checkout**, prepare the shop once.
Save the printed directory and revision. In a new terminal, reactivate the
same environment and return to the printed directory.

```sh
cd python && pwd &&
revision=$(python3 async_stock.py prepare first-worker.sqlite) &&
echo "$revision" &&
python3 -m streamlit run streamlit_stock.py --server.address 127.0.0.1
```

Click **Queue forecast**. Once you see **Saved**, close the tab and stop
Streamlit with Ctrl+C. Run these commands from the same terminal. Use
`pickup` here. The FastAPI `work` command expects a server session.

```sh
python3 async_stock.py pickup first-worker.sqlite "$revision" &&
python3 -m streamlit run streamlit_stock.py --server.address 127.0.0.1
```

Expect `{"saved": true}` on first pickup. Open a new tab to see **49.415%**
and **13.19**. Repeating pickup returns `{"saved": false}` and leaves the
answer in place.

Want to check that exact answer on Primitive? [Compare the three saved
totals with one hosted forecast](streamlit-comparison.md). A one-unit
difference can still display as **13.19**. Start with the offline read.

### What if the approval reply never arrives?

Stop Streamlit and the worker. From the same `python/` directory run
`python3 -m first_worker receipt`. This reads the last saved state and
revision. It can still say `pending` until the app reads a finished answer.
If you lost the shell variable, restore it with `revision='PRINTED_REVISION'`.

Only for `unconfirmed`, verify that you approved that exact revision, then
run `python3 -m first_worker receipt --recover "$revision"`. This links an
existing acceptance without approving or running the job. Stop if recovery
fails. For `pending`, use the pickup command above. For `succeeded`, reopen
the app. Keep `first-worker.sqlite` private.

## Reproduce the lost reply offline

From a checkout of this repository, run the [standard library tests](test_forecasts.py) with Python 3.11 or later and SQLite support. No account, network, Node installation or payment is needed.

```sh
python3 -B python/test_forecasts.py
```

The simulated service accepts the request, reserves the last available seconds and drops the response. The app closes SQLite, opens the file again, checks status without submitting, and explicitly retries. Expect two identical requests and one accepted operation. The tests also change stock from 300 to 250 and back to 300 while a result is coming in. Only a fresh revision can publish a forecast for the final 300.

The offline service supplies a known answer. For an independent run of the [actual calculation](../docs/inventory.md#run-the-local-example), use the Node check. Its synthetic result for seed 41 is `{"trials":100000,"stockouts":49415,"totalShortfall":1319085}`. This exercise tests software behavior, not demand forecasting accuracy.

### Does the invoice match need a worker?

A customer pays $2,500. What’s the smallest set of unpaid invoices that explains the payment exactly? Each invoice can count once. Two invoices with the same amount can both count.

From the repository root with Python 3.11+, review [the timing script](invoice_timing.py) and run

```sh
python3 -EBS python/invoice_timing.py
```

The [FastAPI example](first_worker/app_jobs/calculation.py) updates the minimum invoice count for each possible total in cents. The alternative tracks possible totals as bits, one integer per invoice count. Both return **32** for the synthetic month. Each pair in the fixture totals $156.25, so 16 pairs cover the payment. Even 31 copies of the largest invoice fall short.

| 100 invoices, $2,500 payment | Time for one calculation |
| --- | --- |
| Example calculation | 1.27–1.29 s |
| Integer bitsets | 17.71–17.88 ms |

Those are the ranges from three runs on one Mac with CPython 3.14.5. Each run checked four smaller cases before timing. Your numbers will vary. The script excludes HTTP, validation, storage and contention.

If the faster version fits your deadline under load and can stop with the request, keep it inline. If a customer needs the result after a restart, [save the request first](first_worker/app_jobs/README.md). Keep the old worker and `calculation.py` together until its pending jobs finish. Changing the file changes the revision the worker will accept.

### Do FastAPI BackgroundTasks survive a server restart?

A small [BackgroundTasks](https://fastapi.tiangolo.com/tutorial/background-tasks/) callback is a good fit for a best-effort notification. An abrupt process exit can interrupt it after the client has received HTTP 202. If the work must finish, save enough information to recover it and use a worker that can resume or safely retry it.

[Compare two callbacks in your browser](https://primitivesystemsdev.github.io/examples/fastapi/) or [run the abrupt-stop test from one file with uv](../worker-pilot/fastapi/README.md#run-it-without-cloning). Both apps send 202. Only one saves the request before replying.

Already in this checkout? [Recover a CSV after the callback stops](first_worker/README.md#test-a-lost-202) without opening a port. Two owners use the same request ID. One report finishes and the other stays pending.

To test a lost reply from a separate job service, run the [restart demo](restart_demo.py) from the repository root with Python 3.11+ and SQLite. Installation needs network access. The demo only uses loopback, a temporary directory and synthetic data.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install --only-binary=:all: fastapi==0.168.3 uvicorn==0.58.0
.venv/bin/python -B python/restart_demo.py
```

The script starts its own FastAPI processes on temporary ports at `127.0.0.1`. It stops them abruptly to simulate crashes. A [graceful Uvicorn shutdown](https://uvicorn.dev/server-behavior/#graceful-process-shutdown) normally gives tasks time to finish.

- **Two notices return 202.** The quick callback writes a file. The second pauses just before writing. The script waits for the response and that pause before stopping the app. Only the first file survives.
- **A forecast returns 409.** The simulated service accepted the job but lost the reply. After restart, GET reports `unconfirmed` without contacting the service. The demo explicitly approves a second POST with the same stock revision, input and key. Both requests resolve to one simulated run.
- **A second restart tests the saved receipt.** GET reads the original run and returns the expected forecast without another submission.

The app uses the [real router](forecast_routes.py) and [SQLite adapter](forecasts.py). The parent process simulates the job service with a fixed answer. This exercise runs no TypeScript job and spends no credit. If your worker needs Python libraries, choose a Python worker.

### Starlette and Falcon

**POST timed out?** In these examples, GET `/reports/march` as the same owner, keeping any mount prefix. Starlette takes `march` from the original `Idempotency-Key`. Falcon uses the same URL for both methods. A 404 can mean access changed. Never POST to check.

[Starlette background tasks](https://starlette.dev/background/) and [Falcon’s `Response.schedule()`](https://falcon.readthedocs.io/en/stable/api/request_and_response_asgi.html#falcon.asgi.Response.schedule) run in the web process. Both examples save the request before 202. A separate worker finishes it on the same machine with persistent SQLite storage.

For a fresh offline check, start in `python/` with the linked dependencies installed. Expect `"minimumInvoices": 2` after reopening the app.

- [Starlette and HTTPX](starlette_reports/README.md#try-a-lost-reply) — `python -EsB -m starlette_reports.check`
- [Falcon TestClient](falcon_reports/README.md#try-it-without-a-server) — `python -B -m falcon_reports.check`

### Reopen a forecast after losing the status URL

The browser closed after approval. The shop still knows the item number. Can it find the result without submitting again?

Run [reopen_item.py](reopen_item.py) from the repository root with the environment above.

```sh
.venv/bin/python -B python/reopen_item.py
```

With a fresh [generated worker project](first_worker/README.md#create-an-editable-project), save the same file beside `pyproject.toml` and run `.venv/bin/python -B reopen_item.py` after installing the FastAPI dependencies. The script uses temporary data and two Uvicorn processes on loopback. It leaves your project's database alone.

Shop 1 approves a forecast. The API stops, the local worker finishes and the API restarts. Shop 1 opens `/items/1/forecast` and follows a 303 redirect to the original result with 49,415 stockout months. Shop 2 gets 404. Transferring the item at the same stock count gives shop 2 a fresh revision. Neither shop can read the old result through its old URL.

Already have a FastAPI app? [Mount the worker routes in your app](first_worker/uv-project.md#mount-the-worker-routes-in-your-fastapi-app). To add the item link too, copy just `include_item_link` and its required imports from [the demo](reopen_item.py), using your app’s packaged copy of `forecasts.connect`. Create an unprefixed parent `APIRouter`. Call `include_item_link(parent, database, reader=current_owner)` and `parent.include_router(routes)` where `routes` is the result of `forecast_routes(...)`. Mount the parent once with `app.include_router(parent, prefix="/reports")`. This puts `/items` and `/forecasts` side by side under `/reports`.

Use your app's authenticated owner dependency on both routes. The demo's temporary identities and approval are only for the test. The link looks up the **current** stock revision. The destination checks ownership again in case the item changed hands before the redirect was followed. Keep the original revision when you need to reconcile a particular request.

### Exercise the FastAPI routes

In a disposable Python environment, install the two optional dependencies and run the [in-process HTTP tests](route_test.py). The commands below use the versions tested on Python 3.14. Package installation uses the network. The tests run offline.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install fastapi==0.168.3 httpx==0.29.0
.venv/bin/python -B python/route_test.py
```

[The router](forecast_routes.py) requires two authorization dependencies from your app. One identifies the reader. The other must also verify permission to spend credit, the specific requested revision and any required CSRF protection. Both return a positive integer owner ID from a trusted session. The test doubles in `route_test.py` are for in-process tests only.

| App request | What happens |
| --- | --- |
| `POST /forecasts/{revision}` | Checks ownership and budget, then submits one approved calculation. Returns 202 while pending. A repeated POST uses the persisted key or saved receipt. |
| `GET /forecasts/{revision}` | Reads at most one job status. An unconfirmed submission stays unconfirmed. The app never submits from a GET. |
| Missing, stale or other owner's revision | Returns 404. A transfer during a POST can leave a private receipt for reconciliation. It cannot publish to the new owner. |
| Uncertain response, conflicting version, invalid data or failed checks | Returns 409. Inspect [Runs](https://primitivesystems.dev/console/runs) and settings before taking further action. |

### How do I poll after FastAPI returns 202?

For one report, start with GET. For a dashboard streaming job progress,
[compare polling, server-sent events (SSE) and WebSockets](forecast_events/README.md#polling-sse-or-websockets-for-job-progress).
The worker saves the result even if the browser disconnects.

An accepted POST returns `Location` with the same revision path, plus `Retry-After: 5`. Wait five seconds, then GET that path as the same signed-in user. A 200 response can still contain `pending`. Follow its next delay until the state changes or you reach your deadline.

For a browser client, copy [the wait helper](wait-for-forecast.mjs) beside your app code. Call it only for the 202 response from an approved POST. Build the expected path from the revision you submitted, including any deployment prefix. The example assumes a same-origin app with no prefix.

```js
import { waitForForecast } from "./wait-for-forecast.mjs"

const path = "/forecasts/" + encodeURIComponent(revision)
const status = await waitForForecast(acceptedResponse, path, {
  timeoutMs: 60_000,
  signal: controller.signal
})
if (status.state === "succeeded") showForecast(status.result)
```

Here `controller` is an `AbortController` owned by your view. Call `controller.abort()` when the user leaves. This stops the wait. The job can still finish. On return, read the saved revision with GET. If the state is `unconfirmed`, reconcile the original request before asking for another approval.

The helper never submits a job. It stops on an error, a redirect, lost access or a nonpending state. Show a result only on `succeeded`. Handle a timeout or failed read separately from a failed job. Keep private responses out of shared caches.

From the repository root, run the client tests on Node 24. They simulate the clock and HTTP responses. The FastAPI app itself needs no Node installation.

```sh
node --test python/wait-for-forecast.test.mjs
```

## How can a Solara app resume a forecast after a restart?

Opening the [panel](solara_forecast.py) reads SQLite. Starting a forecast, recovering
a missing receipt and checking a known run each take a separate click. A stale
**Start forecast** button in another tab cannot approve recovery.

In a fresh Python 3.14 environment with SQLite, run these commands from the
repository root. After installation the five headless tests work offline.

```sh
cd python
python -m pip install --only-binary=:all: solara-ui==1.69.1 'solara-server[starlette]==1.69.1'
python -B test_solara_forecast.py
```

To try the [single-shop simulation](solara_demo.py), stay in that directory.
It creates a private `solara-demo.sqlite` once and refuses to overwrite it.
The browser may need network access for UI assets. No Primitive account, key
or hosted job is involved.

```sh
python -m solara_demo init
SOLARA_TELEMETRY_MIXPANEL_ENABLE=false python -m solara run solara_demo --host 127.0.0.1 --no-open
```

1. Open the printed local URL. Click **Start forecast**. The simulated service
   accepts the job and drops the reply. Stop the server once **Recover receipt** appears.
2. Run `python -m solara_demo work` while the server is down. This separate
   process simulates 100,000 months of demand for the current revision of
   shop 1, item 1. It leaves other shops and earlier revisions pending.
3. Repeat only the server command and reopen the page. Click **Recover receipt**
   within an hour, then **Check result**. Expect 49,415 months with a stockout.
   Reopen again to read that saved result.

For a [development project](#connect-a-development-project), keep the simulation
separate. Mount the panel inside your authenticated server app with the saved
stock revision and the [Inventory client](inventory_api.py) for that shop.

```python
from solara_forecast import Forecast

Forecast(database, revision, reader=current_owner, approve=authorize_forecast,
         get_api=lambda: api)
```

Resolve the owner from the current server session on each call. Show the cost
before approval. Require `authorize_forecast(owner, revision, recovering)` to
return `True` only for that specific action. Both start and recovery can spend
credit if no run exists. After an hour, check Runs before proceeding. Keep the
database and credentials server-side. The hosted calculation runs TypeScript.

## Can PraisonAI check one approved background job?

[Install the PraisonAI tool](praisonai_worker/README.md#install-and-check-discovery)
and check that `primitive_run_status` appears with no arguments. Then
[try a lost invoice reply](praisonai_worker/README.md#try-a-local-invoice).
The app checks the owner, request ID, amounts and calculation revision.
A new process can read the count without starting the job again.

## How can a Pydantic AI tool request a forecast and check it in another chat?

What if the agent loses the reply as your app saves a job? [Stop the tool before and after the save](INVOICE-CHAT.md#what-if-the-agent-repeats-the-call). The 19 KiB download runs with the standard library. One call finds an empty queue and the other recovers a pending job.

Already using FastAPI? [Give the chat and the app one invoice worker](INVOICE-CHAT.md). Approve the search once, close the chat and get the result with a GET.

To run the calculation, [try a first worker with Pydantic AI](CHAT.md). The buyer approves one request, the chat exits and a separate Python process runs 100,000 simulations. [Resume the paused conversation](CHAT.md#resume-the-same-chat-after-approval) when you also need the result of another tool that finished in the same step.

To check just the tool and receipt handling, run the [offline walkthrough](test_forecast_tools.py) from the repository root.
Use a separate Python 3.12 environment with SQLite. Only package installation
needs a network connection.

```sh
python -m pip install --only-binary=:all: pydantic-ai-slim==2.84.0
python -B python/test_forecast_tools.py
```

The five tests use Pydantic AI's [TestModel](https://pydantic.dev/docs/ai/guides/testing/)
and the existing in-memory HTTP fixture. No inference, account or job is needed.
The forecast numbers are a fixture. [Run the calculation locally](../docs/inventory.md#run-the-local-example)
to check them independently.

[The tools](forecast_tools.py) keep approval and status separate.

1. Build a frozen `Selection` in your app from the signed-in owner, saved stock
   revision and database path. Neither tool takes model-supplied arguments.
2. `request_forecast` raises [CallDeferred](https://pydantic.dev/docs/ai/tools-toolsets/deferred-tools/)
   for a new revision. Keep the pending call on the server. Show the owner
   the saved input, job version and maximum cost. Only your app calls
   `resolve_request`, with `None` to decline or the exact approved revision.
   A real approval can spend credits. Pass the deferred result and original
   message history back to the requester to finish that turn.
3. The app saves the receipt in SQLite and calls `refresh` separately to check
   the saved run. A fresh `reader` turn needs no previous messages or API key.
   It opens SQLite read-only and reports the last observed state. Without an
   app refresh, a finished run can still appear pending. Set `share_counts`
   only when the agent may see the validated stockout and trial counts.
4. If the submission reply is lost, the reader reports `unconfirmed`. Check
   Runs and reconcile the original request outside chat. Replaying the
   approval cannot recover the missing receipt. If two approvals overlap,
   the second checks the saved submission inside the SQLite transaction
   before it can send anything to the worker.

### Restart the app immediately after approval

From the same environment, run the [offline demo](chat_recovery_demo.py).

```sh
python -B python/chat_recovery_demo.py
```

The demo starts a separate Python process, approves a synthetic forecast
and stops the process before it can answer the chat. It repeats the exercise
with the submission reply dropped. Both times the test worker accepts one
request. A fresh chat gets only the saved selection and read access to SQLite.

| What the app saved | New chat after the stop | New chat after the app checks for a result |
| --- | --- | --- |
| Run ID | `pending` | `succeeded` |
| Submission record without a run ID | `unconfirmed` | `unconfirmed` |

Neither chat submits another forecast. The second case needs reconciliation
outside the chat. The last line of output gives both observations as JSON.

## How can Flask return 202 before the worker starts?

Using the Flask tutorial? [Queue a local report for one Flaskr author](flaskr_payout/README.md) and let them read it after a restart. This calculation needs no project key.

A shop wants a forecast CSV. The request should finish even when the worker is
offline. The [Flask blueprint](flask_exports.py) commits a request to SQLite.
A separate [Flask CLI command](https://flask.palletsprojects.com/en/stable/cli/#registering-commands-with-blueprints)
can submit the simulation later. The web process needs no project key. This
avoids spawning [a task that can be cancelled when the view finishes](https://flask.palletsprojects.com/en/stable/async-await/#background-tasks).

From the repository root, try the [offline tests](flask_exports_test.py) in a
Python 3.11+ environment with SQLite.

```sh
python -m pip install --only-binary=:all: Flask==3.1.3
python -B python/flask_exports_test.py -v
```

The tests rebuild the app between steps and simulate the Jobs API. The owner
receives a CSV row of `300,100000,49415,1319085` for stock, trials, stockouts
and total missing units. Another owner receives 404. No server or key is needed.

To use this in your app, put the example's `python/` directory on the import
path. Call `initialize_exports(database)` once during setup. Use the same
persistent SQLite file for the web and CLI processes. Save each stock revision
as described [below](#attach-the-router-to-an-existing-app).

```python
from flask_exports import forecast_exports, initialize_exports

app.register_blueprint(forecast_exports(
    database,
    reader=signed_in_owner,
    approver=approve_revision,
    still_approved=check_grant,
    make_client=inventory_client,
))
```

1. Supply `signed_in_owner()` and `approve_revision(revision)` from the app.
   Both return the signed-in owner's integer ID or abort. The latter must also
   check CSRF, the exact revision and spending approval. POST to
   `/exports/<revision>`. A 202 means the request was saved locally. If the
   reply is lost, the owner can GET `/exports/<revision>.csv` to check it
   without resubmitting. A 503 means the export could not be checked.
   Verify the original database path and mount, then GET the same URL.
   Don’t initialize a new queue or repeat the POST.

   If the worker restarts without the ID, a trusted operator can run
   `flask --app shop exports pending` on the same machine. Flask imports your
   app, so keep startup offline and create the Jobs client only inside
   `inventory_client()`. This command opens SQLite read-only. It lists up to
   20 unfinished, current revisions across all owners in revision order.
   Use `--after REVISION` for the next page. It never checks Jobs or submits
   work. For `queued`, check approval before step 2. For `pending`, skip to
   step 3. For `unconfirmed`, stop and reconcile the missing reply in Runs.
2. Only after [development setup](#connect-a-development-project) and explicit
   cost approval, run `flask --app shop exports step REVISION --submit`.
   Replace `shop` with your app and `REVISION` with the saved stock revision.
   The command requires `check_grant(owner, revision)` to return `True` for a
   current, unexpired approval. `inventory_client()` builds the development
   `Inventory` client in the CLI process. An accepted run can spend credit.
   Revoking access cannot recall a submission already in flight.
3. Run `flask --app shop exports step REVISION` without the flag for one
   read of a pending run. Repeat with a deadline if needed. The command
   processes one revision and exits. Nothing schedules these commands for you.
4. GET the returned `Location` for the private CSV. This reads SQLite only.
   While queued or pending, observe `Retry-After` and your own deadline. Stop
   on 409. A lost submission reply leaves `unconfirmed` even with `--submit`.
   Reconcile in Runs. Stock edits and transfers invalidate the old download.

## Did my first export meet its deadline?

Open [first_run.ipynb](first_run.ipynb) in a local Jupyter environment with
Python 3.11+ and ipywidgets 8. Run all cells from this directory. The saved
example uses a simulated clock and no network. Try 30 and 40 seconds.

To compare another receipt, use a **separate trusted terminal** and paste
only the command's JSON into the notebook. Leave keys and raw responses out.
Choose either path with permission.

- [Verify a free hosted export](#verify-a-free-hosted-export-from-python)
  for the time through a private CSV check, including polling and replay.
- For an existing run, execute `python -B first_run.py --read` from this
  directory. Enter the project ID, run ID and a read-only project key at the
  hidden prompts. The helper checks the target and reads the run with two
  HTTPS GETs. The summary excludes IDs and results. It measures service
  completion only and leaves unsettled credit unknown.

Test both inputs offline with `python -B test_first_run.py`. One run cannot
establish a latency percentile. [Compare repeated runs](../docs/compare.md)
before setting a deadline.

## Compare two CSV retries with Python

You sent the export. SQLite committed it. Then the caller lost the reply. What happens if it tries again with a different request ID?

Use Python 3.11+ with SQLite. This [single file](https://github.com/primitivesystemsdev/examples/blob/2f55be92328aaab5bf4c33df2e23cea1f2d2b480/python/free_export.py) needs no package install or account.

**Without a checkout**, [download the script from the retry demo](https://primitivesystemsdev.github.io/examples/retry/#python) and check its SHA-256 there. Or use Bash or Zsh on macOS or Linux with curl and shasum. This downloads the same file to a new folder and checks it. Stop on any error.

```sh
trial_dir=$(mktemp -d) &&
cd "$trial_dir" &&
curl -qfsS --max-time 30 --max-filesize 20000 \
  'https://raw.githubusercontent.com/primitivesystemsdev/examples/2f55be92328aaab5bf4c33df2e23cea1f2d2b480/python/free_export.py' \
  -o free_export.py &&
printf '%s  free_export.py\n' b64c5504008b5e1d5a8aaaa504634aec2f6a71102255a964480283f8c0ee5b3e | shasum -a 256 -c - &&
pwd
```

After reviewing the file, run the local check from its folder.

```sh
python3 -ISB free_export.py --check-local
```

**With a checkout**, use this command from the repository root instead.

```sh
python3 -ISB python/free_export.py --check-local
```

Each case starts with its own empty database. The script saves a 200-row CSV, ignores the reply and opens a new connection for the retry. It reads the exports back and checks every byte before removing the temporary files.

| Retry | Saved copies | JSON field |
| --- | ---: | --- |
| Keep the original request ID | 1 | `sameIdWrites` |
| Choose a new request ID | 2 | `changedIdWrites` |

Both cases use the same 1,593-byte file. The output says `"exercise": "local-retry"`. The unique request ID protects writes to this table. Sending an email or writing to another service needs its own protection.

To see how the same CSV fares when a real worker exits after writing it, [review the hosted sample](#verify-a-free-hosted-export-from-python). You can stop here if you only wanted to check the retry.

### Save the 200 rows offline

**Trial full or HTTP 429?** Stop submitting jobs. You can still make the same CSV locally. It won’t tell you if a hosted request finished.

Use Python 3.11+ with SQLite on macOS or Linux. Choose a private folder on a local disk that supports hard links. Keep the sample separate from any hosted download. Use a new filename each time.

From the folder with the [checked download](#compare-two-csv-retries-with-python), run

```sh
python3 -ISB free_export.py --local-sample --save-csv sample.csv
```

With a checkout, use `python3 -ISB python/free_export.py --local-sample --save-csv sample.csv` from the repository root instead.

Look for exit code 0, `"csvSaved": true` and `"hosted": false`. Expect 200 synthetic rows and 1,593 bytes. The script won’t overwrite a file. You can also [download the same rows in your browser](https://primitivesystemsdev.github.io/examples/retry/#sample).

## Verify a free hosted export from Python

[This client](free_export.py) runs the built-in `worker-crash` job with 200 synthetic rows. It leaves your FastAPI app and inventory data local. You only need Python 3.11 or later. No package install, account, project key or payment method is required.

The [local check](#compare-two-csv-retries-with-python) compares two retry strategies. If you have a checkout, you can also test the client against simulated service responses. Run this offline from the repository root.

```sh
python3 -B python/test_free_export.py
```

**Decide whether to keep the file before you start.** Get permission for one real job on shared capacity and, if you want a copy, permission to save the CSV. Turn off automatic retries. If you already tried this and lost the reply, stop here. Running it again opens a new trial.

Start in a private folder you own. If you want a file, use macOS or Linux on a disk that supports hard links. Keep the script and report outside your project. Run `python3 -ISB free_export.py --help` and check for `--save-csv`. Older downloads only verify the file in memory.

From the folder with the [checked download](#compare-two-csv-retries-with-python), run the following once. Append `--save-csv report.csv` on the same line to keep a copy. Choose a new name. If you have a checkout, you can use the absolute path to its `python/free_export.py` from your private folder.

```sh
python3 -ISB free_export.py --run-free-sample
```

The client sends the same request twice to check that both replies point to one job. Allow a few minutes. Progress goes to stderr in a terminal. The [recorded Python run](../docs/hosted-export.md#from-a-python-retry-to-one-hosted-export) took 81 seconds.

Read the JSON on stdout. Look for exit codes 42 then 0, one confirmed write, 200 rows, 1,593 bytes and zero cost. `tokenRevoked: true` confirms access was revoked. Deletion is asynchronous.

The receipt comes before the save. Only open `report.csv` if the command also exited 0 and printed `Saved the verified CSV in the current directory.` Run `head -n 2 report.csv` to see `id,total` and `1,10`. If you also have Node, [check all 200 rows against the receipt and try a calculation offline](../docs/hosted-export.md#check-all-200-rows-and-stage-your-own-calculation-offline).

If the command stopped, keep what you have and don't run it again. [Read the last confirmed step](../docs/hosted-export.md#recover-a-command-line-or-api-request) in the error. A rate limit during cleanup can follow a failed status check or a verified download.

Keep the receipt and the save confirmation together. A broken pipe can leave a file without a receipt. A name collision can leave a receipt beside an unrelated file. A leftover `.save-csv-*.tmp` is unconfirmed. [On HTTP 429](../docs/hosted-export.md#what-if-the-free-trial-returns-http-429), report the hosted check as incomplete.

## Connect a development project

Already have a **Streamlit** result? [Check it from a private shell](streamlit-comparison.md) without adding a FastAPI route.

> **Using Nushell?** [Recover a missing forecast with the small Python ZIP](nushell_receipts/README.md#from-nu_scripts).
> Keep `primitive` loaded in the same Nu session. If you already have `examples`
> beside `nu_scripts`, run `cd ../examples/python` from the root of `nu_scripts`
> and [start at `let batch`](nushell_receipts/README.md#compare-the-exports).
> The missing result becomes `ready` with 26,785 stockouts without another worker run.
>
> Saved your own count? [Check that exact forecast](nushell_receipts/README.md#compare-your-saved-count-before-uploading-code). The comparison below uses 300 units.
> For a hosted job, follow the setup below through [the budget check](#check-the-hold-without-submitting-work).
> Then [return to Nushell](https://github.com/nushell/nu_scripts/tree/main/modules/primitive#submit-one-calculation)
> instead of adding a Python router. Save real receipts outside both checkouts.
> Already have a receipt? [Compare the returned forecast to your saved shop](nushell_receipts/README.md#check-a-returned-forecast).

### Compare the forecast before uploading anything

The [Python calculation](first_worker/local.py) and [TypeScript job](../jobs/inventory.ts) start each of 100,000 simulated months with 300 units. Seed 41 gives both the same daily demand. Primitive runs the TypeScript job. Python stays in your app. Keep any existing invoice or forecast queue. A local approval covers only the local calculation.

From this repository’s root, [test recovery with Python alone](#reproduce-the-lost-reply-offline). That test uses a simulated reply. For a direct comparison, review [the job check](../examples/check-inventory.mjs). Use Python 3.11+ with SQLite, Node 24.24+ on the 24.x line and npm 11. Install the [signed SDK and CLI](https://primitivesystems.dev/docs/install#signed) in a clean checkout first. Setup downloads packages. The job imports `@primitivesystems/sdk` and `zod`. Installing only the npm server client leaves those imports unresolved.

Once installed, run this offline from the repository root in Bash or Zsh. It needs no account or key.

```sh
python3 -ISB - <<'PY'
import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path("python").resolve(strict=True)))
from first_worker.local import calculate

local = calculate(300)
job = subprocess.check_output(["node", "examples/check-inventory.mjs"], timeout=30)
if json.loads(job) != local:
    raise SystemExit("Forecast mismatch. Check the input and both calculations.")
print(json.dumps(local, sort_keys=True))
PY
```

Expect 49,415 stockouts and a total shortfall of 1,319,085 units. This checks one input. Editing your local Python function leaves the TypeScript job untouched. Stop here if the local worker meets your needs.

### Deploy the reviewed job in development

Use a verified account, an eligible development project and permission to deploy. Start in a private shell with a new `inventory-upload` CLI profile. Use a different profile name throughout if you already have one. Stop if the project already has an `inventory` job. Replace `PROJECT_ID` throughout with the ID from [Settings](https://primitivesystems.dev/console/settings).

```sh
unset JOBS_API_KEY JOBS_WEB_URL
p=./node_modules/.bin/primitivectl
export JOBS_API_URL=https://primitivesystems.dev
$p login --profile inventory-upload --project PROJECT_ID --environment development --scopes read,deploy --json
```

Open the verification URL from login. A pending login exits with code 1 and can leave an older grant active. Approve only your own device request after checking the project, development environment and exactly the `read` and `deploy` scopes. For a pending login, replace `OP_ID` with its `operationId` and resume in the same shell and profile while the status is `pending`. Continue only on `approved` (exit 0). Check the grant expiry. Stop on denial, expiry or any other error.

```sh
$p resume OP_ID --profile inventory-upload --wait 90 --json
```

After approval, [check the connected CLI](https://primitivesystems.dev/docs/cli). Confirm the exact workspace, project, development environment and scopes before continuing.

```sh
$p doctor --connect --profile inventory-upload --project PROJECT_ID --environment development --json
```

Validate and preview the existing inventory job. Skip starter generation.

```sh
$p validate jobs/inventory.ts --profile inventory-upload --project PROJECT_ID --environment development --json &&
  $p deploy --dry-run jobs/inventory.ts --profile inventory-upload --project PROJECT_ID --environment development --json
```

Both previews build locally. Ignore the plan and suggested command from `validate`. In the deployment preview, review the destination, files, digest, 120-second timeout and two attempts. The estimate covers 360 seconds including overhead. Stay in the same directory and profile. Preview again if you change files or the 15-minute plan expires. The next command activates a version in development. Only after approval, replace `DEPLOY_PLAN_ID` with the plan from `deploy --dry-run`.

```sh
$p deploy --apply DEPLOY_PLAN_ID --profile inventory-upload --project PROJECT_ID --environment development --json
```

Expect `status` to be `active`. Confirm the digest matches the preview. In [Jobs](https://primitivesystems.dev/console/jobs), check that `inventory` is active at the returned `versionId` in the same development project. Stop on any mismatch or uncertain reply. Activating a version does not run it.

Store `workspaceId` and `projectId` from doctor and `versionId` from deployment as `INVENTORY_WORKSPACE`, `INVENTORY_PROJECT` and `INVENTORY_VERSION`. Issue a **separate Read and run** development server key in Settings and inject it as `JOBS_API_KEY` into the app server only. Never store the key in this checkout, a browser or an app database. Rotate it before expiry.

### Check the hold without submitting work

Run this from the `python` directory in your server environment. [The client](inventory_api.py) uses the fixed HTTPS origin, checks the key and active version, asks for an estimate and checks remaining seconds. This step sends no job input.

```python
import os

from inventory_api import Inventory, Target

target = Target(
    os.environ["INVENTORY_WORKSPACE"],
    os.environ["INVENTORY_PROJECT"],
    os.environ["INVENTORY_VERSION"],
)
api = Inventory(target, os.environ["JOBS_API_KEY"])
quote = api.estimate()
print(quote)
```

Stop if the estimate fails or `available` is false. Expect `reservedSeconds` of 360. Each of two possible attempts allows 120 seconds and 60 seconds of overhead. At the [prepaid rate](https://primitivesystems.dev/pricing) of 100 microdollars per second, `maxCreditMicroUsd` of 36000 means a hold of $0.036. A hold is a reservation. Final usage depends on billable attempts, including the minimum. If the project uses included time the quoted credit amount can be zero while seconds are still consumed. Check the current plan and limits before proceeding.

### Attach the router to an existing app

The following excerpt runs inside your application. Supply `app`, the two authorization dependencies and a durable, private SQLite path outside the checkout. Run `initialize` once before serving traffic. Each request opens its own connection. Keep the file accessible only to the application.

```python
from contextlib import closing
from forecast_routes import forecast_routes
from forecasts import connect, initialize, record_stock

database = os.environ["INVENTORY_DB"]
with closing(connect(database)) as db:
    initialize(db)

app.include_router(forecast_routes(
    database, api, reader=current_owner, approver=authorize_forecast,
))
```

In the **trusted inventory write** path, record committed stock once per change, including ownership transfers. Use a globally unique item ID. Both IDs must be stable positive integers below `2**63` from your app's authorized records. For UUID users, look up the corresponding integer ID on the server. Return the revision to the owner for approval.

```python
with closing(connect(database)) as db:
    revision = record_stock(db, owner_id, item_id, units=300, target=target)
```

Only after a separate approval to spend credit, POST `/forecasts/{revision}` as that owner with no body. For a 202, follow [the saved status URL](#how-do-i-poll-after-fastapi-returns-202). If the response goes missing, GET the same path. If the reply says `unconfirmed`, the server returns 409 or the receipt is missing, stop and check [Runs](https://primitivesystems.dev/console/runs). Show a result only on `succeeded`.

A POST can spend workspace credit. Keep the same revision on retry. Creating a new revision makes a new request key. Never call `record_stock` from a retry handler. The sample stops retries after one hour. The service can still accept a retry as the **first** submission when the original request never arrived. If an earlier hold used up the balance, a same-key retry can still recover that run. The service enforces budget on a new submission.

A deployment can race the preflight. The service selects the active version at acceptance. The app checks the returned version and refuses mismatches, but a mismatched run can still cost credit. Coordinate deployments with submissions. Changing stock does not cancel work already sent. Retain the private receipt and investigate an uncertain response before authorizing another run.

SQLite here models a single application host. For several hosts, put stock changes and revisions in your shared database transaction, lock the row before recording intent and check ownership again when saving and serving the answer. Apply your retention and backup policy to old snapshots and results. [See a Postgres example](../docs/inventory.md#save-a-background-job-result-to-postgres). Add rate limits and a request deadline to the host app. The HTTP timeout in this sample applies to individual blocking operations.
