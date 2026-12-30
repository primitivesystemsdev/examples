# Run a PostgreSQL report worker on Fly.io

Add a background report to your existing Node app without cloning this repo.
You need an HTTP server and a PostgreSQL primary. The app and worker run as two
[process groups](https://docs.fly.io/launch/processes). Only the web group
receives HTTP. The worker polls for reports even with no traffic. Deploying a
new group creates at least one billable Machine. Review [pricing](https://fly.io/pricing/)
before deploying. Both groups receive the same [app secrets](https://docs.fly.io/apps/secrets).
Use separate apps if the processes require separate secret access.

## Stage the worker locally

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x, both locally and in your image.
If you already have `postgres-worker/`, keep it and go to
[Update an existing install](#update-an-existing-install). Otherwise, run this
from your app root.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.0 --init --postgres
```

This creates `postgres-worker/` with the queue, routes, `server/service.mjs` and
`server/SERVICE.md`. It doesn't change your app, install `pg` or connect to a database.
Review the files. Then stay in your app root and test the routes offline.
You don't need a database or Fly.io account yet.

```sh
node --test postgres-worker/server/route.test.mjs
```

## Connect the routes and pool

Connect the [request routes](../../postgres-worker/route.md#wire-the-three-routes)
with your existing authorization checks. Review `postgres-worker/server/schema.sql`
and apply it through your normal migration process before starting a worker.

Add your [dedicated pool](../SERVICE.md#add-your-pool) as
`postgres-worker/server/pool.mjs`. Use the same primary as the web app,
a restricted role and verified TLS for remote connections. Keep credentials
in existing app secrets. Then check its syntax from your app root.

```sh
node --check postgres-worker/server/pool.mjs
```

This doesn't load the pool or verify database access. Try
[pickup with sample orders](../SERVICE.md#check-pickup-with-sample-orders)
on a disposable database before using real orders.

Make sure the final image includes the worker files, the pool's imports and
`pg` as a runtime dependency. Setup makes the files readable only by you, so
check that the image's runtime user can read them.

## Merge the process settings

[fly.example.toml](fly.example.toml) is illustrative. Don't deploy it as is.
It assumes the image starts in the app root and `server.mjs` listens on
`0.0.0.0:8080`. Merge its process settings into your `fly.toml`. Keep your app name,
region, web command, port, services and groups. Deploying drops Machines for omitted groups.

The `iad` region (Ashburn) is a sample value. Don't change an existing app's
region to match. For a new app, choose a
[supported region](https://docs.fly.io/reference/regions) near your PostgreSQL primary.

- Add `worker = "node postgres-worker/server/service.mjs"` under `[processes]`.
  If you used the default group, include `app` explicitly with its current
  start command. Process commands replace `CMD`. Any image `ENTRYPOINT` must
  run the supplied command and forward signals.
- Scope each HTTP or TCP service to its existing groups. Keep the worker
  out of those lists. Check that your app-level settings suit both groups.
- Keep at least one worker Machine running. Web traffic can't wake it. Each
  extra one opens its own pool, so count those connections before scaling.
- Both processes must handle the configured shutdown signal. The example
  allows up to 120 seconds for a 90-second report. The
  [shutdown window](https://docs.fly.io/blueprints/long-running-tasks)
  is best effort. An interrupted report can run again after the five-minute
  lease expires. Keep each calculation read-only and well within the lease.

Sign in to the Fly CLI and run `fly config validate --strict --config fly.toml`.
Review the diff before using your normal deployment process. In staging,
check both groups with `fly status`. Use one [test request](../../postgres-worker/route.md#try-an-interrupted-request)
as the same authorized owner. Let the worker pick it up instead of running
`demo.mjs work`. An idle worker can wait up to 30 seconds between checks. If the
reply goes missing, confirm the original ID and input before retrying.
A polling log alone doesn't prove completion.

## Update an existing install

If you already have `postgres-worker/server/service.mjs`, keep it and
[connect the routes and pool](#connect-the-routes-and-pool). To add it to an
older, unmodified install, use a checkout of this repo. From the repo root, run

```sh
node --test examples/postgres-service/prepare.test.mjs &&
recipe="$PWD/examples/postgres-service"
```

In the same shell, switch to your app root and run

```sh
node "$recipe/prepare.mjs" --stage
```

[The helper](../prepare.mjs) compares your input, queue and report modules with
the checkout, then adds [service.mjs](../service.mjs) if absent. It never
overwrites files or changes `fly.toml`. For modified code, use the
[manual setup](../README.md#connect-the-worker). Next, connect the routes and
pool. Then run `node "$recipe/prepare.mjs" --check` from your app root.
