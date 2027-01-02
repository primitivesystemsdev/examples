# How do I download the same PDF after FastAPI restarts?

The [fpdf2 FastAPI example](https://github.com/py-pdf/fpdf2/blob/0f93ef04746d01484105dbffa1f2fa06cfcba687/docs/UsageInWebAPI.md#fastapi)
returns a PDF directly. For a quick report you can afford to lose, keep
[`sales_pdf`](calculation.py) in the request.

**Need the file after closing the tab?** Save the counts before returning
202. Run fpdf2 in a separate process and commit the PDF bytes with the result.

A fresh render can have a different creation date, so the same counts can
produce a different SHA-256. If the connection drops just after commit, the
next download uses the saved bytes and their hash still matches.

This guide runs on one machine with SQLite and a private persistent disk.
If you already have a queue that meets your deadline, keep it.

## Try one year without a web server

Use Python 3.11+, Bash or Zsh, and a local macOS or Linux disk with hard links.
Start in the root of a reviewed examples checkout. The worker command uses
uv to download fpdf2 into an isolated environment. Reading needs only Python.

**Already started?** Return to the original folder and run only `check` first.
Keep the database, journal, package and original counts together. A new folder
cannot recover your report. If a receipt might be missing, never run `save`
again to find out.

**New trial without a checkout?** Get the [source ZIP and checksum](https://github.com/primitivesystemsdev/examples/releases/tag/fastapi-pdf-015db4a6).
Verify `fastapi-pdf.zip` against `SHA256SUMS` and follow the [ZIP guide](ZIP.md).
Skip the checkout steps below.

For a new trial from a checkout, copy the [SQLite worker](../first_worker/app_jobs/jobs.py)
and this calculation into a fresh package. Stop on any error.

```sh
trial="$HOME/sales-trial"
mkdir -m 700 "$trial" &&
mkdir -m 700 "$trial/sales_jobs" &&
cp python/first_worker/app_jobs/{__init__,jobs,routes}.py "$trial/sales_jobs/" &&
cp python/fpdf_report/{api,calculation,check_report,demo,report}.py "$trial/sales_jobs/" &&
cd "$trial"
```

Save one request for shop 7 and keep the two hashes for the calculation and input.

```sh
python3 -EBS -m sales_jobs.demo save
```

Close the terminal. In a fresh one, check the same request in the original folder.

```sh
cd "$HOME/sales-trial" && python3 -EBS -m sales_jobs.demo check
```

Only for `pending` with matching hashes and no active worker, run the approved job.

```sh
uv run --isolated --no-project --with fpdf2==2.9.1 python -EsB -m sales_jobs.demo work
```

Even if that reply disappears, run `check` again. For `succeeded`, download
the saved file. The SHA-256 must match the **saved PDF** line.

```sh
python3 -EBS -m sales_jobs.demo check
python3 -EBS -m sales_jobs.demo download
```

Open `sales.pdf`. Expect 1,584 units over 365 days, ending with 7 on day 365.
Move the first download before saving another copy. The worker can repeat
a calculation interrupted before commit. Keep external effects out of it.

## Add the download to an existing FastAPI app

Follow the [app setup](../first_worker/app_jobs/README.md#connect-your-existing-app)
for authentication, approval and persistent storage. Use the `sales_jobs`
package above with a **new** database outside the release directory. Initialize
it once with `Jobs(database).init()` from `sales_jobs.jobs`. Use the same
absolute path for the app and worker. If the database or any of its
`-journal`, `-wal` or `-shm` files already exist, stop before initialization.
Check the original request and keep those files together.

```python
from sales_jobs.api import sales_reports

app.include_router(sales_reports(database, current_owner, approved, original))
```

- `current_owner` checks access on every request and returns a stable positive
  integer or UUID. Keep the app’s normal request size and CSRF controls.
- `approved(owner, key, revision, batch)` must confirm an explicit grant for all
  four values. Save them on your server before submission. Freeze the reviewed
  environment too. The revision covers only `calculation.py`.
- `original(owner, key)` returns the retained `(revision, batch)` even after
  submission permission expires. Use the original counts, never today’s sales.

The terminal trial saves 365 days. To try the three days from the fpdf2
example, approve that snapshot for the signed-in owner under `march`.
If you already tried to submit it, skip the POST.

POST `{"units":[4,7,2]}` to `/reports/march`. After a lost reply, GET that URL
as the same owner. If the receipt is missing or unexpected, stop and keep the
database. Never POST again to find out. Match the input hash and revision
before doing any work.
For one confirmed pending request, an operator can run this in the approved
worker environment with the original owner and key.

```python
from sales_jobs.jobs import Jobs

revision, batch = original(owner, key)
Jobs(database).work_approved(owner, key, revision, batch)
```

GET `/reports/march/sales.pdf` after success. Expect 13 units over 3 days,
ending with 2 on day 3. Match the file’s SHA-256 to `result.sha256` in the
JSON receipt. A pending download returns 409. Another owner with no such
report gets 404. The standard JSON receipt **also contains the PDF** as base64. Protect both routes and avoid logging
response bodies. Keep the complete JSON result within the worker’s 64 KiB
limit. For larger PDFs, use private object storage and save a reference with
the size and digest. An oversized result leaves this request pending.

## Check the API without opening a port

From the trial folder, run the [test](check_report.py) with the 365-day
synthetic data in a temporary database. It discards the HTTP 202, stops the
worker after commit and checks every line in the saved PDF. Two downloads
must match those bytes exactly.

```sh
uv run --isolated --no-project --with fastapi==0.168.3 --with httpx==0.29.0 \
  --with fpdf2==2.9.1 --with pypdf==7.4.2 python -EsB -m unittest -v sales_jobs.check_report
```
