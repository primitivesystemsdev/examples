# Start the FastAPI report worker before the first request

Use this process when the API and worker share PostgreSQL and requests can
arrive at any time. The [one-shot worker](worker.py) exits if nothing is
ready. The [service](service.py) keeps checking, even when the API is down.
It opens no port.

## Check shutdown offline

Use Python 3.11+ on macOS or Linux. Work from the directory containing
both `postgres_reports/` and `first_worker/` (`python/` in a checkout).
These commands need only Python and leave your database alone.

```sh
python3 -EBS -m postgres_reports.service --help
python3 -EBS -m unittest -v postgres_reports.test_service
```

Expect five passes. The tests send real signals to temporary child
processes and simulate the work and database errors.

## Run beside the app

1. Set up the report routes and review [schema.sql](schema.sql) first.
   Use the same immutable files, FastAPI with Pydantic 2 and Psycopg 3 in
   both environments. Keep the web start command unchanged.
2. Give a separate worker process a private `REPORT_DSN` for the same
   primary and trusted schema. Use a restricted role, verify TLS on remote
   connections and check the database target before starting. The worker
   picks eligible jobs across all owners. It needs no web session.
3. Set a finite connection timeout (`connect_timeout` per host in libpq)
   and PostgreSQL statement and lock timeouts for the worker role. Budget
   for all the statements, the calculation, commit or rollback and connection
   close. A statement timeout cannot stop Python code or bound the whole pass.
4. Run the interpreter directly under a supervisor that forwards SIGTERM.
   For a first check, use a disposable development database.

```sh
python3 -EB -m postgres_reports.service
```

`Report worker polling.` means startup reached the loop. Check pickup with
an approved synthetic report. Submit once through the signed-in app.
If the response is lost, GET the original URL as the original owner and
compare `id`, `revision` and `inputSha256` with that approval. Check again
while pending. Stop on a missing or mismatched receipt. Do not resubmit.

## What happens on a restart

Each pass calls `work_one` once. It uses a fresh connection and holds a row
lock through the calculation and result write. It picks only its own
calculation revision. Keep the matching release for older pending reports.

- After a save the worker checks again immediately. Idle checks and
  Psycopg `OperationalError` back off for 1, 2, 4, 8, 16 and then 30 seconds
  between attempts. A request arriving during a wait can take that long
  to be picked up. Each poll opens another connection.
- A database error can mean a lost commit reply. The service reports the
  first operational error in a streak and checks the queue again. Inspect
  the saved receipt. Persistent connection failures keep retrying, so
  monitor pending age and database access. Other exceptions stop the
  process with a fixed error. Check the release and schema before restarting.
- Ctrl+C or SIGTERM wakes an idle wait. An active pass can finish and close
  its connection before exit. Give the supervisor a shutdown grace period
  longer than the worst expected pass, with a hard outer deadline. A forced
  stop can leave a row locked until PostgreSQL notices the disconnect.
  Uncommitted work can run again. Keep the calculation short and repeatable,
  without payments, email or other external effects.
