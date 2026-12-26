# Add a Railway worker to an app that already uses PostgreSQL

Your web app returns 202 for a report. A second [persistent service](https://docs.railway.com/services) picks it up and reads the orders. Both services use the same repository and PostgreSQL primary. They need no shared disk.

Use a Node app with a root `package.json`, lockfile and `pg` runtime dependency. This recipe uses [Railpack](https://docs.railway.com/builds/railpack) and an always-on plan. Check [pricing](https://docs.railway.com/pricing/plans) first. Even an empty queue can cost money because [polling keeps services awake](https://docs.railway.com/pricing/free-plan).

## Save one request before starting the worker

[Connect the worker](README.md#connect-the-worker) in your app. Include [service.mjs](service.mjs) and your own `pool.mjs` beside `queue.mjs`, `report.mts` and `input.mjs` in `postgres-worker/server/`. Export a dedicated `pg.Pool` named `pool` that works in plain Node. Commit the code without credentials. Keep your app’s start script unchanged.

Apply [schema.sql](../postgres-worker/schema.sql) then [demo-orders.sql](../postgres-worker/demo-orders.sql) once in a fresh staging database. Keep other workers disconnected. Through your [authenticated app](../postgres-worker/route.md), send this JSON once to `POST /reports` as the test owner matching the `demo-alice` rows.

```json
{"id":"railway-november","input":{"month":"2026-11"}}
```

Even if you lost the reply, send the original body to `POST /reports/requests/confirm`. This only reads. Expect 202 and `Location: /reports/railway-november`. Resolve any other outcome before deploying.

## Configure only the new service

Create an [empty service](https://docs.railway.com/deployments/monorepo) called `report-worker`. Use one replica with [Serverless](https://docs.railway.com/deployments/serverless) off. Leave the cron schedule, public domain and [healthcheck](https://docs.railway.com/deployments/healthchecks) unset. This process opens no port.

Keep the service root at the app directory. These [command overrides](https://docs.railway.com/builds/build-and-start-commands) assume a dashboard-managed service with no Dockerfile. If [project infrastructure code](https://docs.railway.com/infrastructure-as-code) manages this worker, review changes there first.

**Build Command** checks the files after dependency installation without contacting PostgreSQL.

```sh
node --version && node --check postgres-worker/server/pool.mjs && node --check postgres-worker/server/service.mjs && node --test postgres-worker/server/route.test.mjs
```

**Start Command** replaces the [Railpack shell](https://docs.railway.com/deployments/start-command) with Node so it can receive shutdown signals.

```sh
exec node postgres-worker/server/service.mjs
```

- Set [`RAILPACK_NODE_VERSION`](https://railpack.com/languages/node/) to `24.24.0` and check the build log. Node runs `.mts` directly.
- Use [worker variables](https://docs.railway.com/variables) for the pool settings. Leave web secrets out. Even sealed values are available to builds. Review install scripts. Grant schema usage, read and update access to `primitive_reports.jobs` and read access to the source rows.
- For Railway Postgres in the same environment, use its [private hostname](https://docs.railway.com/networking/private-networking). Verify the [database certificate](https://github.com/railwayapp-templates/postgres-ssl#certificates) covers it and the pool trusts the issuing CA. Check [pg’s SSL options](https://node-postgres.com/features/ssl#usage-with-connectionstring) before combining a connection string with a custom CA. Stop if verification fails.
- Set [`RAILWAY_DEPLOYMENT_DRAINING_SECONDS`](https://docs.railway.com/variables/reference) to cover a bounded pass plus pool shutdown. The default is zero. On [SIGTERM](https://docs.railway.com/deployments/deployment-teardown) the worker lets an active pass finish. Keep the pass well within its five-minute lease.

In Settings, connect the app repository and reviewed branch. [Review staged changes](https://docs.railway.com/deployments/staged-changes) and deploy only the worker. Future pushes can trigger both services.

## Verify pickup

`Report worker polling.` means the loop started. As the same owner, read `GET /reports/railway-november`. Honor `Retry-After` while pending. Idle polls can be 30 seconds apart. Expect 200, `succeeded`, five orders checked and two exceptions.

If it stays pending, check the deployed revision, logs, database target and permissions. [Interrupted work can repeat](README.md#what-happens-on-a-restart). Keep the calculation read-only. For a one-off test, [remove the worker deployment](https://docs.railway.com/deployments/deployment-actions#remove) when finished.

We tested the build and start commands locally on Node 24.24.0 and 26.15.1. With PostgreSQL 17 over a local socket, the worker finished one active report after SIGTERM and shut down on SIGINT while idle. We haven’t tested a Railway deployment or its TLS setup.

## Run a longer report on a closed month

For a report that takes 15 minutes, first freeze the orders, payments and refunds for the month across all accounts. The worker renews its lease as it reads each page. A claim has 30 minutes **including the final save**. Keep the result under 64 KiB.

Use another staging database and a separate service. Leave the worker above on its original queue. A worker picks the oldest available job, so a different request ID won’t separate the two modes.

1. Set up [the November constraint and validator](../next-postgres/README.md#run-a-15-minute-report-from-nextjs) in the new database and app. Stop before sending a request. Keep the edited `input.mjs` and its neighbour `month.mjs` in both builds. Keep `check-job-input.mjs` one level above `server/`. Rebuild Next.js after changing the allowed months.
2. Give the [worker pool](SERVICE.md#run-a-long-report-on-a-closed-month) at least two connections and finite timeouts well below five minutes. Use the build command above. Set the new service’s **Start Command** to

   ```sh
   exec node postgres-worker/server/service.mjs --closed-month
   ```

3. Check for `Closed-month report worker polling.` before sending anything. If you see `Report worker polling.`, stop that service and check its start command.
4. Send `{"id":"railway-november-closed","input":{"month":"2026-11"}}` once to `POST /reports` as `demo-alice`. To recover a lost reply, send that same body to `POST /reports/requests/confirm`. Expect 202 while pending or 200 when done. Check `GET /reports/railway-november-closed` for five orders and two exceptions.

Avoid deploying while a report is running. On SIGTERM the worker stops polling and lets the current pass finish. If the process is killed before it saves, a later claim can start over. Keep the same queue, request ID and frozen rows. Check the original request before taking further action.

We ran this command locally on both Node versions above. With the orders table locked, we sent SIGTERM after the worker claimed the report. Once the lock cleared, the worker saved the result on its first attempt and exited cleanly.
