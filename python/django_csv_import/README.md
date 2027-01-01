# Import a CSV after Django returns 202

A reviewer uploads five invoices, loses the reply and opens the same
request again. The worker stops after inserting all five rows. How many
will the next worker insert?

Try it with **Django and django-import-export**. The web request stores the
original CSV. A management command groups the invoices, finds the fewest
that can cover each payment exactly and commits the lines and receipt
together. Stop the worker before commit and the database rolls back both
writes. The original upload is still pending.

**Already sent the file?** [Check the original request](#check-the-original-request).
Lost the request ID? [Find the original upload](#find-an-import-after-closing-the-tab) with your CSV.
If you saved the two lines from the [upload page](#upload-five-invoices),
paste them on that page and use **Check receipt**. Keep the original file.
For a preview, go back to `/imports/preview/` instead.

**Starting without a project?** For a fresh trial, download
[`django-invoice-import.zip`](https://github.com/primitivesystemsdev/examples/releases/download/django-invoice-import-7143c6d0/django-invoice-import.zip)
and verify its [SHA-256](https://github.com/primitivesystemsdev/examples/releases/download/django-invoice-import-7143c6d0/SHA256SUMS)
before extracting. Expect
`dcd0bf6dc0a4b3dd387c6a61fcd0941c792447e325130a29d409db59fdf40648`.
Extract into a new private folder and open `django-invoice-import/README.md`.
Older copies without `try_local/` still support [the restart exercise](#try-a-restart).

Already have the app files? [Start the local app](try_local/README.md)
with Python 3.14 and SQLite. After sign-in, use `/imports/preview/` to
[review the matches first](#preview-before-importing). Stay on `/imports/`
only if you want the worker to import the file without another confirmation.

## Try a restart

Use a clean virtual environment with Python 3.14 and SQLite. From the
repository root or the extracted `django-invoice-import/` directory, run

```sh
python -m pip install --only-binary=:all: Django==6.1.4 django-import-export==4.4.8 &&
cd ./python &&
python -B -m django_csv_import.demo &&
python -B -m django_csv_import.check
```

The [demo](demo.py) uses a temporary database, two test users and two
short-lived worker processes. It makes one POST through Django’s request
factory, discards the response body and checks the original URL. No server,
account, broker or hosted run is needed.

- **After the first worker exits** you should see `pending` with zero committed rows.
- **After the next worker runs** North has five lines. March needs two invoices
  (50 + 75 cents) and April needs two (60 + 60). South gets 404 for North’s
  request. Another pickup returns `idle`.

Only the first demo child deliberately exits mid-transaction. The tests
also exercise signed-in HTTP requests, CSRF, a 500-line import and a second
worker finishing before the first can claim the upload.

## Rehearse a restart with your own CSV

Use the same environment as above and work from `python/`. If you have
the older `7143c6d0` ZIP, use a current checkout for this step. That ZIP
only supports the built-in restart demo.
Try these three synthetic lines on macOS or Linux.

```sh
python -B -m django_csv_import.demo --stdin <<'CSV'
reference,invoice,cents,target
pack,N1,50,100
odd,N2,30,65
pack,N3,50,100
CSV
```

Look for zero committed rows after the interruption, then a `ready` receipt
with three rows and `"summary": {"odd": null, "pack": 2}`. Both 50-cent
invoices are needed. The 30-cent invoice cannot cover 65 cents, but its
line still imports.

To try [your own synthetic file](#what-the-worker-accepts), run
`python -B -m django_csv_import.demo --stdin < invoices.csv`. The demo
validates the file before starting, checks the exact bytes against the
receipt digest and compares every committed line with the original rows.
It prints the reference names and deletes the temporary database on exit.
Each run starts fresh. To recover an earlier upload in your app,
[check its receipt](#check-the-original-request).

## Connect a development project

Keep small, quick imports in the request. If you already have Celery,
[use the integrations you have](https://django-import-export.readthedocs.io/en/latest/celery.html).
This example is for adding a first worker to a Django app that already signs
users in. It uses one database and one operator-run command. Try synthetic
data in a development copy first.

1. Put `django_csv_import/` and `first_worker/` from `python/` beside
   `manage.py`. Keep the [calculation](../first_worker/app_jobs/calculation.py)
   and [source check](../first_worker/app_jobs/jobs.py) together.
2. Add `"django_csv_import"` to `INSTALLED_APPS`. Keep Django’s authentication,
   session and CSRF middleware. The example uses the default user model and
   one transactional database for users, uploads and invoice lines.
3. Run `python manage.py makemigrations django_csv_import`. Review the two
   tables and unique constraints, then run `python manage.py migrate`.
4. Add this route to the project’s URL configuration.

```python
from django.urls import include, path

urlpatterns += [path("imports/", include("django_csv_import.urls"))]
```

## Find an import after closing the tab

If you saved both lines, use **Check receipt** on the original page as before.
Lost the request ID or SHA-256? Sign back in to the same account. Use
`/imports/` for direct imports or `/imports/preview/` for previews.

1. Under **Recent imports**, select the original request. Each page shows
   the five newest IDs for this account, mode and version of the importer.
2. Choose the original CSV. [The page](static/django_csv_import/recent.mjs)
   computes its SHA-256 on your device and fills in both lines.
3. Choose **Check receipt**. The page sends a GET for that ID and compares
   the saved digest with the file you chose. It never uploads the file or
   confirms a preview during this check.

If you don't see the ID, check the account, page and original records.
A missing row doesn't prove that an upload failed. Don't send the file again.
Several requests can use identical bytes. Check which ID you meant before
taking any further action.

## Upload five invoices

Keep the route at `/imports/`. Use a development project with Django
templates, `APP_DIRS=True`, `django.contrib.staticfiles` and a same-origin
`STATIC_URL` such as `/static/`. Serve the [form](static/django_csv_import/form.mjs),
[upload client](static/django_csv_import/upload-client.mjs) and [file helper](static/django_csv_import/recent.mjs) as JavaScript. Use HTTPS or localhost. Sign in to a test account before
opening `/imports/`.

1. Under **Start a new import**, download [five sample invoices](static/django_csv_import/invoices.csv).
   Choose that file and click **Prepare locally**. No upload has happened.
2. Save both lines outside this tab. The first is a new request ID. The
   second is the SHA-256 of those exact bytes. Confirm you kept both and
   choose **Upload once**. Close the tab.
3. Open `/imports/` again as the same user. Paste both lines into
   **Request ID** and choose **Check receipt**. Expect `pending` on an
   empty development queue with no worker running. Checking never uploads.
4. With approval to process that queue, run
   `python manage.py import_invoice_csv` once beside `manage.py`. It takes
   the oldest compatible upload across users. Check the receipt again.
   For the sample, expect five rows with two invoices each for March and
   April. The fifth invoice isn’t needed for either payment.

If the reply went missing, follow step 3. A different file, an unavailable
receipt or a changed account is a reason to stop and check the saved pair.
Keep real customer data out of this development example.

## Preview before importing

Use `/imports/preview/` for a new upload if a reviewer needs to approve
the matches. The final slash matters. Keep the [preview form](static/django_csv_import/preview.mjs)
and [client](static/django_csv_import/preview-client.mjs) with the other static files.

1. Choose the sample CSV and **Prepare locally**. Save the ID and digest.
   Confirm that you saved them and select **Send for preview only**.
2. Close the tab. Reopen the preview page as the same user, paste both lines
   and select **Check receipt**. Use this read after a lost reply, too.
3. When pending, run the worker once as above. The same worker takes the
   oldest compatible request across both modes and all accounts. Check
   again. Expect five rows awaiting confirmation and two invoices per
   payment. No invoice lines have been inserted for this upload.
4. Review the saved pair and matches. Only if you want all five rows,
   including invoices outside the match, check the box and select
   **Import reviewed rows**. Look up that same receipt to verify it.

The preview worker does the calculation. The confirmation request checks
the exact review and parses the bounded file again before saving the lines
and receipt in one transaction. Repeating the same confirmation returns
the finished result. To check an uncertain outcome, only read the receipt.
Closing the preview leaves the uploaded CSV and result in the database.

## Use an existing upload page

Skip this step if you already sent a file. To connect your own page,
save a fresh request ID **before** submitting. This example uses `daily-1`.
On HTTPS or localhost, from a signed-in page with Django’s `{% csrf_token %}`, send the CSV as the
request body. Keep the file and its exact bytes until you check the receipt.

```js
const csv = "reference,invoice,cents,target\nmarch,A,50,125\nmarch,B,75,125\n"
const url = "/imports/daily-1"
const body = new TextEncoder().encode(csv)
const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", body))
const digest = Array.from(hash, n => n.toString(16).padStart(2, "0")).join("")
const response = await fetch(url, {
  method: "POST", mode: "same-origin", redirect: "error", body,
  headers: {
    "Content-Type": "text/csv",
    "X-CSRFToken": document.querySelector("[name=csrfmiddlewaretoken]").value,
  },
})
console.log(response.status)
```

For the first upload expect 202. In a separate terminal on the same
development database and code revision, run

```sh
python manage.py import_invoice_csv
```

The command tries **one oldest compatible pending upload across all
users**, then exits. It takes no owner ID from the browser. If other work
is ahead of yours, check the receipt between pickups. On SQLite, use one
writer and keep the database on a persistent local disk.

## Check the original request

Return to the page you used. Direct imports use `/imports/` and previews
use `/imports/preview/`. Sign in with the same account, paste the two
saved lines and use **Check receipt**.

For your own page, restore the original URL and digest, sign in as the same
user and run only this read.

```js
const check = await fetch(url, { cache: "no-store", mode: "same-origin", redirect: "error" })
if (!check.ok) throw new Error("Check the original account and request ID")
const saved = await check.json()
if (saved.digest !== digest) throw new Error("This receipt belongs to a different file")
console.log(saved.state, saved.rows, saved.summary)
```

For the two-line sample expect `ready`, `2` and `{"march":2}`. A value of
`null` for a reference means no combination fits. A rejected CSV commits
zero rows. Identical bytes at the same URL return the original state.
Different bytes under that owner and ID return 409. A missing receipt
doesn’t tell you whether an earlier POST is still in flight. Keep the same
ID and check again before deciding whether to resend the same bytes.

## What the worker accepts

- UTF-8 with the exact header above, LF or CRLF, up to 65,536 bytes.
  Send raw CSV, without a BOM or multipart form.
- 1–500 data rows, at most 50 references and 100 invoices per reference.
  IDs are 1–32 ASCII letters, digits, underscores or hyphens and start
  with a letter or digit. Invoice IDs must be unique across the file.
- Whole cents from 1 to 10,000 without leading zeros. Each reference has
  one target. Equal amounts on distinct invoices count separately.
- Request IDs use the same character rules with a 64-character limit.

The [worker](jobs.py) can repeat the calculation after a crash.
Only the current pending snapshot can enter the write transaction.
The [ModelResource](load_rows.py) attaches every line to that upload.
Bulk insert skips per-row save hooks. Keep external effects such as
emails and charges out of this transaction.

The CSV, digest and output stay in your database, including rejected
uploads. Before using real data, add your own upload permissions, ingress
limits, retention policy and monitoring. A corrupt upload can block
later work. Investigate it before restarting. Keep the original worker
revision available for pending requests. Bump the CSV revision if parsing
or grouping changes. This example provides no supervisor or automatic
retry schedule.
