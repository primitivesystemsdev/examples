# Open the same PDF after the worker exits

Save a year of synthetic sales for shop 7, close the terminal and finish
the report later. SQLite keeps the PDF bytes so another download doesn’t
render a new document. The ZIP contains only source, this guide and the license.

**Already started or lost a reply?** Skip setup and save. [Check the original
request](#check-the-original-request) first. Keep `sales.sqlite`, its journal
and `sales_jobs/` together. A fresh extraction can’t recover a request.

## Save once

Use Python 3.11+ with SQLite, Bash or Zsh and a private local disk with hard
links on macOS or Linux. Extract once into a new private folder on that disk.
Open a terminal inside `fastapi-pdf/`. The `sales_jobs/` package is ready.
Review the code and record the path printed by `pwd`. Stop on any error.

```sh
pwd -P
python3 -EBS -m sales_jobs.demo save
```

Expect `pending`. Keep the calculation and input hashes. Close the terminal.

## Check the original request

Open a terminal in the **same** `fastapi-pdf/` folder. Check the path and run
this after a restart, a missing reply or a worker exit.

```sh
python3 -EBS -m sales_jobs.demo check
```

- **Missing request, error or unexpected hashes** — stop and keep the files.
  Never save again to find out.
- **Already succeeded** — [read the PDF](#read-the-pdf).
- **Pending** — a worker could still be running. If active or unsure, wait
  and check again. Only continue with matching hashes and no active worker.

## Run one approved calculation

In the same directory, use a clean environment with `fpdf2==2.9.1` installed.
The command works offline. It runs the code with your permissions.

```sh
python -EsB -m sales_jobs.demo work
```

If you need the dependency, with permission to download packages use this
**instead** of the command above.

```sh
uv run --isolated --no-project --with fpdf2==2.9.1 python -EsB -m sales_jobs.demo work
```

[Check again](#check-the-original-request) even if the worker printed
`Saved.`. If still pending, investigate before another attempt.

## Read the PDF

Only after `succeeded`, keep the hash on the `saved PDF` line. Reading uses
only Python and SQLite. If `sales.pdf` already exists, move it aside first.
The command refuses to overwrite it.

```sh
python3 -EBS -m sales_jobs.demo download
```

Match the printed SHA-256 to the saved PDF hash. Open `sales.pdf`. Expect
**1,584 units** over 365 days, with 7 on day 365. Move the file aside and
download again to verify the same hash without starting another worker.

## Check FastAPI without opening a port

This optional test discards the 202 reply, stops the worker after commit,
checks every PDF line and refuses a different owner. It uses a temporary
database. With permission to download packages, run it from this folder.

```sh
uv run --isolated --no-project --with fastapi==0.168.3 --with httpx==0.29.0 \
  --with fpdf2==2.9.1 --with pypdf==7.4.2 python -EsB -m unittest -v sales_jobs.check_report
```

For an app, [mount the download route](https://github.com/primitivesystemsdev/examples/blob/main/python/fpdf_report/README.md#add-the-download-to-an-existing-fastapi-app)
with your own sign-in and approval checks. The receipt also contains the PDF.
Keep both routes private and the entire JSON result within 64 KiB.
