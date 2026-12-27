# Can a cron job run my first PostgreSQL report?

Yes, if the report can wait until the next scheduled run and one report per run is enough.
Try two runs by hand. The first should finish November’s report. The second
should exit without doing it again. For faster pickup,
[keep a worker running](README.md).

Use macOS or Linux, Bash or Zsh, Node 24.24+ on 24.x or 26.15.1+ on 26.x,
npm 11 and a local PostgreSQL 17 server. You’ll need `createdb`, `psql` and
permission to create a disposable database. Start outside your app with a
clean shell. npm downloads code. The trial uses no cloud account or timer.

## Install the worker

[Review the npm starter](../first-worker-package/README.md#start-a-postgresql-worker).
Run this block once. Stop on any error.

```sh
trial="$(mktemp -d "${TMPDIR:-/tmp}/report-cron.XXXXXXXX")" &&
cd "$trial" &&
pwd -P &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.52.0 --init --postgres &&
cd postgres-worker &&
cat package.json
```

Check for `pg` 8.23.1. Install the driver and look at the files that will
create the tables and submit the request.

```sh
npm install --workspaces=false --ignore-scripts &&
cd server &&
cat schema.sql demo-orders.sql demo.mjs
```

Read [local-demo-pool.mjs](local-demo-pool.mjs) and save it as a **new**
`pool.mjs` in this `server` folder. It connects only through a local Unix
socket. Keep it out of deployments. Check the saved copy.

```sh
shasum -a 256 pool.mjs
```

Expect `ff72ea56d2d135bf99e7ebddfa83925da4c85406622369a15b6692abbc9ff480`.
Stop if it differs.

## Save once and check the request

Set `PGHOST` to your local socket directory. It’s often `/tmp` on macOS
or `/var/run/postgresql` on Linux. Set `PGUSER` and `PGPORT` if needed.
Use a local test server with no other workers. If the database exists,
**stop**. Leave it intact.

```sh
export PGHOST=/tmp PGDATABASE=primitive_worker_demo
createdb --encoding=UTF8 --template=template0 "$PGDATABASE" &&
psql -X -v ON_ERROR_STOP=1 -f schema.sql &&
psql -X -v ON_ERROR_STOP=1 -f demo-orders.sql &&
node demo.mjs submit
```

Even if the last command lost its reply, check the same request.

```sh
node demo.mjs confirm
```

Continue only on `pending`. If it already finished, read the result.
For any other reply, [check the original request](../postgres-worker/README.md#run-one-report-locally).

## Run one pass

Keep this shell in `server`. The worker can claim **any eligible report**.
Only November should be in this queue.

```sh
node service.mjs --once
```

Expect `{"status":"succeeded"}`. Check the receipt even if the worker
exits with an error.

```sh
node demo.mjs confirm
```

Look for five orders and two exceptions. One order is over by 2,599 cents,
another is short by 2,500. Once you’ve confirmed success, try another run.

```sh
node service.mjs --once
node demo.mjs confirm
```

Expect `{"status":"idle"}` and the same saved result. Both runs exit 0.
[Check a different outcome](SERVICE.md#pick-up-at-most-one-report) before
starting more work.

When finished, remove only the disposable database and folder you created.
For [Railway](RAILWAY.md#run-one-report-per-railway-cron-job) or
[Azure Container Apps Jobs](azure/README.md), use a separate staging
database and a restricted worker connection with verified TLS.
