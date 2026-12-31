# Run a Farm.js job after the app exits

A customer requests a statement. Your app saves three payments, then
loses the reply. A new process can find that request, finish the work
and read the saved result.

This example uses a [Farm.js jobs runtime](runtime.mjs) with
[First Worker's PostgreSQL queue](../postgres-worker/queue.mjs).
[PGlite](https://pglite.dev/) runs PostgreSQL locally. There’s no web server,
account, database password or paid run.

**Already tried to save?** From the same directory, with the original code,
dependencies and `.report-db`, run only `node report.mjs check`.
Keep the database together. Stop on an error or an unexpected key.
If the original process is still running, wait for it to exit first.

## Try it with one statement

Use a private checkout and one process at a time. From the repository root
with npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x, run

```sh
cd examples/farm-jobs
npm ci --ignore-scripts
npm test
```

Only installation needs the network. The [checks](check.mjs) run the
Farm.js runtime conformance suite in memory, including the cases that
require a worker. They also check a changed payment, a second report
and a worker trying to pick up a finished task.

In that directory, save once. The [example app](report.mjs) discards
the returned handle. A second save stops.

```sh
node report.mjs save
```

Close the terminal. From `examples/farm-jobs` in the same checkout, run

```sh
node report.mjs check
```

Expect `march-v1` and `queued`. The reader compares the task, key and
payment values with the saved request. It never submits or starts a job.
A queued job can also have a live claim. If a worker stopped unexpectedly,
let its claim expire before trying to finish that same job again.

Only for that matching queued statement, run

```sh
node report.mjs work
node report.mjs check
```

Expect `completed` with `rows: 3` and `totalCents: 325`. The payments
are 125 and 250 cents, with a 50 cent refund. Repeat the check to read
the saved answer. A second worker call on a finished statement stops.

## Use it in a Farm.js project

Keep the task registration and `postgresReports(db)` together.
`jobs({ runtime: reports.runtime, tasks })` gives the runtime a Farm.js
execution context. The worker hands the saved input to `context.execute`.
For this exercise the command line calls the runtime directly, so it
doesn’t mount routes or start the app. The queue stores JSON and scopes
each key to the task. Reusing a key with a different input is a conflict.

This demo assumes one operator and exclusive access. `workSaved` checks
for one matching queued statement before calling `workOne`, which takes
the next available job. A second process could invalidate that check.
Keep the code and dependencies fixed for the life of the job.
The receipt checks inputs and cannot detect a change to the calculation.
Use repeatable calculations since a crash can cause another attempt.

For a shared service, start with the [PostgreSQL worker](../postgres-worker/README.md).
Derive the owner from each authenticated request, isolate accounts, and
run a separate worker against the same database. The local demo has
no authentication, schedule, cancellation or automatic worker startup.
