# Queue an order export in a Drizzle transaction

A customer approves November’s export. A payment arrives before the worker starts. Should the export include it?

If yes and the report runs well under five minutes, [save the approval and job together](report.mts). Only the month goes in the job input. A separate Node process reads the owner’s orders from PostgreSQL and saves a small JSON result. You run both processes. For a forecast from three numbers, use the [SaaS Starter example](../../saas-starter/README.md).

**Lost the approval response?** [Check the original](#check-the-original) in the same project and database.

**Need a fixed snapshot?** [Index an approved book catalog in Typesense](../drizzle-catalog/README.md). The worker can resume after a lost reply without rereading live rows.

**Already using pg-boss?** Keep that queue. [Save the request and send the job in the same transaction](../pg-boss-recovery/drizzle/README.md) with Drizzle and node-postgres.

## Try it locally

Start at the examples repository root on macOS or Linux with Node 24.24.0 or 26.15.1, npm 11 and a local PostgreSQL 17 server. The unit tests simulate database responses. The steps that follow use a real database.

```sh
trial="$(mktemp -d /tmp/drizzle-report.XXXXXXXX)" &&
mkdir -p "$trial/examples/postgres-worker" "$trial/examples/approve-report" &&
cp -R examples/drizzle-report "$trial/examples/" &&
cp examples/approve-report/draft.sql "$trial/examples/approve-report/" &&
(cd examples/postgres-worker && cp input.mjs input.d.mts queue.mjs queue.d.mts demo.mjs report.mts schema.sql demo-orders.sql "$trial/examples/postgres-worker/") &&
cd "$trial" &&
printf '%s\n' '{"name":"drizzle-report","private":true,"type":"module"}' > package.json &&
npm install --workspaces=false --ignore-scripts --save-exact drizzle-orm@0.45.4 postgres@3.4.11 pg@8.23.1 &&
node --test examples/drizzle-report/report.test.mjs &&
pwd -P
```

Use a **fresh disposable database**. Set `PGHOST` to your local socket directory. Adjust `PGPORT` and `PGUSER` if needed. Stay in this terminal. Stop on any setup error, including an existing database.

```sh
export PGHOST=/tmp PGDATABASE=primitive_worker_demo
createdb --encoding=UTF8 --template=template0 "$PGDATABASE" &&
psql -X -v ON_ERROR_STOP=1 -f examples/postgres-worker/schema.sql &&
psql -X -v ON_ERROR_STOP=1 -f examples/postgres-worker/demo-orders.sql &&
psql -X -v ON_ERROR_STOP=1 -f examples/approve-report/draft.sql
```

Approve Alice’s [draft](../approve-report/draft.sql) once. Discard the reply on purpose.

```sh
node examples/drizzle-report/trial.mts approve >/dev/null
```

## Check the original

This starts a fresh process and only reads.

```sh
node examples/drizzle-report/trial.mts check
```

On `missing`, verify the database, owner and original draft. The commit might still be in flight. Wait and check again. Stop on `conflict` or `failed`. Never repeat an approval to find out what happened.

Only after the first `pending`, correct one [sample payment](../postgres-worker/demo-orders.sql). Expect `UPDATE 1`.

```sh
psql -X -v ON_ERROR_STOP=1 -c "UPDATE primitive_reports.demo_orders
  SET charge_cents = ARRAY[7500] WHERE owner = 'demo-alice' AND order_id = 'order-1005'"
```

Run the [worker](../postgres-worker/demo.mjs) once. It takes the oldest available job in this queue.

```sh
node examples/postgres-worker/demo.mjs work
```

**Check the original draft even if the worker exits with an error.** A lost reply can hide a saved result. When the worker suggests `confirm`, use the Drizzle check below. It also verifies that the draft is still approved.

```sh
node examples/drizzle-report/trial.mts check
```

If two workers start together, one can say `idle` while the other holds the job. On `pending`, wait and check again. If the worker stopped, another pass can reclaim the job after the five-minute lease expires. The queue allows three attempts.

Expect `succeeded`, five orders checked and zero underpaid cents. Only `order-1002` remains, a possible duplicate charge of 2,599 cents.

On PostgreSQL 17.12, we tried simultaneous approvals with both Node versions. One approval committed and one job appeared. Rolling back the outer transaction left the draft unapproved and removed the job.

## Connect your app

- Use your server’s `drizzle-orm/postgres-js` database on the primary. Map the draft to your own table. Keep the [queue schema](../postgres-worker/schema.sql) private. Leave the sample orders and draft in the trial.
- On **both** calls, recheck permission and derive `owner` from the authenticated account. Load the immutable draft the customer reviewed. Never take ownership from the request body.
- Call `await approveReport(db, owner, { id, month })` once on approval. An existing job, even one with identical input, rolls back the approval. Keep both records and never reuse the ID.
- Already inside `db.transaction`? Call `await approveReport(tx, owner, { id, month })` there instead. Drizzle uses a savepoint. Even after `pending`, an outer rollback undoes both writes. Let errors propagate and return 202 only after the outer commit.
- On refresh or an uncertain save, start a fresh read on the primary with `const reply = await confirmReport(db, owner, { id, month })`. The read bypasses Drizzle’s cache because the worker writes through `pg`. Only serve `reply.result` on `succeeded`, with `Cache-Control: private, no-store`.
- Reserve this queue for the approval writer. Disable other submit paths, including `demo.mjs submit`.

### Run the worker separately

Point the [report query](../postgres-worker/report.mts) at your orders and keep its owner filter. Work can repeat after interruption. Keep it read-only.

Check the column types with the worker’s `pg` driver. The sample uses `integer` cents and `integer[]` charges. If your app uses `bigint[]`, the default parser returns strings. Convert each amount to a safe integer before adding. Test that two payments of 3,000 cents cover a 6,000-cent order.

For automatic pickup, put [service.mjs](../postgres-service/service.mjs) beside `queue.mjs`, `report.mts` and `input.mjs`. Give it a [dedicated pool](../postgres-service/SERVICE.md#add-your-pool) on the same primary. Run `node service.mjs` there in a separate process. Keep the Drizzle approval and check calls in your app.
