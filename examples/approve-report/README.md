# Approve a report and queue it in one PostgreSQL transaction

Someone clicks **Approve November**. The app saves the approval, then exits before telling a worker. The record looks approved, but the customer never gets the report.

[Use one connection](report.mjs) for both writes. The worker sees the job only after the approval commits. If the browser misses the reply, check the original draft.

Using [Drizzle with postgres.js](../drizzle-report/README.md) or [Prisma 8](../prisma-report/README.md)? Keep both writes in the ORM transaction. The node-postgres helper below checks out its own connection.

## Try it with node-postgres

**Already sent the approval?** Go straight to [check the original](#check-the-original) in the same directory and database.

Start in an examples checkout on macOS or Linux with Node 24.24+ on 24.x or 26.15.1+ on 26.x, npm 11 and a local PostgreSQL 17 server. Use a fresh disposable database. The [queue](../postgres-worker/schema.sql), [orders](../postgres-worker/demo-orders.sql) and [draft](draft.sql) are for this exercise only. Stop on any error, including an existing database.

From the repository root, copy the example into an empty project. Keep this terminal open for its database settings.

```sh
trial="$(mktemp -d /tmp/approve-report.XXXXXXXX)" &&
mkdir -p "$trial/examples/postgres-worker" &&
cp -R examples/approve-report "$trial/examples/" &&
(cd examples/postgres-worker && cp input.mjs queue.mjs demo.mjs report.mts schema.sql demo-orders.sql "$trial/examples/postgres-worker/") &&
cd "$trial" &&
printf '%s\n' '{"name":"approve-report","private":true}' > package.json &&
npm install --workspaces=false --ignore-scripts --save-exact pg@8.23.1 &&
pwd -P
```

Set `PGHOST` to your local socket directory or loopback IP. Set `PGUSER` and `PGPORT` if needed. Check the server before continuing.

```sh
export PGHOST=/tmp PGDATABASE=primitive_worker_demo
createdb --encoding=UTF8 --template=template0 "$PGDATABASE" &&
psql -X -v ON_ERROR_STOP=1 -f examples/postgres-worker/schema.sql &&
psql -X -v ON_ERROR_STOP=1 -f examples/postgres-worker/demo-orders.sql &&
psql -X -v ON_ERROR_STOP=1 -f examples/approve-report/draft.sql
```

The draft belongs to `demo-alice`. Approve it once. Discard the response on purpose.

```sh
node examples/approve-report/trial.mjs approve >/dev/null
```

## Check the original

In the same project and database, start a fresh process. This command only reads.

```sh
node examples/approve-report/trial.mjs check
```

Only on `pending`, let the worker find the request. Then check it again.

```sh
node examples/postgres-worker/demo.mjs work &&
node examples/approve-report/trial.mjs check
```

Expect `succeeded`, five orders checked and two exceptions. If a reply disappears, run only the check. A missing row could mean the write is still in flight. Verify the database, owner and draft, wait, then check again. Stop on `failed` or `conflict` and investigate. Never replay an approval to learn its status.

## Connect your app

- Check the current session and the user's permission on **both** calls. On the server, load the owner, draft ID and month the user reviewed. Make the draft immutable. A change gets a new ID.
- Pass a `pg.Pool` on the primary to `approveReport(pool, owner, id, month)` once on approval. It checks out its own client. An existing job, even a matching pending one, rolls the approval back.
- After `APPROVAL_UNKNOWN` or a lost response, call `confirmReport(pool, owner, id, month)`. A single query checks the approved draft and original job. The result is visible only for the matching approval.
- Reserve the queue for this writer. Disable other submission paths, including the example HTTP submit route and `demo.mjs submit`. Keep both rows and never recycle the ID. Removing approval can hide a receipt but won't cancel work already queued.
- Approval fixes the **month**. The worker reads orders when it runs. It can run again after interruption, so keep the calculation read-only. See [how SQLAdmin saves a snapshot](../../python/sqladmin_reports/) when the exact amounts matter.

## What we checked

On Node 24 and 26 with PostgreSQL 17.12, a lost reply after a real commit was recoverable. Two simultaneous approvals created one job. An older pending job couldn't approve a new draft. The [offline tests](report.test.mjs) cover database errors and connection cleanup with a simulated client.
