# Download a Django forecast after the page closes

A buyer approves a forecast for item 42. The save reply never reaches the page.
A worker finishes after Django exits, and its reply is lost too. Recover the CSV
from the original count without a second approval.

## Try it locally

Use Python 3.12+ with SQLite. From the extracted folder or repository root, start
with a fresh virtual environment. Only the Django installation needs a download.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install --only-binary=:all: Django==6.1.4
cd python
../.venv/bin/python -B -m stock_reports.panel_demo --csv forecast.csv
```

The demo uses Django’s test client with a synthetic staff owner and CSRF checks.
Three Python processes approve, run the calculation and collect the file.
Expect a pending report followed by this row. The capture time varies.

```csv
item,captured,stock,trials,stockouts,shortfall
42,2026-01-01T00:00:00+00:00,300,100000,49415,1319085
```

The demo removes both temporary databases. It refuses to replace a file.
Omit `--csv forecast.csv` to print the result only. Each invocation starts a new
synthetic example. No server, account or JavaScript is needed.

To check owner access, rollback and changed input, run the tests from `python/`.

```sh
../.venv/bin/python -B -m django test stock_reports.tests --settings=stock_reports.test_settings --parallel=1
```

## In an existing development app

Already approved a count? Reopen its page as the same owner. If the receipt is
uncertain, inspect that report in admin before retrying. Do not create a new count.

Follow the [Django setup and htmx example](https://github.com/primitivesystemsdev/examples/blob/main/python/stock_reports/README.md#approve-a-local-report-and-come-back-for-its-csv).
The local panel reads the worker’s saved result on one private disk. A plain
link checks it on demand. On an existing htmx 2 page, the fragment also checks
while pending for up to five minutes after approval. A GET never starts work or
updates the admin row. Keep the test settings and synthetic login out of your app.
