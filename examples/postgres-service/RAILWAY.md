# Run a background worker on Railway with PostgreSQL

Your web app returns 202 for a report. A second [persistent service](https://docs.railway.com/services) picks it up and reads the orders. Both services use the same repository and PostgreSQL primary. They need no shared disk.

**No app yet?** [Run one TypeScript report on Railway](#run-a-first-report-without-a-web-app) with the generated worker alone. Check the result after the worker exits.

**Have your own SQL?** [Try your query before adding a service](#run-your-own-query-on-railway). Skip the November setup below. It expects an HTTP route test your worker doesn’t have.

For occasional month-end reports, [try one pass locally](LOCAL.md) or [run one report on a schedule](#run-one-report-per-railway-cron-job). Skip the always-on setup for a scheduled worker.

Use a Node app with a root `package.json`, lockfile and `pg` runtime dependency. These setups use [Railpack](https://docs.railway.com/builds/railpack). For continuous pickup, choose an always-on plan. Check [pricing](https://docs.railway.com/pricing/plans) first. Even an empty queue can cost money because [polling keeps services awake](https://docs.railway.com/pricing/free-plan).

## Save one request before starting the worker

[Connect the worker](README.md#connect-the-worker) in your app. Include [service.mjs](service.mjs) and your own `pool.mjs` beside `queue.mjs`, `report.mts` and `input.mjs` in `postgres-worker/server/`. Export a dedicated `pg.Pool` named `pool` that works in plain Node. Commit the code without credentials. Keep your app’s start script unchanged.

Use the reports path your app already configured for every request on this page. If it is `/api/reports`, submit there, confirm at `POST /api/reports/requests/confirm` even after a lost reply, expect `Location: /api/reports/railway-november` and read that path.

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

## Run your own query on Railway

**Lost a reply or restarted?** Keep the original worker, primary and schema. [Check a partial deployment](../postgres-report/README.md#check-a-worker-after-an-interrupted-deploy) before pickup. In your app, recheck access and call `confirm(appPool, { owner, id, input })` with the authenticated owner, saved ID and original input. For `succeeded`, read the saved result. For `pending`, check the worker, allow for a five-minute lease and confirm again. Stop on any other outcome. Never submit again to check.

**First report?** Try the [overdue bills query](../postgres-report/README.md#try-a-query) in a fresh local folder. With First Worker 0.61.2, `primitive-first-worker --init --postgres --report './bills.mts#buildReport'` generates the worker without running the query. Follow the local database steps. [Run one pass](../postgres-report/README.md#check-the-request) and confirm `due-1` again. Expect two overdue bills for Alice and no request for Bob. Keep the demo owners local.

For continuous pickup of a read-only query, use an existing [Railway infrastructure project](https://docs.railway.com/infrastructure-as-code) with the app at the repo root, `pg@8.23.1` and Railway CLI 5.42.1 or newer. Skip the November and cron instructions.

1. [Connect your tables](../postgres-report/README.md#use-your-own-tables) in staging. Apply your generated schema once. Replace the demo pool. Grant the worker `USAGE` on that schema, `SELECT` and `UPDATE` on its jobs table and `SELECT` on the source rows. Check [private networking and TLS](#configure-only-the-new-service).
2. Save [the build test](railway-check.mjs.template) as `postgres-worker/server/railway-check.mjs`. Pin the schema from the approved `postgres-worker/server/job.json` independently in this command and [the staging example](report-worker.ts.example).

   ```sh
   REPORT_SCHEMA=replace-with-reviewed-schema node --test postgres-worker/server/railway-check.mjs
   ```

3. Add the example inside your existing `.railway/railway.ts` callback. Keep all resources and use the app’s reviewed staging source. Reference the shared `REPORT_WORKER_DATABASE_URL` for that role on the same primary. Keep secrets out of code. Check that 210 seconds covers a pass and shutdown.
4. Review [`railway config plan --environment staging`](https://docs.railway.com/cli/config). Stop unless it adds only `report-worker`. Confirm one approved request is pending before deploying the worker. Check that same request afterwards.

We tested the configuration with `railway@3.26.0` locally. The build checks the queue, query bytes and export name without importing your query or pool. The service checks the function before claiming work. Deployment and TLS remain untested.

## Run one report per Railway cron job

A daily [Railway cron job](https://railway.com/features/cron-jobs) picks up **at most one report per run**. Two requests can take two days. Cron requires Hobby or higher. Check [pricing](https://docs.railway.com/pricing/plans) first. Even an idle check uses CPU and memory.

Use the [November request above](#save-one-request-before-starting-the-worker) on a fresh staging primary with no other workers. Older workers can ignore `--once`. Set `recipe` to the absolute path of this checkout’s `examples/postgres-service`. Use a dedicated `pool.mjs` that verifies TLS for the staging primary. Leave the local socket example on your laptop. Check the files from the app root before committing. Skip the polling command printed by [prepare.mjs](prepare.mjs).

```sh
node "$recipe/prepare.mjs" --stage &&
node "$recipe/prepare.mjs" --check
```

Check that `report-cron` is unused in `staging`. Use the [build command and database settings](#configure-only-the-new-service) above with one replica on the same primary. Replace the polling start command with the one below. Bound connection, query and statement times so the save fits well inside the five-minute lease. Choose one setup.

**Dashboard.** Create an empty service named `report-cron`. In Settings choose [Restart Policy](https://docs.railway.com/deployments/restart-policy) **Never**, **Cron Schedule** `0 2 * * *` (daily around 02:00 UTC) and this **Start Command**.

```sh
exec node postgres-worker/server/service.mjs --once
```

Connect the reviewed app branch and deploy only this worker. New services [cannot use railway.json or railway.toml](https://docs.railway.com/config-as-code).

**Existing Railway infrastructure as code.** Adapt [this fragment](report-cron.ts.example) inside your [current `.railway/railway.ts`](https://railway.com/guides/railway-infrastructure-as-code). It uses the app’s GitHub `source` and an existing [shared variable](https://docs.railway.com/infrastructure-as-code/reference#environment-variables) for the restricted worker role. Match references to your pool. Keep secrets out of code. Review [`railway config plan --environment staging`](https://docs.railway.com/cli/config). Apply through your usual process only if adding this worker is the sole change.

### Check the first run by hand

Well before the next slot, verify the project with `railway status`. With the request still pending and no active run in **Cron Runs**, [trigger one pass](https://docs.railway.com/cli/cron).

```sh
railway cron run --service report-cron --environment staging
railway cron list --service report-cron --environment staging
```

Allow a few minutes. Repeat only `list`. Look for `EXITED` in the list and `{"status":"succeeded"}` in the logs. [Idle](SERVICE.md#pick-up-at-most-one-report) also exits cleanly. As the same owner, check `GET /reports/railway-november` for 200, five orders and two exceptions.

[Railway skips a slot](https://docs.railway.com/cron-jobs) while the previous run is active. It won’t stop that run for you. On `SKIPPED` or a lost reply, check the active run and original request. Avoid overlapping manual runs. Once the worker exits, leave pending work for the next slot. Remove the trial service through the dashboard or your existing infrastructure workflow when finished.

We tested this fragment with `railway/iac` 3.26.0 and TypeScript 5.9.3. It added one service in staging and none in production or preview. On Node 24 and 26 with local PostgreSQL 17, the first pass saved the report and the second was idle. The original owner got 200 and another account got 404. We haven’t deployed this schedule to Railway.

## Run a longer report on a closed month

For a report that takes 15 minutes, first freeze the orders, payments and refunds for the month across all accounts. The worker renews its lease as it reads each page. A claim has 30 minutes **including the final save**. Keep the result under 64 KiB.

Use another staging database and a separate service. Leave the worker above on its original queue. A worker picks the oldest available job, so a different request ID won’t separate the two modes.

1. Set up [the November constraint and validator](../next-postgres/README.md#run-a-15-minute-report-from-nextjs) in the new database and app. Stop before sending a request. Keep the edited `input.mjs` and its neighbour `month.mjs` in both builds. Keep `check-job-input.mjs` one level above `server/`. Rebuild Next.js after changing the allowed months.
2. Copy [service.mjs](service.mjs) and [the November test](railway-november.test.mjs.template) from the same checkout into `postgres-worker/server/`. Save the test as `railway-november.test.mjs`. Add a [worker pool](SERVICE.md#add-your-pool) with at least two connections and finite timeouts well below five minutes.
3. Run this **Build Command** locally from the app root before committing. Use it on the new service too. The test confirms a simulated November request and expects December to fail before lookup. It catches a missing November entry or the original unrestricted validator. It can’t verify the database constraint or that the orders are frozen.

   ```sh
   node --version && node --check postgres-worker/server/pool.mjs && node --check postgres-worker/server/service.mjs && node --test --test-concurrency=1 postgres-worker/server/route.test.mjs postgres-worker/server/railway-november.test.mjs
   ```

   Set the new service’s **Start Command** to

   ```sh
   exec node postgres-worker/server/service.mjs --closed-month
   ```

4. Check for `Closed-month report worker polling.` before sending anything. If you see `Report worker polling.`, stop that service and check its start command.
5. Send `{"id":"railway-november-closed","input":{"month":"2026-11"}}` once to `POST /reports` as `demo-alice`. To recover a lost reply, send that same body to `POST /reports/requests/confirm`. Expect 202 while pending or 200 when done. Check `GET /reports/railway-november-closed` for five orders and two exceptions.

Avoid deploying while a report is running. On SIGTERM the worker stops polling and lets the current pass finish. If the process is killed before it saves, a later claim can start over. Keep the same queue, request ID and frozen rows. Check the original request before taking further action.

We ran this command locally on both Node versions above. With the orders table locked, we sent SIGTERM after the worker claimed the report. Once the lock cleared, the worker saved the result on its first attempt and exited cleanly.

## Run a first report without a web app

Run [the TypeScript report](../postgres-worker/report.mts) once, then check the result after the process exits. This trial uses a disposable Railway Postgres 17 primary on port 5432. Check [costs](https://docs.railway.com/pricing/plans) first. Skip the app and cron steps on this page.

In an empty repository, [generate the worker](../first-worker-package/README.md#start-a-postgresql-worker) with Node 24.24.0 and npm 11.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.67.0 --init --postgres &&
cd postgres-worker
```

Review the files, then run `npm install --package-lock-only --workspaces=false --ignore-scripts`. Save this as `server/pool.mjs`. Commit the worker and lockfile without credentials.

```js
import { Pool } from "pg";

const { REPORT_HOST: host, REPORT_DATABASE: database, REPORT_PASSWORD: password, REPORT_CA: ca } = process.env;
if (!/^[a-z0-9-]+\.railway\.internal$/i.test(host) || !database || !password || !ca?.trim()) {
  throw new Error("Check the private database settings.");
}
export const pool = new Pool({
  host, port: 5432, database, user: "report_worker", password,
  ssl: { ca, rejectUnauthorized: true }, max: 1,
  connectionTimeoutMillis: 5000, statement_timeout: 30000, query_timeout: 35000,
});
```

On the empty staging primary, apply [schema.sql](../postgres-worker/schema.sql) and [demo-orders.sql](../postgres-worker/demo-orders.sql) once. Create a fresh, unprivileged `report_worker` login with no role memberships. With the worker stopped, run this as the table owner. The worker can update the five fields used for pickup and completion. The owner, ID, input and order data stay read-only.

```sql
GRANT USAGE ON SCHEMA primitive_reports TO report_worker;
GRANT SELECT ON primitive_reports.jobs TO report_worker;
GRANT UPDATE (attempts, status, claim_token, lease_until, result)
  ON primitive_reports.jobs TO report_worker;
GRANT SELECT ON primitive_reports.demo_orders TO report_worker;
INSERT INTO primitive_reports.jobs (owner, id, input)
VALUES ('demo-alice', 'railway-first', '{"month":"2026-11"}');
```

Check this row now and after deployment. If you lose a reply, repeat only the read. Start with `pending` and zero attempts.

```sql
SELECT input, status, attempts, result FROM primitive_reports.jobs
WHERE owner = 'demo-alice' AND id = 'railway-first';
```

Create an [empty Railpack service](https://docs.railway.com/deployments/monorepo) in the same [staging environment](https://docs.railway.com/networking/private-networking). Use one replica and [Restart Policy **Never**](https://docs.railway.com/deployments/restart-policy). Leave cron, public domains, volumes and healthchecks unset.

- Set **Root Directory** to `/postgres-worker`. That's where [Railpack](https://railpack.com/languages/node/) finds the manifest. Set `RAILPACK_NODE_VERSION` to `24.24.0`.
- In [service variables](https://docs.railway.com/variables), set `REPORT_HOST` to `${{Postgres.RAILWAY_PRIVATE_DOMAIN}}` and `REPORT_DATABASE` to `${{Postgres.PGDATABASE}}`. Adjust `Postgres` to match the service name. Seal the restricted login's password as `REPORT_PASSWORD`. Builds can read it too.
- From a trusted shell in the database container, copy the [public CA certificate](https://github.com/railwayapp-templates/postgres-ssl#verifying-the-server) at `/var/lib/postgresql/data/certs/root.crt` into `REPORT_CA` as multiline PEM. Never copy private keys. Stop if the private hostname or CA fails verification.
- **Build Command** `node -p 'require.resolve("pg")' && node --check server/pool.mjs && node --test server/route.test.mjs`
- **Start Command** `exec node server/service.mjs --once`

Connect the reviewed branch and deploy only this service. Avoid pushing changes during the trial. A [clean exit](https://docs.railway.com/deployments/deployment-actions) can also mean `idle`. Look for `{"status":"succeeded"}` and verify the saved November result has five orders and two exceptions, `order-1002` (+2599 cents) and `order-1005` (−2500 cents).

On `pending`, check logs and allow for the five-minute lease. After an interruption, [restart the deployment](https://docs.railway.com/deployments/deployment-actions) only if the same request still needs work and no run is active. Stop on `failed` or a missing or mismatched request.

On a local PostgreSQL 17.12 primary we ran this report with the column grants above. After a database restart the result was unchanged and `attempts` was still 1. That test used a private socket. We haven’t verified a live Railway deployment or the TLS connection.

Remove the disposable service and database when done. For real requests, [let the app authorize each owner](../postgres-worker/route.md).
