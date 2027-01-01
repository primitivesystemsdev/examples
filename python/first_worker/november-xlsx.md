# Give one buyer a filtered workbook with a download deadline

A buyer needs just the November rows worth at least 900 cents. A filter
inside Excel can leave the other rows in the file. Build a separate
workbook with only the 9,729 matching rows. Keep the original row numbers.

This optional route uses the [Full Stack FastAPI Template’s sign-in](full-stack-fastapi.md#move-a-sales-total-out-of-backgroundtasks).
Use it on its own or alongside the May report. The API never runs a job.

## Prepare the file outside FastAPI

Follow [the Excel walkthrough](../../docs/verify-a-job-output.md#build-a-workbook-after-the-request-ends)
through `--check` for the unchanged November sample. In that private
`first-export/`, copy [november_xlsx.py](november_xlsx.py) and
[check_november_xlsx.py](check_november_xlsx.py) without overwriting
existing files. Run the filter once.

```sh
../.venv/bin/python -EsB november_xlsx.py
```

Keep the SHA-256 printed for `november-900.xlsx`. The filter checks the
original receipt and every row. It reads this trusted workbook in memory,
keeps just the matching rows and writes a new file. It
refuses to replace a file. If the reply goes missing, keep the output for
review. Never approve a digest just because you found it beside a file.

For an in-memory test, substitute that saved digest below. The install
downloads two packages and their dependencies into the trial environment.

```sh
../.venv/bin/python -m pip install --only-binary=:all: fastapi==0.168.3 httpx==0.29.0 &&
../.venv/bin/python -EsB check_november_xlsx.py FILTERED_SHA256
```

Expect 9,729 rows. The test uses two synthetic users, restarts the app
and checks expiry, revocation and a damaged copy.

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
