# Run a PostgreSQL report worker on Fly.io

Use one existing Node app with an HTTP server, a PostgreSQL primary and two
[process groups](https://docs.fly.io/launch/processes). Only the web group
receives HTTP. The worker polls for reports even with no traffic. Deploying a
new group creates at least one billable Machine. Review [pricing](https://fly.io/pricing/)
before deploying. Both groups receive the same [app secrets](https://docs.fly.io/apps/secrets).
Use separate apps if the processes require separate secret access.

## Stage the worker locally

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. From the examples repository
root, check the process command offline and save the recipe path.

```sh
node --test examples/postgres-service/prepare.test.mjs &&
recipe="$PWD/examples/postgres-service"
```

Switch to your app root in that shell. If you already have `postgres-worker/`,
keep it and skip generation. Otherwise review the
[starter](../../first-worker-package/README.md) and run

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.40.0 --init --postgres
```

That release includes the queue and routes. To add the polling process, run

```sh
node "$recipe/prepare.mjs" --stage
```

[The helper](../prepare.mjs) checks the original input, queue and report modules against this checkout,
then copies [service.mjs](../service.mjs) into `postgres-worker/server/` if
absent. It never overwrites files or changes `fly.toml`. For modified code,
review the [manual setup](../README.md#connect-the-worker).

Connect the [request routes](../../postgres-worker/route.md#wire-the-three-routes)
with your existing authorization checks. Review and apply the queue schema
through your normal migration process before starting a worker.

Add your [dedicated pool](../SERVICE.md#add-your-pool) as
`postgres-worker/server/pool.mjs`. Use the same primary as the web app,
a restricted role and verified TLS for remote connections. Keep credentials
in existing app secrets. Make sure the final image includes the worker files,
the pool's imports and `pg` as a runtime dependency.

```sh
node "$recipe/prepare.mjs" --check &&
node --check postgres-worker/server/pool.mjs &&
node --test postgres-worker/server/route.test.mjs
```

These checks run offline. They don't load the pool or verify database access.
Try [pickup with sample orders](../SERVICE.md#check-pickup-with-sample-orders)
on a disposable database before using real orders.

## Merge the process settings

Review [fly.example.toml](fly.example.toml). The example assumes the image
starts in the app root and `server.mjs` listens on `0.0.0.0:8080`. Keep
your own app name, region, web command, port, services and existing groups.
Deploying drops Machines for omitted groups.

- Add the printed `worker` command under `[processes]`. If you used the
  default group, include `app` explicitly with its current start command.
  Process commands replace `CMD`. Any image `ENTRYPOINT` must run the
  supplied command and forward signals.
- Scope each HTTP or TCP service to its existing groups. Keep the worker
  out of those lists. Check that your app-level settings suit both groups.
- Both processes must handle the configured shutdown signal. The example
  allows up to 120 seconds for a 90-second report. The
  [shutdown window](https://docs.fly.io/blueprints/long-running-tasks)
  is best effort. An interrupted report can run again after the five-minute
  lease expires. Keep each calculation read-only and well within the lease.

Sign in to the Fly CLI and run `fly config validate --strict --config fly.toml`.
Review the diff before using your normal deployment process. In staging,
check both groups with `fly status`. Use one [test request](../../postgres-worker/route.md#try-an-interrupted-request)
as the same authorized owner. Let the worker pick it up instead of running
`demo.mjs work`. If the reply goes missing, confirm the original ID and
input before retrying. A polling log alone doesn't prove completion.
