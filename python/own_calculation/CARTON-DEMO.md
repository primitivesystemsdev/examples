# Recover an order after the API stops

Turn a Python function into an API whose orders survive an app restart.
This trial sends one order, discards the reply, stops the app and gets the
answer from the original order. You don't need an app or a queue.

The function counts cartons. For 41 items at six slots per carton, the
answer is 7 cartons with 1 empty slot.

## Run it

Use CPython 3.14 with SQLite, in Bash or Zsh on macOS or Linux. Extract the
ZIP into a new folder and set `demo` to the absolute path of the folder that
holds `recover_cartons.py`. An absolute path keeps `CDPATH` from sending `cd`
somewhere else.

```sh
demo=/absolute/path/to/fastapi-cartons
```

Create a fresh virtual environment. This step downloads packages.

```sh
cd "${demo:?}" && test ! -e .venv && test ! -L .venv &&
  python3.14 -m venv .venv && . .venv/bin/activate &&
  python -m pip install fastapi 'pydantic>=2,<3' httpx
```

If that succeeds, run the demo in the same terminal.

```sh
python -EsB recover_cartons.py
```

Expect this output.

```text
1. Sent one order, discarded the reply and stopped the app.
2. A new app found the order pending. Another owner got 404.
3. With the app stopped, a separate worker saved the result.
4. A reopened app returned the original order's result.
   {"cartons": 7, "empty_slots": 1}
Passed with one POST. The temporary queue is deleted.
```

A failed check stops with an error and a nonzero exit code. The demo uses made-up data
in a new private temporary folder and deletes it on success or failure.
A force-quit can leave that folder behind. The demo opens no port and needs
no account or credentials.

## What gets saved

The POST saves one SQLite row before the API replies. It holds the owner,
order ID, input and revision, which is the SHA-256 of
`report_jobs/calculation.py`. The worker later adds the result to that row.

The app and worker share the same code and private SQLite database on one machine. The worker handles one
pending order per run, then exits. It refuses to run an order saved under a different
revision.

## If you lose a reply

In your own app, read the original order before any new attempt. Use the
same owner, order ID and database. Verify the ID, calculation revision and
input digest before trusting a receipt. This sample reads
`GET /cartons/reports/carton-demo-1`.

| GET reply | What to do |
| --- | --- |
| 200 `pending` | The order is saved. Don't POST again. Run the worker on the same database. |
| 200 `succeeded` | Use the saved result. |
| 404 | Check the owner, ID and database path, and that the first request isn't still running. Stop and investigate before any new request. |
| Anything else | Keep the database and investigate. |

## Move it into an app

| File | Role |
| --- | --- |
| `report_jobs/calculation.py` | The plain Python function |
| `fastapi_cartons.py` | Checks the input and connects the function to FastAPI |
| `report_jobs/` | Saves orders and runs the worker |
| `recover_cartons.py` | This trial only. Don't copy it into your app. |

Put `fastapi_cartons.py` and `report_jobs/` in the folder your app starts
from, then mount the route.

```python
from fastapi_cartons import carton_reports

app.include_router(
    carton_reports(database, current_owner, approved), prefix="/cartons",
)
```

You supply three things.

- `database` is the absolute path to a queue on persistent private disk.
  For a **new queue only**, create it once in a folder with mode 700, using
  `python -EsB -m fastapi_cartons /absolute/private/orders.sqlite`.
- `current_owner` is your sign-in dependency. It returns a stable positive
  signed 64-bit `int` or a `uuid.UUID`. The demo uses fixed IDs 7 and 8.
- `approved(owner, key, revision, batch)` returns `True` only for an order
  your server has approved. The demo hardcodes its one approval.

After your server approves a new order, POST the reviewed JSON once to
`/cartons/reports/{key}` under that signed-in session. Keep the key before
sending. Expect 202 while pending. Read the same path with GET to recover.

From the same folder, run one pending order with this command. It can pick
up any owner's order.

```sh
python -EsB -m report_jobs work /absolute/private/orders.sqlite
```

The adapter accepts only this exact carton function. To use your own,
review it, then change the input model and pinned revision in
`fastapi_cartons.py` to match. Use a new queue.

## What this doesn't test

The app runs in memory and each process exits normally. The demo doesn't
test a web server, real sign-in, a crash mid-write, several workers or any
hosting setup.
