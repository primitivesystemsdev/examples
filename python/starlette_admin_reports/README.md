# Match one approved payment from Starlette-Admin

Which invoices explain a 125-cent payment? Select one approved payment in
a SQLAlchemy view. A separate process tries combinations of the saved
amounts. The action never transfers money.

## Try a lost reply

Start in `python/` in this repository with CPython 3.13, SQLite and a
fresh virtual environment. Skip the install if the dependencies are ready.

```sh
python -m pip install starlette-admin==1.0.5 starlette==1.11.2 SQLAlchemy==2.1.10
python -B -m starlette_admin_reports.check
```

Look for `payment-7 pending -> succeeded {"minimumInvoices": 2}`.
The [check](check.py) discards the queue response. A worker targets just
owner 1’s payment, leaving owner 2’s earlier request alone. A fresh app
process reads the answer. Both invoices (50 and 75 cents) were needed.

This uses Starlette-Admin’s `Admin.handle_action` with synthetic requests,
temporary SQLite files and a test identity. It exercises action dispatch
directly. It skips the browser, login, CSRF and request middleware.

## Connect an authenticated admin

1. Keep authentication and CSRF protection enabled. On **each** request,
   check current billing permission and set `request.state.match_owner_id`
   from the signed-in account. Never accept this ID from the form.
2. Map the [payment fields](check.py) to your own model. Use positive
   integer IDs, `amount` in cents and a JSON list of 1–100 invoice amounts.
   Each amount must be 1–250,000 cents. A separate approval step commits
   the owner, amounts and reviewed `jobs.revision` as `approved_revision`.
   Keep them immutable. Corrections get a new ID and approval.
3. Use one private, persistent local disk and an absolute queue path.
   Create the [queue](../first_worker/app_jobs/README.md) once with
   `python -EBS -m first_worker.app_jobs init "$queue"`. Never initialize
   over an existing queue. Register the [view](view.py) on your admin.

```python
from sqlalchemy.orm import sessionmaker
from first_worker.app_jobs.jobs import Jobs
from starlette_admin_reports.view import InvoiceView

jobs = Jobs(queue_path)
admin.add_view(InvoiceView(Payment, sessionmaker(engine), jobs))
```

Use a synchronous engine on the primary with independent connections
and committed reads. Each action opens a fresh session to check approval.
A shared connection or an in-memory SQLite test database can expose
uncommitted rows. The queue commits separately. A later rollback in the
request session cannot cancel a saved job.

Choose **Queue invoice match** once for a single checked row. The action
returns JSON. On a lost response use **Read saved match** for that same
row. A missing receipt can mean the save is still in flight. Check the
original account, payment and queue path, then read again.

On `pending`, a trusted worker with the same code and file can call
`jobs.work_request(1, "payment-7")` for the sample owner and payment.
Use the original approved IDs in your app. This targets one request.
Keep one worker and the calculation read-only because interruption can
repeat it. Read again for `succeeded`. A null count means no match.
