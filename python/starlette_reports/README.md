# Did my Starlette report start before the POST timed out?

If you already sent `POST /reports` with `Idempotency-Key: march` through
[these routes](routes.py), sign in as the same owner and **GET
`/reports/march`**. Keep any mount prefix. You know the URL even if
the response never reached you. A `pending` receipt means the request
was saved. A `succeeded` receipt includes the result. Never POST to check.

A 404 can mean the account lacks access. On 409 check the original
approval and calculation version. On 503 check the original database.
None of these responses authorizes a new request. For timeouts on an
older synchronous endpoint, reconcile its records first. These routes
can only find work they saved.

## Try a lost reply

From the checkout root with Python 3.11+ and SQLite, use a fresh virtual
environment. Skip the install if Starlette and HTTPX are available.

```sh
python -m pip install starlette==1.11.2 httpx==0.29.0
(cd python && python -EsB -m starlette_reports.check)
```

The [offline check](check.py) drops the 202 after commit, opens a new
app, checks the original ID and starts one separate worker. It simulates
sign-in, a duplicate delivery before and after completion, changed inputs,
a second owner and revoked access. Expect `"minimumInvoices": 2` for a
125-cent payment covered by 50 and 75 cents. It removes the temporary
queue. No server, model or account is needed.

## Replace the blocking calculation

Keep the existing approval step. Give each saved review an immutable ID
before sending anything. Use 1–64 ASCII letters, digits, hyphens or
underscores. Send the ID as the only `Idempotency-Key` header with an
empty POST body. A pending request returns 202 and a relative `Location`.
An identical authorized delivery reuses the receipt and returns 200 if done.

Replace the old POST handler in your Starlette route list. Keep authentication and
CSRF protection in place. The signed-in user must have an `id` that is
a positive integer or UUID. Wire your own synchronous lookup.

```python
from starlette_reports.routes import Approval, report_routes

database = settings.REPORT_DB  # absolute path from your app configuration

def load_approval(owner, key):
    row = billing.readable_approval(owner, key)  # check current access on each call
    if row is None:
        return None
    return Approval(row.owner_id, row.key, row.revision,
                    tuple(row.invoices), row.payment, may_start=row.can_start)

routes = report_routes(database, load_approval)
```

At approval time, save `Jobs(database).revision` from
[`first_worker.app_jobs.jobs`](../first_worker/app_jobs/jobs.py), along with 1–100
invoices and the payment in whole cents from 1 to 250,000. Corrections
need a new approval and ID. Revoking access hides the receipt. It doesn't
cancel saved work.

In each terminal set `database` to that same absolute file path on a private,
persistent disk. From `python/` run `python -EBS -m first_worker.app_jobs init "$database"`
once for a **new** queue. After a request, run
`python -EBS -m first_worker.app_jobs work "$database"` in a separate
terminal with the same path. This [worker](../first_worker/app_jobs/)
takes the oldest pending job for its revision. Run just one worker and
keep calculations repeatable. Nothing here moves money.

## Compare the synthetic result before considering hosting

Keep this small calculation local. For a longer calculation that must
finish while your machine is off, first test the TypeScript port. From
the checkout root in Bash or Zsh, use only the synthetic March check.

```sh
umask 077
bring="$PWD/examples/bring-a-job"
scratch=$(mktemp -d) &&
stage="$scratch/stage" &&
(cd python && python -EsB -m starlette_reports.check) > "$scratch/march.json" &&
python -ISB examples/fastapi-match/compare.py march "$stage" < "$scratch/march.json"
```

[Replay the saved answer locally](../../examples/fastapi-match/README.md#replay-the-saved-answer).
[Hosted comparison](../../examples/fastapi-match/README.md#if-you-need-hosting)
runs TypeScript. Upload and credit use each need separate approval.
