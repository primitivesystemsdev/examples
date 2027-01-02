# Did my report survive a Gunicorn worker timeout?

You POST a report and see `WORKER TIMEOUT` before you get a receipt.
Did the app save the request? If your app saves reports by ID, check
the original URL as the same user. **Never repeat the POST to check.**

A [Gunicorn sync worker](https://gunicorn.org/design/#worker-types)
handles one request at a time. Gunicorn can replace a worker that
[stops reporting in](https://gunicorn.org/reference/settings/#timeout).
Check where the request spent its time. If the calculation needs to
outlive the request, save its inputs first and run it in a separate
process. Reuse your queue if you already have one.

## Lose the reply on purpose

Try the [Primitive SQLite worker](../first_worker/app_jobs/jobs.py)
on one machine with Python 3.11+ and SQLite. Review [the check](check.py)
and [the calculation](../first_worker/app_jobs/calculation.py).
From the examples checkout, run this offline with synthetic data.

```sh
cd python && python3 -EBS -m gunicorn_report.check
```

```text
POST reply lost. GET /reports/march found one pending report.
Saved a result.
GET /reports/march returned minimumInvoices=2. Other owner got 404.
```

The child process calls a WSGI app directly. At the point where the
app hands off its 202 headers, the child exits. The SQLite commit has
already happened. This tests process loss at that exact point. It
doesn't start Gunicorn, measure a timeout or open a port.

The check knows the URL before the POST. It reads the receipt, matches
the input digest and calculation revision, then starts the worker in a
new process. The worker finds that both 50 and 75 cents are needed to
explain a 125-cent payment. The temporary database is removed on exit.

## Keep the web and report workers separate

- **Web request.** Keep your sign-in, authorization and CSRF checks.
  The exercise supplies a test identity and a fixed approval. In your
  app, choose the ID before the POST. Check the owner, ID, calculation
  revision and input against a trusted approval. Call `jobs.submit`
  before returning 202 and the status URL.
- **Missing reply.** GET the same URL with the original queue mounted.
  Use `jobs.read` and compare the ID, `inputSha256` and `revision`
  against the approval.
  If missing or different, [stop and check the original](../first_worker/app_jobs/README.md#check-a-saved-report-after-a-500).
  If it succeeded, use the saved result. If pending, leave it queued.
- **Report worker.** Run one worker outside Gunicorn with the same
  reviewed calculation. Give both processes the same absolute path to
  a private SQLite file on persistent local disk. The demo's `work`
  command takes the oldest pending job for that revision.
  To [finish one exact approval](../first_worker/app_jobs/README.md#finish-just-this-owners-report),
  use `work_approved`. A crash can repeat a calculation. Keep it free of
  side effects.
