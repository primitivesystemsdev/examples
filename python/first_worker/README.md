# Start a FastAPI job and pick it up after the server stops

For a short callback you can afford to lose when FastAPI stops, start with [BackgroundTasks](https://fastapi.tiangolo.com/tutorial/background-tasks/). If a report has to survive a restart, save the request before returning 202. A separate worker can finish it later. You can also [try the built-in callback on a saved request](#can-fastapi-backgroundtasks-pick-up-the-job).

**Already have sign-in and PostgreSQL?** [Queue an invoice report in your app database](../postgres_reports/README.md). The API and worker can run on different machines. [Try the calculation from a ZIP](../postgres_reports/README.md#try-the-calculation-without-a-database) or [start the worker before the request](../postgres_reports/SERVICE.md). [Try two workers](../postgres_reports/README.md#try-it-with-two-workers) on a disposable database. While one holds a row lock, the other can finish a different owner’s report.

If the POST reply goes missing, GET the original report URL as the same owner. Two owners can both use `march` and see only their own results. For a first worker on one machine with persistent disk, [use SQLite](#add-a-worker-to-an-existing-fastapi-app).

**Starting a new app?** Use the [FastAPI background worker template](https://github.com/primitivesystemsdev/fastapi-background-worker). From the root of a fresh copy, run this with Python 3.11+ and uv. The first run may download dependencies.

```sh
uv run --locked --group demo python -B test_restart.py
```

The app saves a request and exits. A second process finds it still pending. A worker matches a 125-cent payment to two invoices. A fresh app reads `{"minimumInvoices": 2}`. The test removes its temporary queue when it finishes.

To keep a worker running between requests, [start the template’s foreground worker](https://github.com/primitivesystemsdev/fastapi-background-worker/blob/8f8b6b38da1ecfeb0f85db525a946b983bfd946f/README.md#start-the-worker-before-the-request) before approving a payment. Choose one job or keep taking approved jobs until you stop it. The worker can process jobs for every owner in the queue. The template includes `run_worker.py`. For a fresh GitHub CLI project, [add it with v1.6.1](#add-a-worker-to-an-existing-fastapi-app).

If the page stays open, [stream the job status with FastAPI](https://github.com/primitivesystemsdev/fastapi-background-worker/blob/8f8b6b38da1ecfeb0f85db525a946b983bfd946f/README.md#stream-a-saved-report-with-fastapi). When the page reopens, read the saved receipt. Closing the stream leaves the worker running.

**Prefer a CLI?** [Review the FastAPI skill](../../skills/first-fastapi-worker/SKILL.md) and [get the install commands for your coding agent](https://primitivesystemsdev.github.io/examples/skills/#first-fastapi-worker). You can also [try the forecast with uvx](#try-it-from-github-with-uv). A shop has 300 units in stock. How often would it run out over 100,000 simulated months? Stop FastAPI **before any worker starts**, then run the calculation and retrieve the result at the original status URL.

The template and the forecast use Python 3.11+ and SQLite on one machine. Use persistent disk for requests you want to keep. No account or queue service is needed.

- **First Python job without a server?** [Download the sample ZIP](#run-a-batch-without-http) and run one batch with just Python and SQLite. Or [try your existing function with its packages](#try-an-existing-function-with-its-python-packages).
- **Already have FastAPI and sign-in?** [Mount a router in your app](#add-a-worker-to-an-existing-fastapi-app). Use your own owner and approval checks.
- **Already have handlers and approved invoice rows?** [Keep your routes and queue the report after commit](#already-have-the-approved-invoices-on-your-server).
- **Using the Full Stack FastAPI Template?** Keep `CurrentUser`. On one machine with persistent disk, use SQLite for [a sales total](full-stack-fastapi.md#move-a-sales-total-out-of-backgroundtasks) or [an invoice match](full-stack-fastapi.md). Across machines, [queue the invoice match in PostgreSQL](../postgres_reports/full_stack/README.md).
- **Using Aegis Stack with admin sign-in?** [Add the invoice match plugin](https://github.com/primitivesystemsdev/aegis-stack-invoicematch/tree/v0.1.0) to a local 0.23.1 project. After restarting FastAPI, [compare the saved answer with TypeScript](../../examples/fastapi-match/README.md#already-have-the-125-cent-march-receipt).
- **Using Pyomo?** [Save two packing requests and run HiGHS after FastAPI exits](pyomo_knapsack/README.md).
- **Using DuckDB?** [Keep a report current while the warehouse stays open](#keep-a-duckdb-report-current).
- **Have a calculation to run?** [Check one FastAPI request against a known answer](#check-your-own-calculation-from-a-wheel) or [create a worker for a fixed batch](#run-your-own-function).
- **Already have a Python app?** [Run the worker without an HTTP server](PROJECT.md#run-the-worker-without-http) using just Python and SQLite from this checkout.
- **Starting a Typer CLI?** [Add an invoice report when you create the project](https://github.com/primitivesystemsdev/sqlite-report-worker/blob/4d80648bff14b912b8d32a795a193d8c04c4b231/cpa/README.md). [Compare a saved November result](../../examples/fastapi-match/WORKER.md#check-the-result-you-already-saved) without running the Python worker again.
- **[Download one wheel](#start-from-one-verified-wheel)** to create the project offline without Git or uv.
- **Have a weekly sales CSV?** [Create a FastAPI worker in one command](../stockroom-weekly.md#run-a-weekly-forecast-after-fastapi-stops) and check the ten-week estimate after a restart.
- **Have your own forecast?** [Replace the calculation and recover a lost reply](own-forecast.md). Compare the saved result with a known answer.
- **Using FastAPI dependencies in a worker?** [Close each SQLite reader, even after a failed lookup](scoped-worker.md) with `fastapi-injectable`.
- **[Share a trial in a uv project](uv-project.md)** with a locked dependency group and a private SQLite file outside the app.
- **[Create an editable project](#create-an-editable-project)** to get a new folder with 11 files, including the FastAPI app and worker.
- **Using Shiny for Python?** [Run the same forecast in a second process](../shiny_stock/README.md) when the result only needs to last for the current session.
- **Using Streamlit?** [Save a budget report, stop the app and download the CSV after restarting](streamlit-budget.md).
- **Already have a Django admin app?** [Add stock reports to it](../stock_reports/README.md#use-it-in-a-development-app) and try a single local job.

## Add a worker to an existing FastAPI app

**Did your app return 500 after saving a report?** [Check the original receipt](app_jobs/README.md#check-a-saved-report-after-a-500).
Updating the extension or downloading a wheel leaves your existing app untouched.

**Changing the calculation?** From the parent of your existing `report_jobs/`,
check `python3 -EBS -m report_jobs --help`. If it lists `pending`, use the
original absolute database path in `REPORT_DB` and run
`python3 -EBS -m report_jobs pending "$REPORT_DB"`. The counts cover this
revision and all others across every owner. Running jobs count until their
results commit. [Keep the original releases](app_jobs/README.md#recover-work-left-by-an-upgrade)
to finish older work.

Keep quick calculations in the request. If an existing worker meets your
needs, reuse it. For a slow, repeatable calculation on one machine, try
this router with your app’s sign-in. Each request can carry different
inputs. Two customers can use the ID `march` and see different invoice
counts after a restart. [Check an invoice CSV upload](#check-an-invoice-upload-before-queuing-it)
or [test CSV downloads for two owners](#download-a-saved-invoice-csv).

**Full Stack FastAPI Template on one machine?** [Move a sales total out of BackgroundTasks](full-stack-fastapi.md#move-a-sales-total-out-of-backgroundtasks).
The 0.0.9 wheel generates `sales_jobs/`. Copy [sales_report.py](sales_report.py)
and [check_full_stack.py](check_full_stack.py) separately from this checkout.
The offline check uses two synthetic users. After a restart, the owner
gets 40 cents and the other user gets 404.

Have your own calculation? [Check it with a known answer](#check-your-own-calculation-from-a-wheel)
or use this checkout to try a different request model. For one fixed batch,
use the [separate `--calculation` project](#run-your-own-function).

### Test a lost 202

What if FastAPI sends 202 and stops during a `BackgroundTasks` callback?
Try a CSV export from a reviewed checkout with Python 3.11+, SQLite,
FastAPI, Pydantic 2 and HTTPX already installed. From the repository root,
run this [offline example](check_receipt.py). It opens no port and removes
its temporary queue on exit.

```sh
(cd python && python3 -EsB -m first_worker.check_receipt)
```

Expect this CSV on standard output.

```csv
payment_cents,matched,minimum_invoices
125,yes,2
```

Two customers requested `march` with the same invoices. The second customer's
callback calculated the match but exited before saving it. A separate worker
used the server's original approval to [finish only that request](app_jobs/README.md#finish-just-this-owners-report).
A fresh app returned the saved match to the second owner and still showed
the first owner's report as pending. The CSV alone cannot identify its owner.

For work you can afford to lose, a callback alone may be enough. If the
report has to finish, save the request before 202 and arrange a worker.
The example starts a replacement for you and uses synthetic approvals.
The wheel and generated app omit this separate `check_receipt.py` example.

To check the [five recovery cases](../../examples/openspec-job-receipt/openspec/changes/add-invoice-match/receipt.md#recovery-cases)
alongside the CSV example, run both tests.

```sh
(cd python && python3 -EsB -m unittest -v first_worker.check_receipt)
```

Expect two passing tests. The other test stops FastAPI before it
delivers 202. A new app reads the same pending receipt without another
POST. The first worker
exits after calculating and the next saves one answer, two invoices for
125 cents. Another owner gets 404 before and after completion. A separate
test of the same ID with a 100-cent payment gets 409 and leaves the answer
intact. The example uses synthetic identities and approvals. Test sign-in,
retry limits and delivery time separately.

### Set up the worker

Choose one setup. Use CPython 3.11+ with SQLite and Bash or Zsh.
Use the same interpreter for setup, `init` and `work`. These examples
call it `python3`.

Check the package name before creating or copying the router into your app.
Since 0.0.6, the generator stops if a sibling module such as `report_jobs.py`
would be hidden. [0.0.5](https://github.com/primitivesystemsdev/examples/releases/tag/python-worker-fbc17a67) and manual copies lack this check. If the name is taken
and you need a standalone router, pick a free name like `settlement_jobs`. Pass
`settlement_jobs --app-jobs` to the wheel or copy the checked folder
under that name. The 0.0.16 generator uses your chosen name in its README.
With an older release or a manual copy, use it in imports, tests (`settlement_jobs.test_jobs`),
`init` and `work`. Skip the optional runner and helpers that import
`report_jobs` by name.

**With GitHub CLI**, use macOS or Linux with `env -S` and Python 3.11 to
3.14. Check `gh extension list` first. If the extension is missing,
[review and install v1.6.1](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#install)
(`19a2dcc2`). Keep a verified v1.1.0 through v1.6.0 for `compare`, `demo`,
`init` and `check`, or v1.0.0 for `demo`, `init` and `check`. To see what
happens after a 202, [compare the callback with a saved job](../../worker-pilot/fastapi/README.md#compare-backgroundtasks-with-a-saved-request)
in v1.1.0 through v1.6.1. That command also needs FastAPI and Pydantic 2.

The demo uses the Python standard library. It saves a synthetic request,
closes the submitting process and reads the same job after a worker runs.

```sh
gh fastapi-worker demo
```

Expect `march` to go from `pending` to `succeeded` with `minimumInvoices` of 2.
To try the FastAPI routes, create the project in an empty private directory.

```sh
gh fastapi-worker init &&
gh fastapi-worker check
```

This creates eight files and checks them against the extension's invoice
example. Extra files are ignored. Keep an existing `report_jobs/` and
skip setup.

For a worker that [waits for new requests](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#wait-for-a-new-request),
use v1.2.0 through v1.6.1. In the same fresh project, run this before editing any files.

```sh
gh fastapi-worker add-runner &&
gh fastapi-worker check-runner
```

This adds and verifies `run_worker.py`. It starts nothing.
[Try it in two terminals](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#try-it-in-two-terminals)
with synthetic data. For a real queue, the operator decides when to start
the worker. Run one per existing private queue on a persistent local disk.
It can take approved work from every owner. `--max-jobs 1` can wait
indefinitely for new work.

Skip the other setup methods and [test the generated router](#test-the-generated-router).

#### Check your own calculation from a wheel

**Already have `trial.json`?** [Check the saved sales trial](#check-the-saved-sales-trial) without running it again.

**Already saved a report in your app?** Keep the original app, calculation and queue.
[Check the receipt](app_jobs/README.md#check-a-saved-report-after-a-500) before doing anything else.

**Pinned to 0.0.15?** [Use its setup command and checksum](https://github.com/primitivesystemsdev/examples/blob/e3a64274c87a34a7e6dab7148f1033bff1b59981/python/first_worker/README.md#check-your-own-calculation-from-a-wheel).

You can try this without a running server or queue. Review the [source](https://github.com/primitivesystemsdev/examples/tree/python-worker-2e3e4c09/python)
and save the [0.0.16 wheel](https://github.com/primitivesystemsdev/examples/releases/download/python-worker-2e3e4c09/primitive_fastapi_forecast_demo-0.0.16-py3-none-any.whl)
in an empty private folder outside your app. From there, check it against
a trusted digest and generate `report_jobs/`. Use Bash or Zsh, `shasum`
and CPython 3.11+ with SQLite.

```sh
wheel=primitive_fastapi_forecast_demo-0.0.16-py3-none-any.whl
printf '%s  %s\n' 'c02e301f318820bef9e0cbbb15515dc0b2dd9b968dc98a6ba8503e3ad09492dc' "$wheel" |
  shasum -a 256 -c - &&
  env -u PYTHONHOME PYTHONPATH="./$wheel" python3 -BPS -c 'from first_worker.scaffold import main; main()' report_jobs --app-jobs
```

Stop on any error. [Run the eight tests](#test-the-generated-router) before editing.
Already have a standalone `calculate(batch)`? [Check your file unchanged](../own_calculation/README.md)
with one synthetic input and an expected result.

For the sales example, [copy the function and request model](app_jobs/README.md#adapt-the-calculation)
and [check that 17 and 23 total 40](app_jobs/README.md#check-your-edited-calculation).
To keep the verified receipt, add the optional `trial.json` lines **before**
running that check. They work with 0.0.14 through 0.0.16. The trial deletes its
temporary queue on exit.
[Include a Pydantic date](#save-a-pydantic-date-with-a-sales-total) if your report covers one day.

For a slow function, use the optional timeout in the same example with
0.0.15 or 0.0.16. On cancellation the check stops its direct worker and waits for
it to exit. Cleanup can take longer than the timeout. It cannot stop
descendant processes or undo side effects.

Test with FastAPI, Pydantic 2 and HTTPX in your active Python environment. Supply
a synthetic request and an answer you worked out independently. The sales
example checks that owner 7 gets a total of 40 and owner 8 gets 404.
The isolated uv test below does not install these packages in your app.
If you don't have them, replace `python3` in the linked check with
`uv run --isolated --no-project --with fastapi==0.168.3 --with httpx==0.29.0 python`.
This may download packages.
Wheels through 0.0.10 lack this `check_calculation` test helper.

In `test_custom_report`, the app changes `sales.py` after approval. A fresh
worker still returns 40 because the approved `calculation.py` contains the
function. Keep its imports and dependencies fixed while jobs are pending.

**Lost the POST reply in your app?** GET the original URL, such as
`/api/reports/may`, as the same owner. [Match the revision and input digest](app_jobs/README.md#mount-the-sales-route)
to the approval. Stop if the receipt is missing or different. Don't POST
again to check. A new ID would be a separate request.

**Reproducing the 0.0.11 example?** Review its [source](https://github.com/primitivesystemsdev/examples/tree/python-worker-6113f6e8/python)
and save [the wheel](https://github.com/primitivesystemsdev/examples/releases/download/python-worker-6113f6e8/primitive_fastapi_forecast_demo-0.0.11-py3-none-any.whl)
in its own empty directory. Run the command above with that filename and SHA-256
`026352fd0ff164e660aae6a582704b71186ea4d84e6b33c6945ffea24bc37ed2`. Its
`from sales import total` example leaves `sales.py` outside the approved revision.

##### Check the saved sales trial

From the folder with your own `trial.json` and original `report_jobs/`,
check the 17 + 23 sample using just Python. This reads the files without
importing the calculation, starting a worker or submitting a request.

```sh
python3 -ISB - <<'PY'
import json
from hashlib import sha256
from pathlib import Path

saved = json.loads(Path("trial.json").read_bytes())
expected = {
    "id": "trial", "state": "succeeded", "result": {"total": 40},
    "revision": sha256(Path("report_jobs/calculation.py").read_bytes()).hexdigest(),
    "inputSha256": sha256(b'{"amounts":[17,23]}').hexdigest(),
}
if json.dumps(saved, sort_keys=True) != json.dumps(expected, sort_keys=True):
    raise SystemExit("Check the original sales trial, input and calculation.")
print("Saved total matches 40.")
PY
```

Keep the original files to [compare a TypeScript port](../../examples/fastapi-match/README.md#check-your-own-totals).
This checks one synthetic example. A receipt alone cannot identify an owner.

##### Save a Pydantic date with a sales total

A valid date can still get a 422 from the router. If `model_dump()`
leaves a Python `date` in the request, the router stops before approval
and `check_calculation` raises `TypeError`. In a fresh [sales example](app_jobs/README.md#adapt-the-calculation),
add this below `Sales` in `sales_request.py` to save the day as ISO text.

```python
from datetime import date
from pydantic import field_serializer, field_validator

class DailySales(Sales):
    day: date

    @field_validator("day", mode="before")
    @classmethod
    def parse_day(cls, value):
        return date.fromisoformat(value) if isinstance(value, str) else value

    @field_serializer("day")
    def save_day(self, value: date) -> str:
        return value.isoformat()
```

Run beside `report_jobs/`. Expect a total of 40. Change the request day
to `2026-02-30` to see validation stop the trial before the worker starts.

```sh
python3 -EsB - <<'PY'
import asyncio
from hashlib import sha256
from report_jobs.jobs import encode
from report_jobs.test_jobs import check_calculation
from sales_request import DailySales

request = {"day": "20260531", "amounts": [17, 23]}
saved = asyncio.run(check_calculation(DailySales, request, {"total": 40}))
expected = {"day": "2026-05-31", "amounts": [17, 23]}
if saved["inputSha256"] != sha256(encode(expected).encode()).hexdigest():
    raise SystemExit("Check the saved day and amounts.")
print(saved["result"])
PY
```

For the [sales route](app_jobs/README.md#mount-the-sales-route), import
`DailySales` and set `batch_model=DailySales`. Approve the normalized
dictionary with the owner, ID and revision. With the same approval and
amounts, `20260531` and `2026-05-31` give the same receipt for that ID.
A different day needs a new ID. After a lost reply, GET the original URL
as the same owner. Match the revision and input digest including `day`
to the approval. The earlier `trial.json` check only covers undated sales.

#### Generate the router from a wheel

For your own function, [start a fresh 0.0.16 trial](#check-your-own-calculation-from-a-wheel).
The 0.0.9 wheel below supports approved invoice reports but lacks `check_calculation`.
For an existing request, keep the original worker and
[check its receipt](app_jobs/README.md#check-a-saved-report-after-a-500).

For a fresh trial, review the [source](https://github.com/primitivesystemsdev/examples/tree/python-worker-dda84d39/python)
and download [the 0.0.9 wheel](https://github.com/primitivesystemsdev/examples/releases/download/python-worker-dda84d39/primitive_fastapi_forecast_demo-0.0.9-py3-none-any.whl)
into an empty private directory outside your app. Compare the digest with
a trusted copy. In that directory, use Bash or Zsh, `shasum` and
CPython 3.11+ with SQLite. This creates
`report_jobs/` using only the standard library. For help without writing
files, replace `report_jobs --app-jobs` with `--help`.

```sh
wheel=primitive_fastapi_forecast_demo-0.0.9-py3-none-any.whl
printf '%s  %s\n' 'ef20c40d1915a79ab63ad71df936b08eede47fc42442bbebcb63c66ddafc4e33' "$wheel" |
  shasum -a 256 -c - &&
  env -u PYTHONHOME PYTHONPATH="./$wheel" python3 -BPS -c 'from first_worker.scaffold import main; main()' report_jobs --app-jobs
```

Next, [test the generated router](#test-the-generated-router).
The [0.0.8 recipe](https://github.com/primitivesystemsdev/examples/blob/622cf6ce66734eadaa80f57eabc036e1dc14bde5/python/first_worker/README.md#generate-the-router-from-a-wheel)
supports custom inputs but lacks `work_approved`.

#### Copy the router from a checkout

Run this instead at the repository root.

```sh
demo=$(mktemp -d "$HOME/report-demo.XXXXXX") &&
  mkdir "$demo/report_jobs" &&
  cp python/LICENSE python/first_worker/app_jobs/{*.py,README.md} "$demo/report_jobs/" &&
  cd "$demo"
```

### Test the generated router

Continue only after setup succeeds. Stay in the parent
of `report_jobs/`. If your Python environment already has FastAPI, Pydantic 2
and HTTPX, run these synthetic tests offline.

```sh
python3 -EB -m unittest -v report_jobs.test_jobs
```

Otherwise, run the same tests in isolation with uv. This may download dependencies.

```sh
uv run --isolated --no-project --with fastapi==0.168.3 --with httpx==0.29.0 \
  python -EB -m unittest -v report_jobs.test_jobs
```

Before editing `calculation.py`, expect six tests with wheels 0.0.9 through
0.0.14 and eight with 0.0.15, 0.0.16 or this checkout. The extra tests cover cancellation
and cleanup in the [local calculation check](app_jobs/README.md#check-your-edited-calculation).
In `test_handoff`, two owners reuse `march` and get
different invoice counts after a restart. In `test_custom_report`, both
owners submit `{"amounts":[17,23]}` for `may`. A separate worker uses the
original server-side approval to [finish just owner 7's report](app_jobs/README.md#finish-just-this-owners-report).
A fresh app reads `{"total":40}` for owner 7. Owner 8's earlier request
stays pending until the ordinary `work` command runs.

The GitHub CLI example above and wheels through 0.0.7 lack `batch_model`.
Keep those projects and queues intact. Try the new model in a separate
folder with a fresh queue.

For your own function, first [adapt and test the calculation](app_jobs/README.md#adapt-the-calculation)
in the private trial folder. Check for name conflicts before copying anything.
Keep existing code and queues intact.

Copy the tested `report_jobs/` folder with its license into your app’s import
root. Leave the trial receipt and any database behind.

**Using the sales example from 0.0.15 or 0.0.16?** Copy `sales_request.py` beside
`report_jobs/` too. The [sales route](app_jobs/README.md#mount-the-sales-route)
imports `Sales` from that file. From the app’s import root, check both
imports with the app’s Python before mounting the route. Expect no output.

```sh
python3 -EsB -c 'from report_jobs.routes import reports; from sales_request import Sales'
```

Already saved a synthetic result with that model? From the examples checkout,
[check your TypeScript port against the Python totals](../../examples/fastapi-match/README.md#check-your-own-totals)
before deciding whether to host it.

[Connect the router](app_jobs/README.md#connect-your-existing-app)
only after wiring your own authentication and approval checks. Use a fresh,
private SQLite file on one persistent local disk. Give both processes the
same absolute `REPORT_DB` and run one worker at a time. A crash can repeat
the calculation. If the reply is lost, GET the saved path as the same owner.
Match `revision` and `inputSha256` to the approval. Never approve again
just to recover the reply.

**Upgrading a worker with pending jobs?** From the folder containing
`report_jobs/`, check the replacement before pickup. This reads the
calculation file without importing it or opening the queue.

```sh
python3 -ISB -c 'import hashlib, pathlib
print(hashlib.sha256(pathlib.Path("report_jobs/calculation.py").read_bytes()).hexdigest())'
```

Compare the printed hash with `revision` on the original approved receipt.
Even changing line endings changes the revision. If the hashes differ,
stop the replacement and use the original reviewed worker and environment
with the same absolute `REPORT_DB`. Never reinitialize or resubmit to recover.

Only `calculation.py` is hashed. Keep its original helpers and dependencies
even when the hashes match.

When only work for other revisions is pending, workers 0.0.4 through 0.0.9
[exit with status 1](app_jobs/README.md#recover-work-left-by-an-upgrade).
The 0.0.3 worker can exit successfully in that situation. Check the original
receipt before treating the queue as empty.

### Already have the approved invoices on your server?

Skip the router. Keep your synchronous handlers, sign-in and CSRF checks, and
[follow the starter's guide](https://github.com/primitivesystemsdev/fastapi-background-worker/blob/8f8b6b38da1ecfeb0f85db525a946b983bfd946f/README.md#already-have-the-invoices-on-your-server).
For a new project, [generate `report_jobs/` from the wheel](#generate-the-router-from-a-wheel)
and keep the default invoice calculation.
Review [handoff.py](https://github.com/primitivesystemsdev/fastapi-background-worker/blob/8f8b6b38da1ecfeb0f85db525a946b983bfd946f/handoff.py),
which is not in the wheel, and check its SHA-256
(`0657c1b087a1e1bf3d3dd8c3b9f3dd4a3633b465c828f4d7534a9295377a32c4`).
With permission to change the app, copy only that file beside `report_jobs/`
to use `ReportHandoff`. You don't need extra routes or auth changes.

Load the immutable revision and ordered, approved batch from the signed-in
owner's stored payment request. Finish the app transaction before calling
`reports.submit(owner, key, row.revision, row.batch)`. Even
`return reports.submit(...)` inside `with db:` runs before the commit.
Keep the queue in a separate private SQLite file.

To check a lost POST reply, call
`reports.receipt(owner, key, row.revision, row.batch)` with the original input.
It needs no fresh grant. Stop if the receipt is missing, mismatched or
unavailable. A committed payment alone doesn't prove the request was queued.
Run [the payment test](https://github.com/primitivesystemsdev/fastapi-background-worker/blob/8f8b6b38da1ecfeb0f85db525a946b983bfd946f/test_payment_commit.py)
inside the starter to see what happens when a commit fails or the queue
is unavailable after commit. Keep `test_handoff.py` there too. It imports
the starter’s demo app.

Using NiceGUI? [Reopen the match after a restart](https://github.com/primitivesystemsdev/fastapi-background-worker/tree/8f8b6b38da1ecfeb0f85db525a946b983bfd946f/nicegui_match)
in the full starter checkout. Two customers can both have a payment called
`close`. The app checks the signed-in owner before saving and again before
displaying the answer. The test uses simulated sessions and a temporary
queue. NiceGUI and the panel are optional and separate from the wheel.

If a report needs to finish while your machine is offline,
[compare the Python worker with a TypeScript job](../../examples/fastapi-match/README.md).
Run the same payment through both, then check the credit needed for a
hosted run before uploading anything.

### Check an invoice upload before queuing it

A customer approves two invoices for a payment of 125 cents. The connection
drops just before the last line. These first three lines still make a valid CSV,
but the worker would find no match.

```csv
kind,cents
payment,125
invoice,50
invoice,75
```

**Did you send the file already?** In the same app, check
`GET /invoice-uploads/march` as the same owner, using your original ID in
place of `march`. A 404 can mean you’re in the wrong account or looking at
the wrong queue. Keep the original file and database. Don’t POST again to
check.

For a fresh example, review the [upload router](invoice_upload.py) and
[wheel release](https://github.com/primitivesystemsdev/examples/releases/tag/python-worker-94b13c8f).
Save [the wheel](https://github.com/primitivesystemsdev/examples/releases/download/python-worker-94b13c8f/primitive_fastapi_forecast_demo-0.0.12-py3-none-any.whl)
in an empty private folder. Use Bash or Zsh with Python 3.11+ and SQLite.
From that folder, check the download and create a new `invoice-import/`.

```sh
wheel=primitive_fastapi_forecast_demo-0.0.12-py3-none-any.whl
printf '%s  %s\n' 'c665c846de26ef6bf7d94f356f125faaeb527d62a30742a388c83ee090ac0bd2' "$wheel" |
  shasum -a 256 -c - &&
  env -u PYTHONHOME PYTHONPATH="./$wheel" python3 -BPS -c 'from first_worker.scaffold import main; main()' invoice-import --invoice-upload
```

Stop on errors. Review the files. In an environment with FastAPI,
Pydantic 2 and HTTPX, run the offline tests.

```sh
cd invoice-import &&
  python3 -EsB -m unittest -v check_invoice_upload report_jobs.test_jobs
```

Look for `OK`. [The tests](check_invoice_upload.py) interrupt a partial
upload, send a complete request and lose its reply. The saved report
returns `{"minimumInvoices":2}` after FastAPI stops and a worker finishes.
It never initiates a payment.

For your app, mount `invoice_uploads(database, current_owner, approved)`
under your existing sign-in and CSRF protection. Keep the
[worker and database](app_jobs/README.md#connect-your-existing-app) on
the same private persistent disk.

- **Before upload**, the approver reviews the full file. Store the owner,
  request ID, calculation revision and SHA-256 of those exact bytes in a
  trusted server record. The client can’t provide the trusted digest.
- **On POST**, send raw UTF-8 `text/csv` up to 4,096 bytes. Return
  `True` from `approved(owner, key, revision, file_sha256)` only if the
  signed-in user still has access and the record matches all four fields.
  A valid shorter file fails this check. A 202 means the batch is saved.
- **On GET**, check the current owner again. The receipt’s `inputSha256`
  covers the parsed batch. Changing line endings changes the file digest
  even when the batch stays the same. Keep the file approval separately.

### Download a saved invoice CSV

**Lost a 202?** Skip setup and [check the original receipt](#check-the-original-invoice).
Keep the same account, app, worker and queue.

**New demo without a checkout.** Review the [source](https://github.com/primitivesystemsdev/examples/tree/python-worker-27d71644/python)
and save the [0.0.10 wheel](https://github.com/primitivesystemsdev/examples/releases/download/python-worker-27d71644/primitive_fastapi_forecast_demo-0.0.10-py3-none-any.whl)
in an empty private directory outside your app. In that directory use Bash
or Zsh, `shasum` and CPython 3.11+ with SQLite. Check the digest against a
trusted copy. Generation needs only Python. The offline test needs FastAPI,
Pydantic 2 and HTTPX in the active environment.

```sh
(
  wheel=primitive_fastapi_forecast_demo-0.0.10-py3-none-any.whl
  printf '%s  %s\n' '341f5694b53f8664edc27644a947001ac5b091ca775d064b2d9c2d91952817e5' "$wheel" | shasum -a 256 -c - &&
    env -u PYTHONHOME PYTHONPATH="./$wheel" python3 -BPS \
      -c 'from first_worker.scaffold import main; main()' invoice-demo --invoice-csv &&
    cd invoice-demo &&
    python3 -EsB -m unittest -v check_invoice_csv &&
    pwd -P
)
```

Stop on any error. The test uses synthetic approvals and removes its
temporary queue. Keep the printed `invoice-demo` path. To save a real file
before changing your app, use that path as `demo` in the checkout’s
[local restart example](../../examples/fastapi-match/README.md#keep-the-csv-after-a-lost-reply).
It saves `invoice-match.csv` and the original JSON receipt in a separate
folder. To use the wheel alone, [connect the download](#connect-the-csv-download).

**Already using the default [0.0.9 router](#generate-the-router-from-a-wheel)?**
Keep your queue and worker. That wheel omits the CSV files. Use the two
scripts from the new demo or review [invoice_csv.py](invoice_csv.py) and
[check_invoice_csv.py](check_invoice_csv.py) in this checkout.

From the parent of your unmodified `report_jobs/`, set `src` to the absolute
path of `invoice-demo/` or the checkout’s `python/first_worker/`. Start only
if both filenames and import names are free. Use the same test environment.

```sh
(
  set -eC
  cat < "${src:?Set src first}/invoice_csv.py" > invoice_csv.py
  cat < "$src/check_invoice_csv.py" > check_invoice_csv.py
  python3 -EsB -m unittest -v check_invoice_csv
)
```

#### Connect the CSV download

Expect `test_same_id_after_restart` to pass. It checks the response bytes
without saving a CSV. Owner 7 gets `125,yes,2` while owner 8’s earlier
`march` is pending. After pickup, owner 8 gets `126,no,`. Changing the
saved input gives 409.

For a new router, copy `invoice-demo/report_jobs/` with its license and
`invoice-demo/invoice_csv.py` into your app’s import root only if both
names are free. [Connect the default router](app_jobs/README.md#connect-your-existing-app)
using your sign-in and approval policy. With an existing default router,
only `invoice_csv.py` is needed at runtime. Keep existing modules and queues.

Mount the download beside `reports` with the same prefix, absolute SQLite
path and sign-in check. Supply a synchronous `saved_batch(owner, key)` that
looks up the original validated dictionary by typed owner and request ID.
Return `None` if missing. Keep the snapshot after POST approval ends.
Never rebuild it from today's invoices or browser input.

```python
import os
from invoice_csv import invoice_downloads

app.include_router(
    invoice_downloads(os.environ["REPORT_DB"], current_owner, saved_batch),
    prefix="/api",
)
```

#### Check the original invoice

If the POST reply went missing, GET the same URL as the original owner
(`/api/reports/march` for this example). Match `id`, `revision` and
`inputSha256` to the approval. Stop if missing or different.

- **Succeeded** — GET the same path with `/download.csv` appended, for example
  `/api/reports/march/download.csv`. Skip pickup.
- **Pending** — if you need just this report, [finish the approved request](app_jobs/README.md#finish-just-this-owners-report)
  and check its receipt again. The usual queue worker takes the oldest job for
  this revision. “Saved a result.” can mean another owner's report finished.

A download returns 409 for a pending job or a mismatched snapshot. Check the
original receipt and approval. Don’t submit again.

### Download a saved invoice PDF

What if the customer closes the tab and comes back after a deploy?
Use the [full FastAPI starter at this commit](https://github.com/primitivesystemsdev/fastapi-background-worker/tree/8f8b6b38da1ecfeb0f85db525a946b983bfd946f/pdf_export).
From its repository root, try a 125-cent payment in separate processes.
Setup may download packages. The wheel and Copier starter omit this example.

```sh
uv run --locked --group demo --with reportlab==5.2.0 --with pypdf==7.4.2 python -B -m pdf_export.test_restart
```

The request starts as `pending`. The worker calculates the answer, two
invoices. The download still returns 202 with `awaiting_pdf`. A second
step saves the PDF in the same private SQLite database. The test drops
that reply, starts a fresh app and checks the downloaded bytes.

To keep the file, run the same command with `pdf_export.try_report` in
place of `pdf_export.test_restart` on macOS or Linux. This starts a new
synthetic trial. Open `march-sample.pdf` in the repository root. The
[trial](https://github.com/primitivesystemsdev/fastapi-background-worker/tree/8f8b6b38da1ecfeb0f85db525a946b983bfd946f/pdf_export#keep-the-pdf-you-downloaded)
needs a directory that supports hard links and leaves existing files alone.

In your app, authorize the payment every time the customer visits.
Use its original owner, request ID, revision and batch. A GET should
never queue work or render a file. For a stock forecast instead,
[use the forecast PDF script](#include-the-pdf-script).

### Keep a DuckDB report current

If your app has a local [DuckDB file open for writing](https://duckdb.org/docs/2.0/connect/concurrency.html),
keep the query in that process. Give the worker the approved amounts in a
separate SQLite queue. It never opens the warehouse.

**Already have a checkout and DuckDB 2.0.1?** The script imports `report_jobs`.
From the repository root, copy the worker beside it and run offline.
Use Bash or Zsh and CPython 3.14 with SQLite. No FastAPI install needed.

```sh
(
  umask 077
  demo=$(mktemp -d) &&
  printf 'Demo source in %s\n' "$demo" &&
  mkdir "$demo/report_jobs" &&
  cp python/first_worker/duckdb_report.py "$demo/" &&
  cp python/LICENSE python/first_worker/app_jobs/{__init__,__main__,calculation,jobs}.py "$demo/report_jobs/" &&
  python3 -EB "$demo/duckdb_report.py"
)
```

Expect `Pending`, a match with two invoices, then `Stale after refresh`.
The script removes both demo databases. You can skip the downloads below.

**Without a checkout**, use CPython 3.14
with SQLite, Bash or Zsh and `shasum`. Review the [worker source](https://github.com/primitivesystemsdev/examples/tree/fbc17a674e4bcd4b91c9e3557eeb8e1e9454e32c/python)
and [report](https://github.com/primitivesystemsdev/examples/blob/b357a595060e884f4aee8b1eb41d36cd91db6b48/python/first_worker/duckdb_report.py). Save both downloads in a new private folder.

- [The 0.0.5 wheel](https://github.com/primitivesystemsdev/examples/releases/download/python-worker-fbc17a67/primitive_fastapi_forecast_demo-0.0.5-py3-none-any.whl)
- [The raw script](https://raw.githubusercontent.com/primitivesystemsdev/examples/b357a595060e884f4aee8b1eb41d36cd91db6b48/python/first_worker/duckdb_report.py) as `duckdb_report.py`

From that folder, verify both files and generate `report_jobs/` once.
Stop on any error. The generator refuses an existing folder.

```sh
wheel=primitive_fastapi_forecast_demo-0.0.5-py3-none-any.whl
printf '%s  %s\n' \
  'b98ca667c48d3000dc0000b0ea98b3fd9a1c6f4d82e5fd43765f811a21327ea4' "$wheel" \
  'c56b922d17af6a7088fc26a722157a828548e808d10484dc7aa2c2bca29b0581' duckdb_report.py |
  shasum -a 256 -c - &&
  env -u PYTHONHOME PYTHONPATH="./$wheel" python3 -BPS -c 'from first_worker.scaffold import main; main()' report_jobs --app-jobs
```

Run the synthetic report with uv (may download DuckDB), or use
`python3 -EB duckdb_report.py` if DuckDB 2.0.1 is already installed.

```sh
uv run --isolated --no-project --python 3.14 --with duckdb==2.0.1 python -EB duckdb_report.py
```

To rerun it elsewhere, move `duckdb_report.py` and `report_jobs/` together.
You can leave the wheel behind.

First, 50 and 75 cents cover the payment. Expect `minimumInvoices` of 2. A new
125-cent invoice covers it alone. Expect `Stale after refresh`. The app
withholds the old count and rejects the old approval. The test deletes both
temporary databases.

Keep the original SQLite queue across restarts. Give independent apps
separate queues. Two warehouses can match the same receipt if they share
a queue and reuse the same owner ID, request ID, calculation revision and
ordered amounts. The receipt doesn't identify the warehouse or customer.

In an app, use your signed-in owner and a saved approval for the exact request
ID, calculation revision and ordered inputs. Run the worker separately. On
refresh, compare the receipt with a fresh query. This example reads up to 101
rows and refuses more than 100 invoices. It checks the amounts at query time.
It doesn't identify invoices or guarantee a later write is safe. A changed
request needs a new ID and approval.

## Run your own function

Already started with 0.0.8 or [0.0.1](https://github.com/primitivesystemsdev/examples/releases/tag/python-worker-fd7519f4)?
Keep the original worker, calculation and database together. For a terminal
batch, [check the saved receipt](#check-a-saved-batch). Do not regenerate the project.

Use this path for a single trusted batch that returns named integer totals.
You can edit the input and the calculation in one Python file. If your app
already has a worker that can finish this job, start there.
The wheel includes a terminal helper. You can also [start from a ZIP](#run-a-batch-without-http).

**Already have a Python file or package?** [Save it with the input](../../examples/python-project-job/README.md)
so later edits won’t change a pending calculation. Skip the generator below.

Download [the 0.0.12 wheel](https://github.com/primitivesystemsdev/examples/releases/download/python-worker-94b13c8f/primitive_fastapi_forecast_demo-0.0.12-py3-none-any.whl)
into an empty private directory outside your app. Use Bash or Zsh, CPython
3.11+ with SQLite, and `shasum`. Review the
[pinned source](https://github.com/primitivesystemsdev/examples/tree/94b13c8f17561d102fb1238ca8667f8fd8db85fc/python).
Check the digest against a trusted copy before running the generator.

```sh
wheel=primitive_fastapi_forecast_demo-0.0.12-py3-none-any.whl
check_calculation_wheel() {
  printf '%s  %s\n' 'c665c846de26ef6bf7d94f356f125faaeb527d62a30742a388c83ee090ac0bd2' "$wheel" | shasum -a 256 -c -
}
check_calculation_wheel &&
  env -u PYTHONHOME PYTHONPATH="./$wheel" python3 -BPS -c 'from first_worker.scaffold import main; main()' my-worker --calculation
```

Open `my-worker/README.md` and try **Does this need a worker?** before
installing FastAPI. It times the synthetic timesheet without saving a job.
To save a batch, choose **Run in the terminal without FastAPI** in that
file or [use the API](#use-the-fastapi-endpoints). Keep one path per project.

### Run a batch without HTTP

**Already saved a batch?** Skip setup. Stay in its original folder on the same
disk, keep the saved revision and [check the receipt](#check-a-saved-batch).
Don't prepare or approve again.

**Already generated `my-worker/` with `--calculation`?** Skip the ZIP.
If you started FastAPI there, stay with the [API commands](#use-the-fastapi-endpoints).
For a fresh project, enter `my-worker/`. If `run_batch.py` is missing
(as in 0.0.1 and 0.0.6), save [run_batch.py](run_batch.py) beside `first_worker/`.
Never overwrite an existing helper. Review it and the timesheet, then
[choose your function](#try-an-existing-function-with-its-python-packages).

For a new batch, [download the example](https://github.com/primitivesystemsdev/examples/releases/tag/python-batch-fd581809) or use the
commands below. The ZIP includes `run_batch.py`, the timesheet and the
calculation. Use Bash or Zsh, `curl`, `shasum` and Python 3.11+ with SQLite.

```sh
batch=$(mktemp -d "$HOME/python-batch.XXXXXX") && cd "$batch" &&
  curl -qfsSL --proto '=https' --proto-redir '=https' -o first-python-batch.zip 'https://github.com/primitivesystemsdev/examples/releases/download/python-batch-fd581809/first-python-batch.zip' &&
  printf '%s  %s\n' '8cdaeef76607528f59d4707e7dfe33991bbdd9e341f00a73bc966911ae71dff0' first-python-batch.zip |
  shasum -a 256 -c - &&
  python3 -ISB -m zipfile -e first-python-batch.zip . &&
  cd first-python-batch && pwd -P
```

Stop on any error. The commands check the ZIP before extracting it.
Review `README.md`, `run_batch.py` and `first_worker/model.py` in the
printed folder. Stay there for the next step.

**Could your CSV change while the job waits?**
[Approve two shifts and add a third before pickup](#approve-a-small-csv-before-it-changes)
to see which rows the worker totals.

#### Try an existing function with its Python packages

For the built-in timesheet, [skip to preparation](#prepare-and-approve-one-batch).
For your own calculation, use a fresh `--calculation` project or [ZIP folder](#run-a-batch-without-http).
Keep it outside your app, source control and synced directories. No server
or package installation is needed.

**Your Python code runs with your permissions, without a sandbox.** Review
the function, imports, top-level code and environment. Use synthetic input.
A crash can repeat work. Leave out payments, messages and other side effects.

**No package installed?** [Try two shifts with a local package](#try-a-package-from-your-source-tree)
and check for a missing helper before saving a request.

If you need installed packages, activate your trusted virtual environment
and save its Python path. Check the printed path points into that environment.
Keep the path as printed, even if it's a symlink.

```sh
worker_python=$(python3 -ISB -c 'import sys; print(sys.executable)') &&
  printf '%s\n' "$worker_python"
```

In a local editor, replace the private `first_worker/model.py` with your
function and helpers, one `INPUT` and a `calculate` wrapper. For example,
if you already use Pydantic 2, these entries should total 150 minutes.

```python
from pydantic import PositiveInt, validate_call


@validate_call
def total_minutes(entries: list[PositiveInt]) -> int:
    return sum(entries)


INPUT = [30, 45, 75]


def calculate(entries):
    return {"minutes": total_minutes(entries)}
```

If the function is already installed in your environment, replace the imports
and function definition with your reviewed import, such as
`from private_totals import total_minutes`. Keep `INPUT` and `calculate`.
Avoid importing your app's entry point. For a [standard-library example](BATCH.md#use-your-own-calculation),
try counting timeouts.

Return 1–24 named integer totals. The worker checks `first_worker/model.py`
and `first_worker/local.py` for changes. It cannot check your interpreter
or installed packages. Keep those unchanged until the job finishes.

**Already have an `async def` report?** The CLI calls `calculate` synchronously.
Use `asyncio.run` in that wrapper to get the result. In a fresh batch folder,
replace `first_worker/model.py` with this example. It replays three approved
shifts through an async iterator so the worker needs no live database cursor.

```python
import asyncio

INPUT = (30, 45, 75)


async def total_minutes(rows):
    total = 0
    async for minutes in rows:
        total += minutes
    return {"minutes": total}


async def approved_rows(shifts):
    for minutes in shifts:
        yield minutes


def calculate(shifts):
    return asyncio.run(total_minutes(approved_rows(shifts)))
```

For a coroutine that takes a regular tuple, use `return asyncio.run(report(shifts))`
inside `calculate`. Keep this wrapper in the terminal worker, outside the
app's event loop. [Prepare and approve one batch](#prepare-and-approve-one-batch).
Use the standard-library pickup for this example. Expect `{"minutes": 150}`
from `status`, even after closing the terminal.

If you saw `coroutine ... was never awaited`, check `receipt` and `status`.
Keep the original folder unchanged and don’t approve that batch again.
Test the wrapper in a fresh folder with synthetic input.

**Already using Injex?** Keep one scope per day and save both totals in
one batch. In a freshly extracted batch folder, review the
[Injex worker example](https://github.com/vshulcz/injex/blob/0fe954ebd5c330fbcbe828697300a646186ee704/examples/worker.py)
and copy it to `first_worker/model.py`. Replace the final
`if __name__ == "__main__":` block with this.

```python
INPUT = {
    "monday": [("A", 45, 12000), ("B", 30, 9000), ("A", 45, 12000)],
    "tuesday": [("A", 15, 12000)],
}
calculate = run_worker
```

Use the **installed packages** pickup below with your Injex environment
(tested with 1.10.0). Expect `{"monday": 13500, "tuesday": 3000}` in cents.
Monday counts A once. Tuesday starts empty. If interrupted, check
`status` first. Retrying pending work recalculates both days. Conflicting
entries for A on the same day fail the batch. Make corrections in a new folder.

#### Prepare and approve one batch

Use one private folder on persistent disk per batch and one worker.
Only the worker imports the model. Prepare once.

```sh
revision=$(python3 -EBS run_batch.py prepare) &&
  echo "$revision" &&
  python3 -EBS run_batch.py status "$revision"
```

Save the folder and revision. Expect `ready`. Only if you approve this
batch and calculation, run `python3 -EBS run_batch.py approve "$revision"`
once. You can close the shell without seeing the reply.

#### Check a saved batch

After the process stops, run `python3 -EBS -m first_worker receipt` in that
same folder. Stop on error or a different revision. If only the `prepare`
reply was lost, save the revision from the receipt. Never extract another
ZIP over this folder. The 0.0.12 calculation project stops if setup left
the queue missing.

**Lost the `prepare` reply and see `ready`?** The 0.0.8 wheel and the
[earlier ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/python-batch-0e1ad15e)
can save the revision before creating the queue. In the original batch
folder, check that the queue exists before considering approval.

```sh
python3 -ISB - <<'PY'
import sqlite3
from contextlib import closing

try:
    with closing(sqlite3.connect("file:calculation.sqlite?mode=ro", uri=True)) as db:
        db.execute("SELECT key, stock, run, answer FROM demo LIMIT 0")
except sqlite3.Error:
    raise SystemExit("Stop. Cannot verify this queue. Keep the original folder.")
print("Queue found.")
PY
```

This only checks the table. Stop on error or if setup is still uncertain.
For a completed setup at `ready`, review the batch and approve only if you
haven't tried already.

For `unconfirmed`, stop the worker. Only if you verified that exact approval, run
`python3 -EBS -m first_worker receipt --recover SAVED_REVISION` with the
saved revision. This links an existing acceptance. Stop on failure.
Never approve again to recover a reply.

For `pending` or `succeeded`, check the original revision first. Replace
`SAVED_REVISION` with the value you saved. Stop for any other state.

```sh
revision=SAVED_REVISION
python3 -EBS run_batch.py status "$revision"
```

`status` can recover a saved answer even if `receipt` still says `pending`.
For `succeeded`, read the result and stop. Only if still `pending` and the
previous worker has stopped, choose **one** pickup command.

For the built-in timesheet or a standard-library function, run
`python3 -EBS run_batch.py work "$revision"`.

For installed packages, restore `worker_python` to the saved absolute path
if you opened a new shell. Lowercase `-s` skips the user site but allows
the virtual environment's packages. Uppercase `-S` hides them.

```sh
"$worker_python" -EBs run_batch.py work "$revision"
```

If the reply disappears, repeat the `status` command. Reading a saved
answer needs no application packages. Expect 75 minutes, 13,500 cents
and one duplicate for the built-in timesheet, or `{"minutes": 150}` for
the Pydantic example. If you see `Calculation failed or returned invalid totals`,
check the interpreter, flags and return values before retrying pending work.

Keep `calculation.sqlite` with the original files for recovery. Once the
answer matches, you can [add a router to your app](#add-a-worker-to-an-existing-fastapi-app)
for repeated requests. The trial stays separate.

#### Try a package from your source tree

The batch commands use `-E`, so setting `PYTHONPATH` to your app's `src/`
won't make a package available. Total two same-day shifts with a local
helper and no installation. Start in a [fresh batch folder](#run-a-batch-without-http).
Use only reviewed, side-effect-free code and synthetic data.

Create `private_totals/` beside `run_batch.py`. Save this helper as
`private_totals/minutes.py`.

```python
def minutes(clock):
    hours, remainder = map(int, clock.split(":"))
    return 60 * hours + remainder
```

Import the helper in `private_totals/__init__.py`.

```python
from .minutes import minutes


def total_minutes(shifts):
    return sum(minutes(end) - minutes(start) for start, end in shifts)
```

Replace the sample `first_worker/model.py` in this fresh folder.

```python
from private_totals import total_minutes

INPUT = [("09:00", "10:15"), ("13:00", "14:15")]


def calculate(shifts):
    return {"minutes": total_minutes(shifts)}
```

Check the three files before preparing the batch. This catches a missing
helper or syntax error without importing your code. It can't tell whether
every import will work at runtime. Stop on any error.

```sh
python3 -ISB - <<'PY' &&
from pathlib import Path

package = Path("private_totals")
for path in (package / "__init__.py", package / "minutes.py", Path("first_worker/model.py")):
    compile(path.read_bytes(), str(path), "exec")
PY
  revision=$(python3 -EBS run_batch.py prepare) &&
  echo "$revision" &&
  python3 -EBS run_batch.py status "$revision"
```

Save the folder and revision. Only if you see `ready` and approve those
files and shifts, run `python3 -EBS run_batch.py approve "$revision"` once.
Close the terminal, even if you lost the reply. Return to this folder in a
new shell and run `python3 -EBS -m first_worker receipt`. Stop on a different
revision. For `unconfirmed`, [check the original acceptance](#prepare-and-approve-one-batch).
Don't approve again.

For `pending` or `succeeded`, set `revision` to the saved value and run
`python3 -EBS run_batch.py status "$revision"`. Only if still pending with
no worker running, use `python3 -EBS run_batch.py work "$revision"`.
Repeat `status` for the saved result. Expect `{"minutes": 150}`.

For your own package, copy only its reviewed Python sources and adjust the
file list. Keep the copy unchanged. The worker checks `model.py` and
`local.py` for changes, but doesn't track imported helpers. If you need to
edit the originals while work waits, [stage a package snapshot](../../examples/python-project-job/README.md)
for your next batch.

#### Approve a small CSV before it changes

A shift ends while a report waits for a worker. Should that shift count?
Here the report covers only the two rows you approved. The worker checks
`first_worker/model.py` for changes. A filename in that model would still
let the worker read different rows later.

Run just the [ZIP setup](#run-a-batch-without-http) in a fresh private
folder. Keep that shell open. The next command creates a synthetic CSV
and replaces the original sample model. It copies the minutes into
`INPUT` as integers, so the worker never opens the CSV. Stop on any error.

```sh
python3 -ISB - <<'PY'
import csv
import hashlib
from pathlib import Path

model = Path("first_worker/model.py")
sample = "5980dcc0fb28bef1973c073cdbcbe75426ec3c7ba45000e1f79ddcb6cd366228"
original = hashlib.sha256(model.read_bytes()).hexdigest() == sample
if not original or model.is_symlink() or Path("calculation.sqlite").exists():
    raise SystemExit("Start in a fresh copy of the batch ZIP.")

with open("shifts.csv", "x", encoding="utf-8") as output:
    output.write("minutes\n30\n45\n")
with open("shifts.csv", newline="", encoding="utf-8") as source:
    minutes = tuple(int(row["minutes"]) for row in csv.DictReader(source))

model.write_text(
    f"INPUT = {minutes!r}\n\n\n"
    "def calculate(shifts):\n"
    '    return {"shifts": len(shifts), "minutes": sum(shifts)}\n',
    encoding="utf-8",
)
print(model.read_text(encoding="utf-8"))
PY
```

Check the printed function and `INPUT = (30, 45)`. Prepare once.

```sh
revision=$(python3 -EBS run_batch.py prepare) &&
  echo "$revision" &&
  python3 -EBS run_batch.py status "$revision"
```

Save the folder and revision. Only if you see `ready` and approve those
values and that function, run this once.

```sh
python3 -EBS run_batch.py approve "$revision"
```

After `pending`, add a 40-minute shift to the CSV before the worker starts.

```sh
printf '40\n' >> shifts.csv && cat shifts.csv &&
  python3 -EBS run_batch.py status "$revision"
```

The CSV now totals 115 minutes. If the same revision is still `pending`,
start one worker and read the saved answer.

```sh
python3 -EBS run_batch.py work "$revision" &&
  python3 -EBS run_batch.py status "$revision"
```

Expect `succeeded` with `{"minutes": 75, "shifts": 2}`. If a reply goes
missing, [check the original receipt](#prepare-and-approve-one-batch)
before doing anything else. Never approve again to recover a reply.

Keep the folder private. The input is now in the source file. For a small
CSV of your own, start a fresh batch with a copy named `shifts.csv` and
a `minutes` column of whole numbers. Skip the two lines that create the
sample CSV and the command that appends a shift. Review the new values
before approving.

### Use the FastAPI endpoints

Open `my-worker/README.md`. Its [two-terminal walkthrough](CALCULATION.md)
uses uv to install FastAPI. Try the timesheet unchanged. Save the receipt,
stop the server and run the worker separately. After restart, the original
path should return 75 minutes, 13,500 cents and one duplicate.

For a different calculation, create a fresh project and edit
`first_worker/model.py` before starting the API. The request carries no
code or batch. [Use the project environment](CALCULATION.md#use-a-different-calculation)
if your function imports installed packages. Keep the project and its
SQLite file private. The worker can repeat a calculation after a crash.

## Start from one verified wheel

To create the editable project without Git or a package install, download
[the Python wheel](https://github.com/primitivesystemsdev/examples/releases/download/python-worker-9da909ef/primitive_fastapi_forecast_demo-0.0.6-py3-none-any.whl)
to an empty private directory outside other projects. Open that directory in Bash
or Zsh with `shasum` and CPython 3.11+ with SQLite. Review the
[pinned source](https://github.com/primitivesystemsdev/examples/tree/9da909eff68867b515793ddbb643481c81f77ea4/python)
before running it. Use a trusted copy of these instructions. SHA-256
detects a damaged download. It cannot establish who published it.

```sh
wheel=primitive_fastapi_forecast_demo-0.0.6-py3-none-any.whl
check_forecast_wheel() {
  printf '%s  %s\n' 'ff016110e9b5cfc81028df3cd34ffe933176915365d52c9565eb5b7421f7c0d5' "$wheel" | shasum -a 256 -c -
}
check_forecast_wheel &&
  env -u PYTHONHOME PYTHONPATH="./$wheel" python3 -BPS -c 'from first_worker.scaffold import main; main()' my-worker
```

The temporary `PYTHONPATH` lets Python read this generator from the wheel.
It uses only the standard library. Setup refuses an existing destination
and starts no job. After success, open `my-worker/README.md`. Follow
**Run the worker without HTTP** for an offline trial, or use the FastAPI
steps to install dependencies. Both paths save private data in
`first-worker.sqlite`. Use a separate project for each.

This wheel includes [local receipt recovery](PROJECT.md#recover-a-missing-local-receipt).
The older Git pins below do not include that command. If you used
0.0.0, [recover in your original project](https://github.com/primitivesystemsdev/examples/releases/tag/python-worker-db3a27de).

If you prefer uvx, keep the variable and function above and replace the
last two lines with this command. uvx can download the API dependencies
even for project creation.

```sh
check_forecast_wheel &&
  env -u PYTHONPATH -u PYTHONHOME uvx --isolated --from "./$wheel" primitive-forecast-init my-worker
```

## Try it from GitHub with uv

Already started a forecast? Keep its original wheel, helper and database.
Use `run_local_forecast receipt` in that directory before changing versions.

Review the [source](https://github.com/primitivesystemsdev/examples/tree/9da909eff68867b515793ddbb643481c81f77ea4/python) and download [this wheel](https://github.com/primitivesystemsdev/examples/releases/download/python-worker-9da909ef/primitive_fastapi_forecast_demo-0.0.6-py3-none-any.whl) to a new private directory outside your app. No project setup is needed. Use Python 3.11+ with SQLite, `shasum` and [uvx](https://docs.astral.sh/uv/guides/tools/). Even `receipt` needs the API dependencies cached or available to download.

In **both terminals**, open that same directory and define this Bash or Zsh helper. Keep the wheel and `first-worker.sqlite` there. The database holds both local grants.

```sh
run_local_forecast() {
  local wheel=primitive_fastapi_forecast_demo-0.0.6-py3-none-any.whl
  printf '%s  %s\n' 'ff016110e9b5cfc81028df3cd34ffe933176915365d52c9565eb5b7421f7c0d5' "$wheel" |
    shasum -a 256 -c - >&2 &&
    env -u PYTHONPATH -u PYTHONHOME uvx --isolated --from "./$wheel" primitive-forecast "$@"
}
```

The helper checks the wheel before each run. It writes the check to stderr so you can capture the JSON from `receipt` and `work`. Without clearing `PYTHONPATH`, even `uvx --isolated` can import another project's `first_worker`. The wheel pins the sample code only.

1. In terminal 1, run `run_local_forecast serve`.
2. In terminal 2, run `run_local_forecast status`. Expect `ready` with 300 units. Save the GET path and its final segment, the revision. Only with approval, run `run_local_forecast approve-local` once. Expect HTTP 202 with that path in `Location`.
3. Stop terminal 1's server with Ctrl+C. In terminal 2, run `run_local_forecast receipt`. Check for the same revision and `pending`. Run `run_local_forecast work` while the API is down.
4. Restart `run_local_forecast serve`. In terminal 2, at least five seconds after approval, run `run_local_forecast status`. Expect `succeeded` at the original path with 49,415 stockouts.

**Lost the approval reply?** Stop the API and worker. Run `run_local_forecast receipt` in the original directory. It reads the last saved state without refreshing it. Match the revision to the one you saved before approval. Never approve again to recover a reply.

- For `succeeded`, restart the API and check status. Stop without another pickup.
- For `pending`, skip recovery and resume with step 3.
- Only for `unconfirmed`, confirm you approved this exact revision. Substitute the saved revision in `run_local_forecast receipt --recover REVISION` to link an existing local acceptance. Follow the returned state above. Exit 0 can mean it was already linked.
- For any other state, a mismatched revision, uncertain approval or failed recovery, stop and review.

## Keep a pending request with its calculation

On first setup the worker records the version of `first_worker/local.py` and the optional `first_worker/model.py`. If either changes before pickup, restore the original files and restart. [Check the saved revision](PROJECT.md#if-the-calculation-changes) before resuming. Keep other imports and packages stable. Test your edits in a new folder.

If a previous version created your database, use that same version to finish any pending requests. A database without a saved calculation version cannot establish which files you approved. You can still read finished results.

## Create an editable project

For an editable project with `receipt`, [use the verified wheel](#start-from-one-verified-wheel). To reproduce the [older Git setup](../../skills/first-fastapi-worker/SKILL.md#reproduce-the-earlier-git-project), review [the older source](https://github.com/primitivesystemsdev/examples/tree/835102e4cc923c1a227e8373bdd17cffe2340f5c/python) first. This version lacks `receipt`. With uv and Git, choose a **new** folder outside existing workspaces and run these commands from its parent.

```sh
uvx --isolated --from 'git+https://github.com/primitivesystemsdev/examples.git@835102e4cc923c1a227e8373bdd17cffe2340f5c#subdirectory=python' primitive-forecast-init my-worker
```

Only after setup succeeds, run `cd my-worker`.

The generator writes [the project](PROJECT.md) without starting a job. It refuses existing destinations. Pick one of the two paths below. To try both, generate a fresh folder for each because they use the same `first-worker.sqlite` file.

**Without a web server**, open the “Run the worker without HTTP” section in the generated `README.md`. Use Python 3.11+ to save, approve and run a forecast in separate processes.

**With FastAPI**, open the new project in two terminals. In the first, install once and use the local environment for this walkthrough. Stop on errors.

```sh
uv venv .venv &&
  uv pip install --python .venv/bin/python --only-binary :all: -r pyproject.toml
```

```sh
.venv/bin/python -E -m first_worker serve
```

In the second, run `.venv/bin/python -E -m first_worker status`. Save the GET path before approval. Follow the [FastAPI skill](../../skills/first-fastapi-worker/SKILL.md#run-the-sample) to approve one forecast and finish it after shutdown. For a lost reply in the wheel project, [check the receipt](../../skills/first-fastapi-worker/SKILL.md#recover-without-a-second-request). Edit `first_worker/app.py` to add your own routes.

### Include the PDF script

For a downloadable report, add `--with-pdf` before the new directory name in the pinned command above. See the [complete command for a fresh project](../forecast_pdf/README.md#include-the-script-when-creating-a-project).
This adds `forecast_pdf.py` and ignores the generated `stock-risk.pdf` in Git.
Follow the generated README to [start the worker before approval](PROJECT.md#start-the-worker-before-approval)
or [export a finished report](PROJECT.md#save-a-pdf-with-the-api-stopped).
The app still has the same dependencies. For an older project,
[add the script separately](../forecast_pdf/README.md#add-one-file).

### Keep local edits with Copier

Use [Copier](https://copier.readthedocs.io/en/stable/) with pip if you want to merge later template changes into your own Git project. Review [copier.yml](../../copier.yml) and the [tested template](https://github.com/primitivesystemsdev/examples/tree/835102e4cc923c1a227e8373bdd17cffe2340f5c/python). In Bash or Zsh, start outside existing workspaces.

```sh
STARTER_SHA=835102e4cc923c1a227e8373bdd17cffe2340f5c
if [[ ${STARTER_SHA:-} =~ ^[a-f0-9]{40}$ ]]; then
  mkdir -m 700 my-worker &&
    copier copy --vcs-ref="$STARTER_SHA" gh:primitivesystemsdev/examples my-worker
else
  echo 'Set STARTER_SHA to the full commit SHA first.' >&2
fi
```

Copier writes the same seven Python modules and records the commit in `.copier-answers.yml`. It runs no setup tasks. Open `my-worker/README.md` to try the forecast and see how to bring in updates after committing your edits.

## Run from a checkout

Only installation needs internet access for this route. Already have this repository? Start at terminal 1. For a small checkout, run these commands first.

```sh
git clone --depth 1 --filter=blob:none --sparse https://github.com/primitivesystemsdev/examples.git forecast-demo
cd forecast-demo
git sparse-checkout set python jobs
git rev-parse HEAD
```

This clone follows the default branch, so its commit can differ from the uvx pin. Review the code at the printed commit before continuing.

## Terminal 1 — serve the API

Start at the repository root. Use a clean working directory without a previous `python/first-worker.sqlite` database.

```sh
cd python
python3 -m venv .venv
.venv/bin/python -m pip install --only-binary=:all: fastapi==0.168.3 uvicorn==0.58.0
.venv/bin/python -m first_worker serve
```

## Terminal 2 — approve one local calculation

From the same repository root, check the stock. Run the second command only to approve this synthetic forecast with seed 41.

```sh
cd python
.venv/bin/python -m first_worker status
.venv/bin/python -m first_worker approve-local
```

The first GET shows `ready`. The POST returns `202`, a `Location` like `/forecasts/<revision>` and `Retry-After: 5`. The job and its receipt are saved. No worker has picked it up. After five seconds, run `.venv/bin/python -m first_worker status` again. HTTP 200 with `pending` means the status read worked and the result is still outstanding.

**Stop the API with Ctrl+C in terminal 1.** In terminal 2, run the worker once.

```sh
.venv/bin/python -m first_worker work
```

If you miss the output, repeat `work` in the same directory. It returns the saved result for this revision, even if a background task finished first. It leaves other requests alone. If you see `ready` or `unconfirmed`, check status before approving anything.

Restart `.venv/bin/python -m first_worker serve` in terminal 1. In terminal 2, use only GET.

```sh
.venv/bin/python -m first_worker status
```

The path stays the same even though the server picks a new loopback port. Expect `succeeded` with 49,415 stockout months and 1,319,085 units of total unmet demand. If you lose the POST response, check status first. An `unconfirmed` request needs review before any explicit retry.

## Give a dashboard the result without the queue

A viewer only needs the answer. Keep `first-worker.sqlite` and its local
grants in your project. Publish a small JSON file in a separate folder.

Use [a fresh wheel project](#start-from-one-verified-wheel) or the checkout
above. Follow the FastAPI steps through one approved local job and HTTP 202.
Stop the API. In the same directory, use this **instead of** the ordinary
`work` command, with Bash or Zsh and one writer.

```sh
(
  umask 077
  mkdir report &&
    python3 -EBS -m first_worker work > report/result.tmp &&
    mv report/result.tmp report/result.json
)
```

Check the file with `python3 -m json.tool report/result.json`. Give the
viewer only this file. Expect `"trials": 100000`,
`"stockouts": 49415` and `"totalShortfall": 1319085` with the default input.
The rename happens in one directory, so the viewer sees a complete file.
If the worker stops early, ignore `result.tmp`. Check the local receipt
before repeating `work` in the project with a fresh output directory.
Replaying a completed revision prints its saved answer. The viewer never
needs to approve work. Keep the report private too.

### Read the report in Streamlit

Once the worker exits, copy just the answer to the viewer. In a separate
private directory, save
the finished `result.json` alongside [`main.py` from our Streamlit demo](https://github.com/primitivesystemsdev/pythonguis-examples/blob/fbf05f698140394955043e863c3c79556e487f44/streamlit/demos/background-result/main.py).
Review the script. It looks for the file beside itself. Leave the database
and the rest of the worker project where they are.

In the viewer directory, use an empty Python 3.11+ virtual environment.
Installation downloads packages.

```sh
python -m pip install streamlit==1.69.0 &&
python -m streamlit run main.py --server.address 127.0.0.1
```

Expect the same three numbers after you stop and restart Streamlit.
Anyone who can open the page sees the same answer. This example uses
synthetic stock data. It does not check who owns the result.

## Start the worker before approval

From a checkout where `python3 -m first_worker work --help` lists
`--wait-for-approval`, start the API as above and check that the forecast
is `ready`. In a separate terminal in the same `python` directory, run

```sh
python3 -m first_worker work --wait-for-approval 60
```

Leave it open. When ready, approve once from terminal 2. The worker reads
SQLite locally, so the API can stop after the 202.
It prints the result JSON and exits after this one revision. A completed
revision returns its saved result. Keep `--background-tasks` off and run
only one worker.

Choose 1 to 3,600 seconds to observe approval. The calculation can finish later.
Exit 3 means this worker started nothing before the deadline. Check status
before deciding whether to run `work` again. Ctrl+C or SIGTERM stops the
worker. It never approves or retries. Older pinned projects still support
the original `work` step. The separate `status --wait` command only reads
HTTP status.

## Can FastAPI BackgroundTasks pick up the job?

[Choose when to stop the app](https://primitivesystemsdev.github.io/examples/fastapi/) or [run the comparison with Uvicorn](../../worker-pilot/fastapi/README.md). See what a separate worker can recover after the callback stops.

For a small, repeatable calculation, try this **instead of** the server
command in terminal 1. Start with a fresh demo and use the same approval
command in terminal 2.

```sh
.venv/bin/python -m first_worker serve --background-tasks
```

FastAPI sends the 202 after SQLite saves the request and receipt. It then
tries to calculate that revision in the API process. After five seconds,
use `status` to check the original URL. Normally you can see `succeeded`
without running a separate worker.

To wait from a script, let the first `Retry-After` interval pass after approval.
Run this in a checkout or Copier project with the server running.

```sh
.venv/bin/python -m first_worker status --wait 60
```

For an editable uv project, use `uv run python -m first_worker status --wait 60`.
The direct CLI accepts `run_local_forecast status --wait 60`.
The first GET runs immediately. Later checks follow `Retry-After`. Stdout has JSON on
success and is otherwise empty. Exit 0 means succeeded and 3 means no final state
before the deadline, so you can wait again. Exit 1 means stop and check `status`,
including for `ready` or `unconfirmed`. Waiting never approves or runs a forecast.

An abrupt stop can lose the callback, even after the calculation starts.
Restarting the API leaves unfinished work `pending`. If the callback has
stopped, run `.venv/bin/python -m first_worker work` once, then check
`status`. You don't need another POST. A graceful shutdown can wait
for callbacks, so Ctrl+C may leave a completed result.

For sustained CPU work, keep the separate worker. Background tasks share
the API process and provide no automatic retry after a crash.

## Use the pattern in an app

To reuse the HTTP routes, keep [the router](../forecast_routes.py), [receipt storage](../forecasts.py) and [Inventory client](../inventory_api.py) together. The [FastAPI app](app.py) shows where to connect the two dependencies. Identify the owner from your session on every read. Require separate permission for the exact revision and any spend on POST, with CSRF protection where applicable. Keep polling bounded and [follow the server delay](../README.md#how-do-i-poll-after-fastapi-returns-202).

The command-line client and server share `first-worker.sqlite` in the working directory. Anyone who can read it has both local grants. Keep it private and use one demo server. Replace the demo grants before serving users.

The [local worker](local.py) runs the seeded calculation from [inventory.ts](../../jobs/inventory.ts) in Python. Interrupting it before the result is saved leaves the job available for another `work`. Two workers could repeat the calculation. Use this pattern only for repeatable work with no external effects. For a hosted version, [connect a reviewed development project](../README.md#connect-a-development-project) separately. A hosted POST can use credit. Primitive runs the TypeScript job. Python stays in your app.
