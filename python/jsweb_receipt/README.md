# Did my report survive a failed JsWeb callback?

A customer pays 125 cents. Three invoices are open for 40, 85 and 35 cents.
The worker finds the fewest invoices that add up to the payment. Here it’s
two, 40 and 85. Can the job finish if the app exits before the worker starts?

With [JsWeb](https://github.com/Jsweb-Tech/jsweb/blob/bd7b4d93297aa2ee5af583a0be24adef275af87f/docs/background-tasks.md),
a background task runs after the response. It can fail after the caller
already saw HTTP 202. The [handler](receipt.py) commits the request to
SQLite **before** returning 202. The callback only attempts a notification.

**Lost a reply?** For a real request, retry the status GET with the same
owner and ID. Another POST can send a second notification even when the
database keeps one job. This [test](check.py) uses a new temporary database
each time and removes it on exit. It can’t recover an earlier request.

## Try both failures

Use CPython 3.13 with SQLite and Bash or Zsh on macOS or Linux. No port, API key or hosted
service is needed. Use a fresh, private directory.

**Already extracted the kit?** From `jsweb-receipt/`, skip this copy step.

**Using the checkout?** From `python/jsweb_receipt/`, copy the
[queue and calculation](https://github.com/primitivesystemsdev/examples/tree/7f862db389533f96ed9a7f994db1ab8132b866fd/python/first_worker/app_jobs) to an empty folder with the example.

```sh
demo=$(mktemp -d "$HOME/jsweb-march.XXXXXXXX") &&
mkdir -m 700 "$demo/report_jobs" &&
cp check.py receipt.py "$demo/" &&
cp ../first_worker/app_jobs/__init__.py ../first_worker/app_jobs/jobs.py \
  ../first_worker/app_jobs/calculation.py ../LICENSE "$demo/report_jobs/" &&
cd "$demo"
```

Review the files and stop on any error. If you already have JsWeb 2.0.0
in a disposable environment, skip the install. Otherwise, with permission
to download packages, run

```sh
python3.13 -m venv .venv &&
. .venv/bin/activate &&
python -m pip install --only-binary=:all: jsweb==2.0.0
```

**The notification fails.** The response was sent, then the callback
raised an error. The test checks for the logged exception and ignores
the response body.

```sh
python check.py
```

**The POST reply goes missing.** This time the test interrupts the ASGI
send after the 202 headers. The callback never runs.

```sh
python check.py --drop-body
```

Both checks wait for the first app process to exit. A new app reads the
pending receipt. A separate process picks up just that owner’s March report.
A fresh GET shows the saved answer.

```text
GET /march pending
GET /march succeeded
{'minimumInvoices': 2}
One completion. Both unrelated jobs are still pending.
```

## What the check proves

JsWeb’s test client waits for the entire ASGI call, including callbacks.
Checking its return value alone can miss a notification failure. The test
also checks the saved input, another owner’s 404, the original result and
a second pickup that finds no work. Another owner’s March report and the
same owner’s April report both stay pending.

For a small request you can finish inline, skip the queue. Use this pattern
for pure work on one machine with private, persistent storage. This example
uses a fixed owner and a CSRF exemption in an in-process test. A real route
needs an authenticated owner, per-request authorization, CSRF protection
for cookie sessions and an ID the caller knows before sending. If the
notification itself must arrive, give it a durable record and retry policy.
