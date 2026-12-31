# Export a day of readings from FastAPI

Save a station's CSV request in PostgreSQL and let a separate worker build it.
If a download stops after the first 1,000 rows, finish it from the saved
parts even if someone has corrected the readings since. Keep a simple
query in the request when it already finishes in time.

**No database set up?** [Download the Docker Compose project](https://github.com/primitivesystemsdev/examples/releases/tag/fastapi-csv-worker-c264b811) or [follow the steps in this checkout](compose/README.md). Restart FastAPI after the save, then bring up the worker and see whether a second account can read the CSV.

[Try the interruption in your browser](https://primitivesystemsdev.github.io/examples/fastapi/resume/) with synthetic data, or [download the one-shot worker and checksum](https://github.com/primitivesystemsdev/examples/releases/tag/fastapi-readings-169bbb16) to run it on PostgreSQL.

**Ready for automatic pickup?** [Test the worker locally](RAILWAY.md#check-pickup-locally), then stage a service for [Railway](RAILWAY.md) or [Render](RENDER.md) from the same checkout. It also cleans up expired exports.

## Try a lost response

Use Python 3.11+ with SQLite support, `uv` and a **disposable PostgreSQL database**
(tested on PostgreSQL 17).
Privately set `TEST_REPORT_DSN` to its Psycopg connection string. The role needs
permission to create and drop schemas. From the directory containing both
`first_worker/` and `postgres_reports/` (`python/` in a checkout), run in Bash or Zsh.
The first run may download dependencies.

```sh
uv run --isolated --no-project --with fastapi==0.168.3 --with httpx==0.29.0 \
  --with 'psycopg[binary]==3.3.11' \
  python -EB -m postgres_reports.readings.preview
```

The [preview](preview.py) discards the POST reply, recovers the request with GET
and calls the worker once in the same process. It uses a fresh FastAPI app
for each request. The [Python reader](csv_reader.py) keeps part 0 when the
connection drops during part 1. After all 1,001 readings change, it checks
the original receipt again and downloads only part 1.
It opens no listening port and writes no CSV file.
Look for these final lines.

```text
Verified 1,001 rows, both part checksums and the full CSV checksum.
Removed the temporary schema.
```

An abrupt stop can leave a test schema. To run the ten integration tests,
keep the same environment and replace the last line above with
`python -EB -m unittest -v postgres_reports.readings.test_routes postgres_reports.readings.test_daily_download`.
Check for skipped tests if the database setting is missing. With Node 24.24+
on 24.x or 26.15.1+ on 26.x, run the reader tests from the same folder.

```sh
node --test postgres_reports/readings/read-csv.test.mjs postgres_reports/readings/download.test.mjs
```

## Connect your app

Apply [schema.sql](schema.sql) once through your migrations. It creates
`readings`, `daily_exports` and `daily_parts`. Use
`first_worker.app_jobs.jobs.owner_key(owner)` for `readings.owner_key`.
If adapting the [worker](worker.py) to an existing table, keep its owner,
station and UTC day filters.

Install `psycopg[binary]==3.3.11` alongside FastAPI. Use the same code and
trusted PostgreSQL schema in both processes. Set the database role’s search
path to that schema. Privately set `REPORT_DSN` for each process.
Mount the [routes](routes.py) with your own sign-in, CSRF checks and limits.

```python
import os
from postgres_reports.readings.routes import exports

app.include_router(exports(os.environ["REPORT_DSN"], current_owner, approved, can_read))
```

- `current_owner()` is a FastAPI dependency. Verify the session on every request
  and return a stable positive signed 64-bit integer or `uuid.UUID`.
- `approved(owner, key)` returns the approved station and day, for example
  `(7, date(2026, 3, 8))` using `datetime.date`, or `None`. Store the key before
  POST. Use 1–64 ASCII letters, digits, underscores or hyphens, unique per owner.
- `can_read(owner, station_id, day)` must return `True` for each receipt and part.
  Both lookups are synchronous. Revocation blocks later reads. Saved jobs
  can still finish and previously delivered copies remain.

## Save once and check by ID

1. With approval for `daily-1`, send an empty `POST /exports/daily-1`. Expect
   HTTP 202 and `{"id":"daily-1","state":"pending"}`. An exact repeat finds the
   same request. Missing approval gives 403 and changed station or day gives 409.
2. **Lost the reply?** As the same owner, `GET /exports/daily-1` on the original
   app and database. A 404 can mean lost access or a missing record.
   Check both before considering another submission.
3. If the [service](RAILWAY.md) is running, skip this step. Otherwise, run one pickup in a separate terminal from the same package directory.

```sh
python -m postgres_reports.readings.worker work
```

This picks the oldest unlocked pending job across owners. `idle` means none
was available. Errors roll back the transaction. Check the original receipt
before retrying. Pending jobs may already be running.

A failed attempt can see newer data on retry. The claim, query, file and
receipt share one transaction. Budget for that transaction and the saved
bytes. Set quotas in your app. If you run individual pickups, arrange retries.

GET again. A `ready` receipt adds `rows`, `parts`, `bytes` and `sha256`.
The worker reads one snapshot when it runs. It orders by UTC time then reading
ID, with 1,000 rows per part. Only part 0 has a header. Empty days have one
header-only part. Above 200,000 rows the request ends as `too_large` without a file.

## Resume a download in Python

Use the [standard-library reader](csv_reader.py) from this checkout with the
approved ID and the ready receipt you kept. Pass your app's signed-in GET
function. The [preview](preview.py) shows the callback with a disposable app.
To try the reader without a database, run this from `python/`.

```sh
python -EBS -m unittest postgres_reports.readings.test_csv_reader
```

```python
from postgres_reports.readings.csv_reader import CsvReader, ExportError

reader = CsvReader("daily-1", receipt, get)
try:
    data = reader.read()
except ExportError as error:
    if error.code != "interrupted":
        raise
    print(f"Paused after {reader.verified_parts} verified parts")
```

After an interruption, offer the owner another `reader.read()` on the same
object. It checks the receipt before resuming and again before returning the
CSV bytes. A changed receipt, denied request or wrong checksum stops the
download and clears the parts. Never send a new POST to recover the file.

Use one reader per owner and request. Keep it on one thread. Call
`reader.discard()` at sign-out or account change and drop any bytes already
returned. The reader keeps the parts in memory and joins them into a second
buffer. Closing the process loses the partial download.

Your `get(path, max_bytes)` must check the same signed-in owner every time,
use the fixed app origin and refuse redirects. Cap the streamed body at
`max_bytes + 1` and raise `TransportInterrupted` only for transport failures.
See the [callback contract](csv_reader.py) before using it with live data.

## Download in the browser

Serve [download.mjs](download.mjs) and [read-csv.mjs](read-csv.mjs) side by
side on the app’s origin in a secure context. Pass the JSON from the signed-in
owner’s ready GET response and an empty element you control.

```js
import { mountDownload } from './download.mjs'

const dispose = mountDownload(document.querySelector('#export'), receipt)
```

By default the button reads `/exports/…` with the current session cookie.
If you mounted the router under `/api/v1`, use this call instead. For bearer
auth, replace `fetch` with your app’s signed-in fetch that returns the raw
`Response`. Forward `init` to keep same-origin GETs, manual redirects, no
caching and cancellation on sign-out.

```js
const dispose = mountDownload(document.querySelector('#export'), receipt,
  (path, init) => fetch('/api/v1' + path, init)
)
```

The first click downloads the parts. If the connection drops, **Resume
download** starts with the first missing part. After verification, **Save
CSV** offers the file for one minute. The link uses bytes already on this
device. Expiry removes the link. Saving to disk still takes a click.

Call `dispose()` before changing account, report or view and when access
is revoked. It cancels outstanding requests and removes the controls and
local link. Mounting on the same element replaces its previous download.
The app must handle session changes. A receipt alone can’t identify the owner.

For your own controls, use one reader per signed-in owner and request.
Passing the selected receipt also checks that the file still matches
the one shown to the user.

```js
import { createReader } from './read-csv.mjs'

const reader = createReader(receipt.id, path =>
  fetch(path, { mode: 'same-origin', credentials: 'same-origin', cache: 'no-store', redirect: 'manual' }),
  receipt
)
const csv = await reader.read()
```

The reader fetches `GET /exports/daily-1/parts/0` onward, checks each
`X-Part-Sha256`, verifies the assembled bytes and row count, then checks the
receipt again. Allow memory for the whole file. On `error.code === 'interrupted'`,
offer another `reader.read()` on the same object. It keeps verified parts in
memory. Wait for an active read to finish. On `rejected`, check access and
the receipt before starting again. On an account change, discard the reader
and any result from an outstanding read. After a reload, reopen the receipt
and start reading from part 0.

Parts stop being available 24 hours after completion, even if cleanup
hasn’t run yet. Without the service, schedule regular cleanup. Each call
deletes at most one expired export's parts and keeps its request marked `expired`.

```sh
python -m postgres_reports.readings.worker expire
```

Replaying that key cannot rebuild it. A new export needs a new approved key.
