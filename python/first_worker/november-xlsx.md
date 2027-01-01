# Give one buyer a filtered workbook with a download deadline

A buyer needs just the November rows worth at least 900 cents. A filter
inside Excel can leave the other rows in the file. Build a separate
workbook with only the 9,729 matching rows. Keep the original row numbers.

This optional route uses the [Full Stack FastAPI Template’s sign-in](full-stack-fastapi.md#move-a-sales-total-out-of-backgroundtasks).
Use it on its own or alongside the May report. The API never runs a job.

Already started? [Check the files you have](#already-have-a-workbook) first.

**New trial without a checkout?** [Download the November example](https://github.com/primitivesystemsdev/examples/releases/download/fastapi-november-xlsx-v1/fastapi-november-xlsx-v1.zip)
and [check its SHA-256](https://github.com/primitivesystemsdev/examples/releases/tag/fastapi-november-xlsx-v1).
Follow the included README through the in-memory download check. Then
[skip to mounting the route](#mount-beside-the-sales-routes). Keep the
filtered file and the digest printed when you created it.

## Already have a workbook?

The checker expects 9,729 specific orders from the unchanged November
starter. Keep other workbooks out of this sample. Skip setup and the
request. Wait for writers to stop.

- **Full `sales.xlsx` and its receipt.** In the original `first-export/`,
  run `../.venv/bin/python -EsB save_xlsx.py --check november 2026-11`.
  Stop unless you see 100,000 rows and 49,796,904 cents. If the filtered
  file is absent, [filter once](#filter-once). Keep the full workbook private.
- **Filtered `november-900.xlsx`.** [Check every row](#check-before-sharing)
  using the digest saved when you filtered. Skip the filter.
- **Downloaded copy.** Compare `shasum -a 256 november-900.xlsx` with the
  original digest from the operator. A ready status or matching size
  cannot verify your copy. If the digest is missing or differs, stop
  and keep the files for review.

Lost an earlier reply? Use the [ZIP recovery steps](november-xlsx/README.md#lost-a-reply)
or the [checkout walkthrough’s lost-reply steps](../../docs/verify-a-job-output.md#build-a-workbook-after-the-request-ends).
Only the ZIP includes `check-csv.mjs` in this setup.

## Prepare the file outside FastAPI

Follow [the Excel walkthrough](../../docs/verify-a-job-output.md#build-a-workbook-after-the-request-ends)
through `--check` for the unchanged November sample.

### Filter once

In the original `first-export/`, use [november_xlsx.py](november_xlsx.py) and
[check_november_xlsx.py](check_november_xlsx.py) from the ZIP or copy them from the
checkout without overwriting files. Run the filter once.

```sh
../.venv/bin/python -EsB november_xlsx.py
```

Keep the SHA-256 printed for `november-900.xlsx`. The filter checks the
original receipt and every row. It reads this trusted workbook in memory,
keeps just the matching rows and writes a new file. It
refuses to replace a file. If the reply goes missing, keep the output for
review. Never approve a digest just because you found it beside a file.

## Check before sharing

In the original `first-export/`, substitute the saved digest. The ZIP
setup already installed the packages. For the checkout, install the
missing test dependencies first. Stop on any error.

```sh
../.venv/bin/python -m pip install --only-binary=:all: fastapi==0.168.3 httpx==0.29.0
```

Run this check for either setup.

```sh
../.venv/bin/python -EsB check_november_xlsx.py FILTERED_SHA256
```

Expect 9,729 rows. The test checks each order, ownership, expiry,
revocation and a damaged copy. Stop on any error or missing digest.

## Mount beside the sales routes

Use a fresh private directory outside static files. Put only
`november-900.xlsx` there and give the API read access. Keep the queue
and full workbook off the web server. Copy `november_xlsx.py` and
`check_november_xlsx.py` beside `app/` in the development backend.

Set `NOVEMBER_CHECK_PYTHON` to the absolute path of a trusted Python
interpreter on the API host with the [test packages](november-xlsx/README.md#save-the-request).
Use the virtual environment’s `bin/python` path. At startup, a separate
process checks every row before the app registers either route. A missing
checker, a failed check or a 60-second timeout stops startup. Test this
in development with the original synthetic workbook only.

The starter has no account system. A server operator must approve the
filtered file for one active test user. Set the absolute directory, that
user’s UUID, an absolute expiry in UTC Unix seconds and the approved digest
in the server environment. Keep the same deadline across restarts. In
`app/api/main.py`, after checking the routes are unused, add

```python
if settings.FASTAPI_ENV == "development":
    import os
    from uuid import UUID

    from app.api.deps import get_current_user
    from november_xlsx import Approval, checked_november_sales

    if directory := os.environ.get("NOVEMBER_DIRECTORY"):
        november = Approval(
            UUID(os.environ["NOVEMBER_OWNER"]),
            int(os.environ["NOVEMBER_EXPIRES_AT"]),
            os.environ["NOVEMBER_SHA256"],
        )
        api_router.include_router(
            checked_november_sales(
                directory, get_current_user, november,
                python=os.environ["NOVEMBER_CHECK_PYTHON"],
            ),
            prefix="/sales", tags=["sales"],
        )
```

As that user, GET `/api/v1/sales/exports/november`. Resolve `download`
relative to the status URL and GET it with the same sign-in. Both routes
check ownership, expiry and the filtered bytes. Expect 404 for another
user, 410 at expiry and 409 for a missing or changed file.

Static config changes require a restart. For live grants, verify every
workbook before approval and use `november_sales` with a synchronous lookup
that returns the saved approval or `None` on each request. Reads run in
FastAPI’s thread pool and buffer up to
512 KiB per request. Keep response bodies, cookies and approvals out of
logs. Expiry stops new downloads. It cannot recall a copy or delete files.
