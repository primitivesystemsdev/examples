# Keep a PostgreSQL report worker running

Your Node app saves a month-end report and returns 202. The customer can
close the tab. Run [service.mjs](service.mjs) in a separate Node process to
pick up requests. The two processes can run on different machines with access
to the same PostgreSQL primary.

For your own SQL, [test one pass before adding a Railway service](RAILWAY.md#run-your-own-query-on-railway).

For a 15-minute report, try
[closed-month mode](SERVICE.md#run-a-long-report-on-a-closed-month)
in a fresh checkout. It needs orders that can no longer change.

For occasional reports, [try two runs on a local database](LOCAL.md).
The first finishes the report. The second finds the queue empty.
For one report per scheduled run, see [Railway cron](RAILWAY.md#run-one-report-per-railway-cron-job)
or [Azure Container Apps Jobs](azure/README.md).

When several people ask at once, [time three reports on a local database](LOCAL.md#time-three-reports-in-a-burst).
Check how much time they spent waiting before adding a worker.

For faster pickup, keep a worker running on the host you already use.
Check pricing first. These services stay up even when the queue is empty.

- [Fly.io](fly/README.md) runs the worker and web server from one image in separate process groups.
- [Railway](RAILWAY.md) runs a second service.
- [Render](RENDER.md) needs a PostgreSQL endpoint whose certificate Node can verify. The internal Render Postgres URL won't work with this example.

Already have a Next.js standalone build? [Run the app and worker from one image](SAME-IMAGE.md).

## Check it offline

From this examples checkout, use Node 24.24+ on 24.x or 26.15.1+ on 26.x.
The tests run the queue and report in a temporary directory with a fake pool.
No database or install is needed. Run the signal tests on macOS or Linux.

```sh
node --test examples/postgres-service/service.test.mjs examples/postgres-service/prepare.test.mjs
```

## Connect the worker

1. Start with the [month-end example](../postgres-worker/README.md#run-one-report-locally)
   and its [request routes](../postgres-worker/route.md) on a disposable database.
2. Look in `postgres-worker/server/`. If npm or shadcn supplied `service.mjs`,
   follow the [two-terminal walkthrough](SERVICE.md#check-pickup-with-sample-orders).
   If the file is missing, copy [service.mjs](service.mjs) into that directory
   beside `queue.mjs`, `report.mts` and `input.mjs`.
3. Add `pool.mjs` there. Export a named `pool`, a dedicated `pg.Pool` that
   this worker can close. If your server already supplies one, adjust the
   path and export name in this example.

```js
export { reportWorkerPool as pool } from "../../server/database.mjs";
```

Node must load this module directly. Keep your primary connection settings,
verified TLS for remote connections, default type parsers and a restricted
role. Use autocommit. Bound connection and query times and set a server
statement timeout. Keep credentials, SQL errors and order data out of logs.

## See a request finish

Use the reports path your app already configured. If it is `/api/reports`,
replace the `/reports` prefix when you submit, confirm and read, and expect
it in `Location`. After a lost reply, send the same body to
`POST /api/reports/requests/confirm`, never to the other path.

With the worker stopped, follow [step 1 of the interrupted request](../postgres-worker/route.md#try-an-interrupted-request).
Confirm `check-orders` is pending. For step 2, start the service from your
app root and leave it running.

```sh
node postgres-worker/server/service.mjs
```

`Report worker polling.` means the modules loaded. As the same authorized
test user, read `GET /reports/check-orders`. On 202, wait at least the
`Retry-After` interval. Expect 200, `succeeded` and five orders checked.
Stop the worker with Ctrl+C and read the saved result again.

## What happens on a restart?

- Each pass calls [workOne](../postgres-worker/queue.mjs) by default or
  `workLongReport` with `--closed-month`. Success starts the next pass
  immediately. Idle or unsuccessful passes wait 1, 2, 4, 8, 16
  and then 30 seconds until a success resets the delay. A database error can
  hide a committed write. [Confirm the original request](../postgres-worker/route.md#try-an-interrupted-request)
  after a lost reply.
- SIGTERM or SIGINT wakes a sleeping worker. Allow time for an active pass
  to finish and save before the pool closes. The service leaves running SQL
  alone. Only closed-month mode renews the five-minute lease.
- After a forced stop, a later pass can reclaim an expired job or mark it
  failed after three unsuccessful claims. Keep one [read-only report](../postgres-worker/README.md#before-using-real-orders)
  per queue and finish well within the lease. Retries can overlap. Keep
  payments, refunds and emails out of the calculation.
