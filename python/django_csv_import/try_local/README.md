# Upload five invoices, close the tab and check the receipt

Use a fresh private copy on one machine with Python 3.14 and SQLite. This
development server listens on 127.0.0.1 only. Use the sample CSV and a
throwaway password. No hosted account, broker or existing project is needed.

## Start the local app

From the extracted `django-invoice-import/` directory or repository root
on macOS or Linux, run in a terminal. Stop on any error. If both packages
are already installed in a clean, active environment, start at `cd python`.

```sh
python3.14 -m venv .venv &&
. .venv/bin/activate &&
python -m pip install --only-binary=:all: Django==6.1.4 django-import-export==4.4.8 &&
cd python &&
python -m django_csv_import.try_local setup &&
python -m django_csv_import.try_local runserver
```

Setup creates `python/.invoice-demo/` once and prompts twice for **north**’s
password. Open [the local sign-in page](http://127.0.0.1:8000/) and sign
in as `north`. Django opens `/imports/`. Keep the server running.

## Choose one way to import

**Review first.** Follow [Preview before importing](../README.md#preview-before-importing)
at [the preview page](http://127.0.0.1:8000/imports/preview/). Use the
[worker command below](#run-the-worker-once) at step 3. Check for
`previewed`, then review and confirm on that same page. Do not start
a direct upload as well.

**Direct import.** Use the page that opens after sign-in.

1. Download the sample file from **Start a new import**, choose it and
   select **Prepare locally**. Save both lines outside the tab and keep
   the original CSV. The request ID and SHA-256 identify this upload.
2. Confirm you saved both lines. Choose **Upload once** and close the tab.
3. Reopen [the import page](http://127.0.0.1:8000/imports/), paste both
   lines into **Request ID** and choose **Check receipt**. Expect **Pending**.
   If the reply was lost, check the same pair again. Never upload to check.

## Run the worker once

In a second terminal, return to the same extracted directory or repository
root. Activate the same environment. Only run the worker if no other worker
is active and you can process the oldest upload across all accounts.

```sh
. .venv/bin/activate &&
cd python &&
python -m django_csv_import.try_local import_invoice_csv
```

Select **Check receipt** on the same page. A preview shows `previewed`
and waits for confirmation. A direct import shows `ready` with five rows.
March needs two invoices (50 + 75 cents) and April needs two (60 + 60).
The worker exits after one pickup.

If you're considering a hosted calculation, [compare March locally](https://github.com/primitivesystemsdev/examples/blob/main/examples/django-match/README.md#use-a-django-csv-preview)
from the five-invoice preview in a checkout. You can leave the import unconfirmed.

Only the original account can read this receipt. To try another account,
run `python -m django_csv_import.try_local password south` from `python/`.
Sign in as `south` in a private window. Checking north’s pair on the original page
will show no receipt. Return to north’s window to see the original result.

## Resume or connect your own app

Stop the server with Ctrl-C. From the same `python/` directory and environment,
repeat only `python -m django_csv_import.try_local runserver`. Sign in again
and check the saved pair. If the password prompt was interrupted, use
`python -m django_csv_import.try_local password north`. After the exercise,
stop the server and discard the private copy. The local database retains
the accounts, uploaded CSV and receipts.

For an existing project, [connect the app](../README.md#connect-a-development-project)
using your own settings, login, database and `manage.py`. Keep the templates
and static files together. Leave the demo database and server behind.
