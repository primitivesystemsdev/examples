# A FastAPI worker on your existing PostgreSQL database

How few invoices add up to an approved payment of 12,000 cents?
The API saves the approved amounts before returning 202. A separate Python
process can finish the calculation on another machine after the API stops.

## Try the calculation offline

Extract the ZIP into an empty directory. From the extracted
`fastapi-postgres-worker/` directory, use Python 3.11+ with SQLite support.

```sh
python3 -EBS -m postgres_reports.preview
```

Expect `{"minimumInvoices":2}`. There are two distinct 6,000-cent invoices.
This runs the calculation in memory. It saves no job and opens no database.
Keep `first_worker/` and `postgres_reports/` together. The API and worker
share the batch schema and the revision of the approved calculation.

To try shutdown before connecting to PostgreSQL, run these checks on
macOS or Linux. Expect five passes. They use simulated work.

```sh
python3 -EBS -m unittest -v postgres_reports.test_service
```

## Test a restart on a disposable database

Review `postgres_reports/test_reports.py`. Set and export `TEST_REPORT_DSN`
privately for a **disposable** PostgreSQL database. The tests create and
drop schemas and need permission to create temporary tables. They skip
without this setting.

From the same directory, run the following in Bash or Zsh with uv.
The first run may download packages.

```sh
uv run --isolated --no-project --with fastapi==0.168.3 --with httpx==0.29.0 \
  --with 'psycopg[binary]==3.3.11' \
  python -EB -m unittest -v postgres_reports.test_reports
```

Expect four passes and zero skips. Two concurrent submissions produce
one saved row. A new API process reads the result. Another test interrupts
one worker while a second worker finishes a different owner's report.

## Connect an app

Keep both package directories importable at the top level in both
environments. Do not overwrite an existing `first_worker/`. Use the same
reviewed source, FastAPI with Pydantic 2 and Psycopg 3. Apply
`postgres_reports/schema.sql` once through your migration process. Use a
trusted schema on the same primary. Keep connection settings private.

Already tried SQLite? Check any earlier receipts in their original store
before enabling POSTs here. Changing databases does not move jobs.

- **Web app.** Mount `postgres_reports.routes.reports` under `/api` with
  your sign-in dependency and server-side approval lookup. Keep CSRF and
  access checks. Save a stable request ID before submitting. POST
  `/api/reports/march` with no body for an approved request named `march`.
- **Worker.** In a separate process, set `REPORT_DSN` privately. From this
  directory, run `python3 -EB -m postgres_reports.worker` once to claim
  at most one eligible report across all owners. If requests can arrive
  at any time, use `python3 -EB -m postgres_reports.service` on macOS or
  Linux instead. Review `postgres_reports/SERVICE.md` for timeouts and
  shutdown first. An idle worker can take 30 seconds to notice a new job.
  The calculation holds a row lock and may repeat after a crash. Keep it
  short, pure and free of external effects.
- **Returning user.** GET the same URL as the original owner, including
  after a lost reply. Compare `id`, `revision` and `inputSha256` with the
  original approval. Check a pending report again later. On success, use
  the saved result. Stop on a missing or mismatched receipt. Never submit
  or approve again to recover a response.

See the [router wiring and limits](https://github.com/primitivesystemsdev/examples/blob/9a59e37977da94e0a72529ffdf2aaaab86e05a28/python/postgres_reports/README.md#mount-the-routes).
In that guide, use this directory wherever it says `python/`. The optional
[Full Stack FastAPI Template adapter](https://github.com/primitivesystemsdev/examples/tree/9a59e37977da94e0a72529ffdf2aaaab86e05a28/python/postgres_reports/full_stack)
requires its own checkouts.

## Source

These [Primitive Systems examples](https://github.com/primitivesystemsdev/examples)
use the included MIT license. At the release commit, paths are relative to
`python/` and this README comes from `postgres_reports/DOWNLOAD.md`.
Third-party packages are installed separately under their own licenses.
