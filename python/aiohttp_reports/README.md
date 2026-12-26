# Recover a report after an aiohttp client disconnects

A customer paid 125 cents. Could invoices for 50 and 75 cents explain it?
A caller asks for the match and disconnects before receiving HTTP 202.
Read the payment's original URL to see whether the request was saved.

The [aiohttp app](app.py) saves a request in SQLite. A [separate process](worker.py)
runs the [invoice calculation](../first_worker/app_jobs/calculation.py) while
the app is stopped. After a restart the caller can download a CSV.
The tiny example would normally fit in the request. Use the pattern when
a longer calculation must survive a restart on a single persistent disk.

## Try the disconnect without opening a port

From `python/` in a checkout, use Python 3.11+ with SQLite. We tested
Python 3.14.5 and aiohttp 3.14.5. These Bash or Zsh setup commands
download packages into a new environment. Skip setup if already equipped.

```sh
test ! -e .venv && test ! -L .venv &&
python3 -m venv .venv &&
. .venv/bin/activate &&
python -m pip install --only-binary=:all: aiohttp==3.14.5
```

Run the [offline check](check.py). It uses temporary queues and connected
socket pairs to send HTTP requests through aiohttp without a listening port.

```sh
python -EB -m aiohttp_reports.check -v
```

Expect five passing tests. Disconnect during the approval check and nothing
is saved. Disconnect after commit, just before the headers go out, and
one request survives. Repeating that POST leaves one row. The worker
finishes March even when April was queued first.

## Serve the sample

Use only synthetic data. Everyone who can reach the demo shares one
identity. Keep it on loopback. Use the same checkout and private local disk
throughout. From `python/` in terminal A, set the path. If recovering an
existing job, skip initialization and use its original absolute path.

```sh
export REPORT_DB="$HOME/.aiohttp-report-demo/reports.sqlite"
```

For a **new** queue only, initialize it once. Stop on any error.

```sh
mkdir -m 700 "$HOME/.aiohttp-report-demo" &&
python -EBS -m first_worker.app_jobs init "$REPORT_DB"
```

Start the app and check that it is listening on 127.0.0.1 port 8080.

```sh
python -EB -m aiohttp_reports.app "$REPORT_DB"
```

In terminal B, save the URL before sending. For a fresh demo, submit once.

```sh
report=http://127.0.0.1:8080/reports/march
curl -q --noproxy '*' -i -X POST "$report"
```

Expect HTTP 202 and `Location: /reports/march`. If you missed the reply,
read the same URL. A read never queues or runs a calculation.

```sh
curl -q --noproxy '*' -i "$report"
```

- **202 and `pending`** means the request is saved. Check the ID is
  `march`. Continue only with permission and no other worker running.
- **200 and `succeeded`** means you can skip pickup and read the CSV.
- **404, 409, 503 or an uncertain result** means stop. A save may still
  be in flight. Check access, the original path, inputs and code. Changing
  the approved batch or calculation can cause a conflict. Keep the queue.
  Never initialize a new one or repeat the POST to check status.

For the confirmed pending request, stop the app with Ctrl-C in terminal A.
In that same terminal, run the worker once. Expect `Saved a result.`

```sh
python -EBS -m aiohttp_reports.worker "$REPORT_DB" march
```

Restart the app with the same command in terminal A. In terminal B,
check the receipt again and read the download after success.

```sh
curl -q --noproxy '*' -i "$report"
curl -q --noproxy '*' -i "$report/report.csv"
```

Look for HTTP 200 and `text/csv` on the second request. A pending download
returns 202 with a JSON receipt. A successful download ends with

```csv
payment_id,payment_cents,minimum_invoices
march,125,2
```

## Adapt the routes

With [handler cancellation](https://docs.aiohttp.org/en/stable/web_advanced.html#web-handler-cancellation),
an await can be interrupted. Cancelling `asyncio.to_thread` cannot stop
a SQLite write already running in the thread. Keep blocking database calls
off the event loop. Return 202 only after the commit.

Replace `demo_payment` with an async lookup that checks authentication,
access and approval on each request, including downloads. Check that the
approval covers the current calculation revision. Return `None` to deny
access, or a pair like `(1, {"payment": 125, "invoices": [50, 75]})`.
Use a positive signed 64-bit integer or UUID for the owner. Freeze the
payment and 1–100 invoices in whole cents, each 1–250,000.
Keep the same owner and payment ID for recovery. Use a new ID for a newly
approved correction. Enforce CSRF protection on cookie-authenticated writes.

The [worker store](../first_worker/app_jobs/jobs.py) checks owner and ID.
The example checks the saved input digest and calculation revision on
reads and pickup. Replace the worker's synthetic owner and batch lookup
too. Use one worker for pure calculations. Work can repeat after a crash
before the result is saved. Keep emails and uploads outside this example.
