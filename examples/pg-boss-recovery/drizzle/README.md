# Did pg-boss accept the report?

Your app uses Drizzle and pg-boss. An account can have one report queued or running. A customer requests another while the first is waiting. Should the second request appear in their history?

If each request needs a new job, check what [`boss.send()`](https://pgboss.io/api/jobs#send) returns. It can resolve to `null` while the transaction is still healthy. [Throw inside the transaction](report.mts) to roll back the second request.

**Already submitted?** [Check the original](#check-the-original) in the same directory and database.

This example uses the node-postgres driver. If you use postgres.js and need your first worker, [try a report with a separate Node worker](../../drizzle-report/README.md).

## Try two requests

Use Node 24.24.0 or 26.15.1, npm 11 and a local PostgreSQL 17 server on macOS or Linux. Start at the examples repository root. Copy the two files into an empty project.

```sh
trial="$(mktemp -d /tmp/pg-boss-report.XXXXXXXX)" &&
cp examples/pg-boss-recovery/drizzle/report.mts examples/pg-boss-recovery/drizzle/trial.mts "$trial/" &&
cd "$trial" &&
printf '%s\n' '{"name":"pg-boss-report","private":true,"type":"module"}' > package.json &&
npm install --ignore-scripts --workspaces=false --save-exact drizzle-orm@0.45.4 pg@8.23.1 pg-boss@12.43.0 &&
pwd -P
```

Keep this terminal open. Use a fresh disposable database. Set `PGHOST` to your local socket directory. Adjust `PGUSER` and `PGPORT` if needed. Stop on any setup error, including an existing database.

```sh
export PGHOST=/tmp PGDATABASE=primitive_worker_demo
createdb --template=template0 --encoding=UTF8 "$PGDATABASE" &&
psql -X -v ON_ERROR_STOP=1 -c 'CREATE SCHEMA pgboss;
  CREATE TABLE report_requests (id uuid PRIMARY KEY, account_id text NOT NULL);'
```

Check the first ID before submitting. Expect `missing`. This read works before pg-boss starts.

```sh
node trial.mts check first
```

On a fresh setup only, submit the first request once. Discard its reply. Leave the worker stopped to keep the account's key occupied.

```sh
node trial.mts submit first >/dev/null
```

## Check the original

A fresh process reads the receipt by account and request ID. The [demo](trial.mts) uses a synthetic account named `green`.

```sh
node trial.mts check first
```

Expect `00000000-0000-4000-8000-000000000001`. That confirms the save. The report is still queued. If you see `missing`, check the original directory, account and database. A commit may still be in flight. Repeat only the read.

## Try a different request

Only after the first ID appears, submit a different ID for the same account.

```sh
node trial.mts submit second &&
node trial.mts check second &&
node trial.mts check first
```

Expect `No new job. The request rolled back.`, then `missing`, then the original ID. The exclusive queue refused the second job. On PostgreSQL 17.12 with both Node versions, this left one application row and one job in the `created` state. This exercise stops before a worker picks up the report.

## Use it in your app

- Point Drizzle and pg-boss at the same database. Reserve `build-report` for these reports with the [exclusive policy](https://pgboss.io/api/queues#job-states-that-hold-a-key). If another worker uses that name, leave its queue alone. Choose a dedicated name for setup, submission and the report worker.
- `createQueue` leaves an existing queue's policy unchanged. Before writing, `submitReport` reads the policy and throws `ReportQueueError` if the queue is missing or incompatible. Check the queue configuration before accepting requests. You can still read existing receipts.
- Authorize both calls. Derive the account from the session. Assign a unique request UUID before submission and retain it across lost replies. Bind any report parameters to that ID.
- Return the ID after `submitReport` commits. Handle `NoNewJob` as a declined request. For an uncertain outcome, call `checkReport` on the primary with the original account and ID. It reads the application's receipt even after the queue removes the job. Track report completion separately.
