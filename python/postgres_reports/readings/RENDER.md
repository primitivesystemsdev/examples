# Run a FastAPI CSV worker on Render

FastAPI saved the export and returned `202`. Who writes the file if nobody opens the page again?

Run [the Python service](service.py) as a [Render background worker](https://render.com/docs/background-workers). It polls the same PostgreSQL primary as the app. It can finish requests and remove expired files for **every owner**. If you already have a worker, [run the two operations there](README.md#save-once-and-check-by-id).

## Check the worker before paying for it

[Run the local pickup test](RAILWAY.md#check-pickup-locally) on a disposable database. It checks a 1,001-row export, expiry and shutdown. Then, from `python/` in the same checkout as your app on macOS or Linux, use Python 3.11+ to run

```sh
python -EBS -m postgres_reports.readings.stage_worker --render
```

This only copies files. Inspect `readings-worker/`, including the hidden [Python version](https://render.com/docs/python-version). Expect ten files, with [render.yaml](render-worker.yaml) at the top level and no connection string. The [copier](stage_worker.py) refuses an existing destination. Check for a partial copy after an error.

## Connect one staging worker

1. [Connect FastAPI](README.md#connect-your-app) and apply [the schema](schema.sql) once through your app. Give the worker a separate role with schema usage, read access to `readings`, read and update on `daily_exports`, and read, insert and delete on `daily_parts`. Use the same trusted schema in both search paths. Set finite database connection, lock and statement timeouts.
2. Check the service name and region in `render.yaml`. The default is Oregon. For [Render Postgres](https://render.com/docs/postgresql-creating-connecting), use the database’s region and account so the worker can use its internal address. Put the **contents** of `readings-worker/` at the root of a private repository, including the license and `.python-version`. Check for a conflicting `PYTHON_VERSION` override.
3. Review the [Blueprint](https://render.com/docs/blueprint-spec) before applying it. Expect **one paid worker** with 0.5 CPU and 512 MB of memory. It starts polling on the first deploy. Get approval for the cost and the queue it will drain. In Render, create a Blueprint from the private repo and enter the worker role’s `REPORT_DSN` in the initial prompt. Keep it out of Git and logs. The worker creates no database and runs no migrations.
4. Review updates separately. Service auto-deploys are off. [Blueprint Auto Sync](https://render.com/docs/infrastructure-as-code) has its own setting. Set it to **No** to review configuration changes before syncing. Update the connection string in the service settings when it changes.

## Verify delivery

[Save a synthetic request](README.md#save-once-and-check-by-id) in staging. Skip manual pickup. Close the page and read the same request as the same owner. For 1,001 readings, expect `ready`, two parts and the receipt’s SHA-256 over the joined CSV. A polling message only confirms startup.

If it stays pending, check the revision, role, schema and logs before submitting anything else. The worker backs off for up to 30 seconds when idle. A persistent failure on the oldest job can delay others. On SIGTERM the process checks for shutdown between operations. The Blueprint allows 300 seconds to finish. After a rollback, another attempt can see newer readings. Check the original receipt first.

Stop the test worker when you finish and check the remaining charges. Keep the API and worker on compatible revisions when you update them.
