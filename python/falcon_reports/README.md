# Should a Falcon ASGI report use Response.schedule()?

**Lost a reply?** Sign in as the same owner and GET the original URL,
for example `/reports/march`. A pending receipt means the request was
saved. A 404 can mean access changed. Don't POST to check.

Falcon [schedules an async callback](https://github.com/falconry/falcon/blob/0fd2cbeea520f74f91bc020640c7fb2bd04d8ba2/falcon/asgi/response.py#L234-L260)
on the server's event loop. Use it for short work you can afford to lose.
[This resource](resource.py) schedules a local count of pending replies.
It commits the report to SQLite **before** sending 202. A separate
process can finish the calculation even if the app stops.

## Try it without a server

From `python/` in this checkout, use Python 3.11+ with SQLite in a fresh
virtual environment. Falcon is the only package you need.

```sh
python -m pip install falcon==4.4.0
python -B -m falcon_reports.check
```

The [check](check.py) uses Falcon's TestClient and synthetic sign-in.
It discards the first app and reply, reads the pending receipt in a new
app, runs one worker and reads the result. Look for `"state": "succeeded"`
and `"minimumInvoices": 2`. Both 50 and 75 cents are needed to match 125.
It checks a second owner, revoked access and duplicate delivery, then
removes the temporary queue. No account or network is needed after setup.

## Add it to an existing app

Keep your authentication and CSRF middleware. Set `req.context.owner_id`
from the signed-in account on every request (positive integer or UUID).
Set `req.context.may_start_reports` to `True` only for authorized starts.

```python
from falcon_reports.resource import Reports

def load_approval(owner, key):
    row = billing.readable_approval(owner, key)  # check access each time
    if row is not None:
        return row.revision, row.batch

app.add_route("/reports/{key}", Reports(settings.REPORT_DB, load_approval))
```

Supply a synchronous lookup with its own database connection. Save the
reviewed [worker revision](../first_worker/app_jobs/jobs.py) (`REVISION`) and validated
batch together before allowing a start. For example, use
`{"invoices":[50,75],"payment":125}`. Allow 1–100 invoices and whole
cents from 1 to 250,000. Keep each approval immutable. Corrections
need a new ID. Use 1–64 ASCII letters, digits, hyphens or underscores.
Revoking access hides results without cancelling work.

Use one absolute path on private persistent disk for `REPORT_DB` in both
processes. From `python/`, run `python -EBS -m first_worker.app_jobs init "$REPORT_DB"`
once for a new queue. For a new approved request, POST to `/reports/march`
with an empty body. Run `python -EBS -m first_worker.app_jobs work "$REPORT_DB"`
in a separate terminal to process the oldest pending job for this revision.
Use [one worker and a repeatable calculation](../first_worker/app_jobs/).
On 409 check the approval and code version. On 503 check the original disk.
