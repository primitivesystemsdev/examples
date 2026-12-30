# Run a FastAPI CSV worker on Railway

Your API saved a request and returned 202. Who picks it up when the customer closes the tab?

Run [this process](service.py) beside the [FastAPI app](README.md#connect-your-app). They share PostgreSQL. The worker builds one CSV at a time and clears expired files. The API keeps serving the original request ID. If you already run a worker, you can [call the two operations separately](README.md#save-once-and-check-by-id).

## Check pickup locally

Use macOS or Linux. Start in `python/` in a checkout of [Primitive Systems examples](https://github.com/primitivesystemsdev/examples). The earlier one-shot ZIP doesn’t contain the service. Review the dependencies and use a **disposable PostgreSQL database**. Set `TEST_REPORT_DSN` privately for this test only. Its role needs permission to create and drop a schema.

With Python 3.11+ including SQLite and uv, run

```sh
uv run --isolated --no-project --with fastapi==0.168.3 --with httpx==0.29.0 \
  --with 'psycopg[binary]==3.3.11' \
  python -EB -m unittest -v postgres_reports.readings.test_live_service
```

Check that `test_build_expire_and_stop` passed. A skipped test means the service hasn’t been verified. The [test](test_live_service.py) saves a request, starts a separate process, checks all 1,001 rows through fresh FastAPI instances and moves expiry into the past. It checks that the worker deletes the parts, keeps the expired receipt and stops on SIGTERM. The HTTP calls stay in memory. A hard stop can leave the test schema behind.

For the foreground command, install [Psycopg](railway/requirements.txt) and set `REPORT_DSN` for the worker as described below. Only start it on a queue you intend to drain. It can act on **every owner's requests**.

```sh
python -EB -m postgres_reports.readings.service
```

## Make a worker directory

Run this in `python/` at the same revision as the app. It needs only the standard library.

```sh
python -EBS -m postgres_reports.readings.stage_worker
```

The [copier](stage_worker.py) creates `readings-worker/` with ten files including the hidden `.python-version`. It refuses to replace an existing directory. After a failure, inspect any partial copy. Review the files before adding them to your own app repo. Keep the service under `/readings-worker` at that repo’s root. Include the license. After changing the app’s worker code, stage again in a clean checkout and review the diff.

## Connect the second service

1. Apply [schema.sql](schema.sql) once through your app’s migrations. Point both services at the same writable primary and trusted schema. Keep untrusted writers out of the schema search path. The worker needs to read `readings`, read and update `daily_exports`, and read, insert and delete `daily_parts`. Grant schema usage and table access to a dedicated role. The worker runs no migrations.
2. In the same Railway project, create a separate persistent service. Set [Root Directory](https://docs.railway.com/deployments/monorepo) to `/readings-worker` and the [config file path](https://docs.railway.com/config-as-code/reference) to `/readings-worker/railway.json`. The config path starts at the repo root. Keep the API’s start command unchanged.
3. Set the worker’s `REPORT_DSN` privately. Use the [private PostgreSQL connection](https://docs.railway.com/databases/postgresql) for its role. If you store that connection as `WORKER_DATABASE_URL` on a service named `Postgres`, the [variable reference](https://docs.railway.com/variables) is `${{Postgres.WORKER_DATABASE_URL}}`. Keep connection strings out of the repo, shell arguments and logs. Set finite connect, lock and statement timeouts.
4. Review usage and pricing before you deploy. [Railpack](https://railpack.com/languages/python/) reads the Python version and requirements. [railway.json](railway/railway.json) sets one persistent replica and a [shell start command](https://docs.railway.com/deployments/start-command) with `exec` so Python receives signals. Leave the domain, cron and HTTP healthcheck unset.

## Prove it with one approved request

In staging, [save one synthetic export](README.md#save-once-and-check-by-id). When the API returns 202, **skip the manual pickup**. GET the same request as the same owner until it reaches `ready`. Download both parts if you used 1,001 readings and check the final CSV hash against the receipt. A startup message alone tells you only that polling began.

- **Still pending?** Check the deployed revision, database role, schema and worker logs. The worker tries one cleanup and one pickup per pass. Idle waits grow from one to 30 seconds. A database operational error also backs off, even if the other operation succeeded. A persistent failure on the oldest job can hold up later jobs. Other uncaught errors stop the process. The config allows three restarts on failure.
- **Deploying an update?** The worker checks for SIGTERM between operations. [Railway’s draining time](https://docs.railway.com/deployments/deployment-teardown) is set here to 60 seconds. Adjust it to your measured transaction time. Two workers can overlap briefly. Each locks one request and skips locked rows. If a transaction rolls back, the next attempt can see newer readings. Check the original receipt before retrying.
- **Expired?** Downloads close 24 hours after completion. The service deletes the parts and keeps the receipt. Another export needs a fresh approved ID. Account for storage, queue depth and per-owner limits in the app.
