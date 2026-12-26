# Queue a report from SQLAdmin

A payment of 125 cents comes in. How few unpaid invoices could explain
it? Open the payment and click **Match invoices**. The action saves the
approved amounts, then redirects to a URL you can bookmark. A separate
Python process can finish the search while FastAPI is down.

This is a small first worker for a SQLAdmin app on one machine with
persistent storage. It uses [Primitive's SQLite worker](../first_worker/app_jobs/)
and a [SQLAdmin view mixin](view.py). The worker runs locally without an
account. The sample payment is tiny so you can try the handoff quickly.

## Try a restart

Start in the `python/` directory of a fresh checkout with Python and
SQLite. We tested Python 3.11, 3.13 and 3.14. These Bash or Zsh commands
create a new environment and download the packages. The check uses temporary
databases and FastAPI's TestClient. It opens no port.

```sh
test ! -e .venv && test ! -L .venv &&
python3 -m venv .venv &&
. .venv/bin/activate &&
python -m pip install --only-binary=:all: 'sqladmin[auth]==0.34.0' 'sqlalchemy[asyncio]==2.1.10' \
  fastapi==0.168.3 starlette==1.11.2 pydantic==2.14.4 aiosqlite==0.22.1 itsdangerous==2.2.0 httpx2==2.18.2 &&
python -B -m sqladmin_reports.check
```

[The check](check.py) submits payment 7, recovers the pending receipt
without following the redirect, then repeats the POST. It closes the app,
runs the worker in a subprocess and opens a new app on the same files.
The two invoices for 50 and 75 cents explain the payment. Look for
`PASS. Payment 7 was queued once. After restart, minimumInvoices = 2.`

The check also removes access, revokes approval and tries to read stale
results. Its test identity exists only inside the check. The example
doesn't provide a server or a sign-in flow.

## Add the button to an existing view

Use a read-only `Payment` view with your app's authentication, authorization,
row filters and CSRF protection. Cover the custom POST form too. SQLAdmin
sends the payment ID in the `pks` query parameter. The action gets the
amounts from the database.

- `get_current_user_id(request)`, `Payment.id` and `Payment.owner_id` use
  stable positive signed 64-bit integers. Never reassign IDs.
- Freeze the owner, `amount` and `invoices` at approval. Use whole cents
  from 1 to 250,000 and a JSON array of 1 to 100 invoice amounts. Give a
  correction a new payment ID.
- Store the reviewed calculation's revision in `approved_revision` only
  when that exact payment is approved. Clear it to revoke access. Both
  routes require the current revision, details access and `action:match`.
  The mixin also asks your authorization backend about the specific row.

Give the app and worker the same absolute `REPORT_DB` path to a dedicated
queue on private persistent disk. For a **new** queue only, run this from
`python/` and supply the same setting to your app.

```sh
export REPORT_DB="$HOME/.sqladmin-reports/jobs.sqlite"
mkdir -m 700 "$HOME/.sqladmin-reports" &&
python -EBS -m first_worker.app_jobs init "$REPORT_DB"
```

Keep `python/` importable. Add the mixin to the existing view and leave
its filters and settings in place.

```diff
+import os
+from first_worker.app_jobs.jobs import Jobs
+from sqladmin_reports.view import PaymentReports

-class PaymentAdmin(ModelView, model=Payment):
+class PaymentAdmin(PaymentReports, ModelView, model=Payment):
+    report_jobs = Jobs(os.environ["REPORT_DB"])
```

With the default admin mount, payment 7 redirects to
`/admin/payment/matches/7`. If the reply is lost, open that URL as the
same owner. A matching retry reuses the saved request. If the receipt
is missing or conflicts with the approval, check the original release,
queue and payment before doing anything else.

From the same `python/` directory and release, finish the oldest pending
report for this calculation revision.

```sh
python -EBS -m first_worker.app_jobs work "$REPORT_DB"
```

Refresh the bookmark to see `succeeded` and the result. Revoking access
hides the receipt but leaves accepted work in the queue. Run one worker
at a time, once per job. Keep the calculation free of side effects since
an interruption can repeat it. The [worker guide](../first_worker/app_jobs/README.md)
covers recovery after a release change.
