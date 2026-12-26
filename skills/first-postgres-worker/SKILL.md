---
name: first-postgres-worker
description: Add a first PostgreSQL background worker to Node.js or Next.js. Save an approval and a report together using Drizzle, Prisma 8 or pg, recover a lost reply, or run a long report on a closed month.
---

# Add a first PostgreSQL report worker

## Recover a lost reply first

Before installing or starting anything, identify the original app, account and database. Only read status with permission.

For **approval and a report in one transaction**, check the original draft through the same integration. Keep its queue separate from the generic HTTP routes below. Never approve again to check.

- In the [Drizzle and postgres.js trial][drizzle], run `node examples/drizzle-report/trial.mts check` in the original trial directory. In the app, call `confirmReport` on the primary with the original owner, ID and month.
- For [node-postgres][approve], run `node examples/approve-report/trial.mjs check` in that trial. For [Prisma 8][prisma], use the app’s `check` action.
- For [Drizzle and pg-boss][boss], read the app receipt by account and request UUID. The demo uses `node trial.mts check first` for the first request. A receipt confirms acceptance. Track completion separately.

For the local CLI sample, run `node demo.mjs confirm` in the original `postgres-worker/server/` with the same database settings. That checks only `november` for `demo-alice`. For a web request, keep the original ID and input.

If the reply to `POST /reports` never arrived or was 503, the save may still have committed. Do not post to `/reports` again and do not invent a new ID. As the same signed-in user, send the original body as `application/json` to `POST /reports/requests/confirm`. Confirmation only reads.

For the local trial below, use this synthetic body. Never substitute it for a saved request.

```json
{"id":"first-report","input":{"month":"2026-11"}}
```

| Confirm reply | What it means | Next step |
| --- | --- | --- |
| 202 `pending` | The original request is saved | Wait at least `Retry-After` seconds, then GET the `Location` path |
| 200 `succeeded` or `failed` | The job has finished | Stop polling and show that outcome |
| 409 `conflict` | This ID holds different input | Stop and find the original body |
| 404 `missing` | No match is visible to this owner | The write may be in flight, so confirm again |
| 503 `unknown` | The outcome is still unknown | Confirm again later with the same body |

If the request stays missing, keep the ID and body. Never resubmit to check. A new save attempt needs explicit approval. A 400, 401 or 403 says nothing about whether the first save worked.

## Check the fit

Use this guide when a report outlasts the HTTP request, the app has a PostgreSQL primary and a separate Node process can reach it. Different machines can share the database.

**Already using pg-boss?** Keep it. For Drizzle with `drizzle-orm/node-postgres`, see [the exclusive queue example][boss]. Configure the exclusive policy and set `singletonKey` to the authorized account. In one transaction insert the app receipt and pass `db: fromDrizzle(tx, sql)` to `boss.send` on the same database. If a new job is required, throw inside the transaction on `null` so the receipt rolls back. Derive the account from the session and keep one UUID for the request. On a lost reply use `checkReport(pool, accountId, reportId)` on the primary. If the receipt is missing, the commit may still be in flight. Repeat only the read. This path uses its own queue and stops before pickup.

Estimate the duration with representative data in an approved test environment. Include the time to save.

| Report | Next step |
| --- | --- |
| Finishes well within five minutes | Use the default mode, including for live orders |
| Needs longer, fits well inside 30 minutes and the month is final | Use [closed-month mode](#run-a-closed-month-report) |
| Takes longer and the month can still change | Stop. Shorten it to fit the default mode or wait until the month is final |

A month is final here only when orders, payments and refunds are frozen for all accounts. The calendar alone doesn't prove that, since a November order can be refunded in December. Ask the data owner.

Choose something else in these cases.

- A working queue already handles background jobs. Keep it.
- The job sends email, moves money or changes orders. Retries can overlap.
- A closed-month pass cannot finish and save well within 30 minutes.
- Nothing can keep a Node process running or call one on a schedule.
- The result exceeds 64 KiB of JSON.
- The report must show orders as they were at request time and the app has no saved version or snapshot to reference.

## When approval and the job must commit together

Choose [Drizzle with postgres.js][drizzle], [node-postgres][approve] or [Prisma 8 and Next.js][prisma]. Reserve this queue for the approval action. Keep the generic HTTP routes and `demo.mjs submit` off this queue.

- Check access at approval and at lookup. Load the reviewed draft on the server. Keep its owner, ID and month fixed. A correction gets a fresh ID.
- Save the decision and a **new** job in one transaction. An earlier pending job with the same input cannot stand in for this insert. In an existing Prisma transaction pass its `tx` and wait for the outer commit.
- Test a lost reply before enabling the worker. Use only the read action to find the original request. With only the confirmed pending job waiting, run one pass. The unchanged November sample has five orders and two exceptions.

Approval fixes the month. If the calculation needs the exact amounts someone saw, save a snapshot of those amounts. A worker reading live orders can see changes after approval.

### Try Drizzle with a first worker

The npm, GitHub CLI and ZIP starters omit the Drizzle approval files. Use a reviewed [examples checkout][drizzle], Node 24.24.0 or 26.15.1 and npm 11. Get approval before installing packages or creating a disposable local PostgreSQL 17 database.

From the checkout root in a clean shell, follow **Try it locally** through loading `draft.sql`. Set `PGHOST` to the local socket directory. Stop before approval, or on any setup error including an existing database. Keep the worker stopped.

From that trial directory, `node --test examples/drizzle-report/report.test.mjs` checks the transaction with simulated replies. To simulate a lost reply, approve the synthetic draft once and discard the output.

```sh
node examples/drizzle-report/trial.mts approve >/dev/null
```

Even if the command fails, read first with `node examples/drizzle-report/trial.mts check`. On `missing`, verify the database and draft, wait and check again. Stop on `conflict` or `failed`. On `succeeded`, read the result.

Only on the first `pending`, follow [Check the original][drizzle-check] to correct the sample payment for `order-1005`. Expect `UPDATE 1`. With only this job waiting, run one worker pass and check again.

```sh
node examples/postgres-worker/demo.mjs work &&
node examples/drizzle-report/trial.mts check
```

Expect five orders, zero underpaid cents and only `order-1002` flagged. The worker saw the correction after approval. If the worker’s reply is lost, repeat only the check.

### Connect an existing Drizzle app

Use the app’s `drizzle-orm/postgres-js` client on the primary. Review the queue migration. Leave the sample orders and draft in the trial. Start from [report.mts][drizzle-file] and map the draft to your immutable records after checking the imports.

- In the examples layout, keep `examples/drizzle-report/` beside `examples/postgres-worker/`.
- Using the [generated starter](#add-the-files-for-a-separate-report-queue)? Put the helper at `drizzle-report/report.mts` beside the `postgres-worker/` folder. In both imports change `../postgres-worker/` to `../postgres-worker/server/`. Copy [report.test.mjs][drizzle-test] next to the helper. With Drizzle and postgres.js installed, run `node --test drizzle-report/report.test.mjs` from the app root before adapting the tables.

1. Recheck access on every action. Take `owner` from the session and `{ id, month }` from the reviewed draft. On approval call `await approveReport(db, owner, { id, month })` once.
2. Already inside `db.transaction`? Pass `tx` in place of `db`. The nested call uses a savepoint. Let errors propagate and wait for the outer commit before returning 202. An outer rollback undoes both writes.
3. On refresh or a lost reply, start a fresh read with `await confirmReport(db, owner, { id, month })`. The helper bypasses Drizzle’s cache because the separate worker uses `pg`. Return the result only on `succeeded` with `Cache-Control: private, no-store`.

Use a [dedicated worker](#run-a-dedicated-default-worker) with its own `pg` pool. In the examples layout, use `examples/postgres-worker/` wherever the service instructions use `postgres-worker/server/`. Adapt the query to your orders and preserve the owner filter. Keep each attempt including the save well within five minutes.

## Add the files for a separate report queue

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. Start in an empty private directory for the trial. To integrate directly, use the app root only if `postgres-worker/` is unused. Get permission before downloading tools or writing files.

With [GitHub CLI extension v1.12.2][gh] already installed, run `gh first-worker postgres`. Otherwise use the npm command below. Pick one method.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.38.0 --init --postgres
```

If the app already has `postgres-worker/`, run setup in an empty directory and review the differences before copying anything. If the exact pin is unavailable, use the verified ZIP below or stop.

Both commands write the [worker][worker] and its support files. Neither installs app dependencies or connects to a database. For a manual install, download `postgres-worker.zip` from the [standalone release][release]. Extract it in an empty directory only if its SHA-256 is `babd5972d7c3e385b8210edd0f8f2abba6ebfbbf1501553351b6b062b27f473c`.

Review the files. With permission, check the routes offline from the parent of `postgres-worker/`.

```sh
node --test postgres-worker/server/route.test.mjs
```

For a local trial, follow **From the ZIP** in `postgres-worker/server/README.md` starting with driver installation. Use `pg` at runtime in the worker. The example pins 8.23.1. For approval flows, skip the generic submit commands. Use only an approved disposable database. For a short report, choose the CLI exercise or the HTTP trial below. For a longer report, [set up the closed month](#run-a-closed-month-report) before sending any request. Keep the worker stopped until you've confirmed the first request.

## Connect private app access

Pass the original unread Fetch `Request` to [the handler][handler]. Supply `authorizedReportOwner` and `pool` from trusted server code.

```js
import { handleReportRequest } from "./postgres-worker/server/route.mjs";

export async function reports(request) {
  const owner = await authorizedReportOwner(request);
  return handleReportRequest(request, owner, pool);
}
```

- Check the session and report permission on every call, including confirm and GET. Return a stable account and user key, or `null` for a 401. Never accept an owner value supplied by the caller.
- The shared handler does not check `Origin`. In plain Node, keep the app's own CSRF checks and rate limits in front of both POSTs.
- For Next.js 16 App Router, follow the [Next.js guide][next] and its route adapter. Set `REPORT_ORIGIN` in server configuration to the exact public scheme, host and any port, with no trailing slash. Never derive it from `Host`. A missing, `null` or different `Origin` gets 403 on both POSTs, so test from a signed-in page on the same origin.

## Try the default route on a disposable database

Run this setup only with approval for the commands and the specific disposable database. If the target is unclear, show the host and database name and ask. Never load sample orders into a real database. Skip setup if the trial database is already prepared.

The [local setup][local] needs PostgreSQL 17 on this machine and a clean shell with no production credentials or inherited `PG*` settings. Adjust `PGHOST` to the local socket directory or `127.0.0.1`. In `postgres-worker/server`, run this once for the default worker. For closed-month mode, follow [the separate setup][closed] instead. Stop on any error, including a database that already exists.

```sh
export PGHOST=/tmp PGDATABASE=primitive_worker_demo
createdb --encoding=UTF8 --template=template0 "$PGDATABASE" &&
psql -X -v ON_ERROR_STOP=1 -f schema.sql &&
psql -X -v ON_ERROR_STOP=1 -f demo-orders.sql
```

1. Point a test app at that database. Use a test account whose owner key is `demo-alice`. Keep every worker stopped.
2. Send the JSON above to `POST /reports` once and discard the reply.
3. Send it to the confirm route. Expect 202 and `Location` set to `/reports/first-report`. Do not save again.
4. With no other job pending, run `node demo.mjs work` once in the same shell.
5. GET `/reports/first-report` as the same user. Expect 200, `succeeded`, five orders checked and two exceptions. Another owner without that ID gets 404.

## Run a dedicated default worker

The npm, GitHub CLI and ZIP starters omit `service.mjs` and `pool.mjs`. For an ongoing [worker process][service], put both beside `queue.mjs`, `input.mjs` and `report.mts` in `postgres-worker/server/`. If your app already supplies them, review those files first. Use the same directory layout on the worker machine and install `pg` there.

1. Copy the reviewed [service.mjs][service-file] unchanged. It accepts a named `pool` export and closes that pool on shutdown.
2. For a **local Unix socket trial only**, use this `pool.mjs`. Keep the trial’s `PGHOST`, `PGDATABASE` and other local settings. For an existing app, export its own dedicated worker pool instead.

```js
import { Pool } from "pg";

const { PGHOST: host, PGDATABASE: database } = process.env;
if (!host?.startsWith("/") || /[,:]/.test(host) || database !== "primitive_worker_demo") {
  throw new Error("Use the disposable demo database on a local socket.");
}
export const pool = new Pool({
  host, database, max: 2,
  connectionTimeoutMillis: 5000,
  statement_timeout: 50000,
  query_timeout: 55000,
});
```

For remote use, connect both processes to the same primary with verified TLS. Use the provider’s certificate hostname, trusted CA and a restricted role. With `pg`, use `ssl: { rejectUnauthorized: true }` and include the trusted `ca` in that object if required. When supplying an `ssl` object, remove `sslmode`, `sslrootcert`, `sslcert` and `sslkey` from the connection string because they can replace it. Configure postgres.js separately if used. Stop on verification failure. Keep connection strings and raw driver errors out of logs.

For the disposable HTTP trial, after confirming `pending`, run this from the app root **in place of** the one-pass worker. Give the operator the command for real deployments. Never start it against real data yourself.

```sh
node postgres-worker/server/service.mjs
```

`Report worker polling.` means the modules loaded. Confirm pickup with a fresh authorized GET of the saved `Location` or the original approval check. Respect `Retry-After`. Idle polls can be 30 seconds apart. Stop the trial with Ctrl+C and let the active pass finish.

### If the report stays pending

Never submit again to check. `Report worker pass failed.` calls for checking database access, role grants and schema. `Report did not finish.` can refer to any job. Check its saved state. With permission, compare the original row on the app and worker connections to the primary. This read is for the disposable HTTP example only.

```sql
SELECT status, attempts, lease_until, clock_timestamp() AS now
FROM primitive_reports.jobs
WHERE owner = 'demo-alice' AND id = 'first-report';
```

- Zero attempts means no claim. Check the worker process, database and older pending jobs.
- A future lease can mean an active worker or one that stopped. Check again after expiry. Closed-month renewals can extend it.
- An expired lease can be reclaimed. A pending row with attempts but no lease means a pass failed. Review the report and source access. A third failed or expired claim ends retries once processed.

Never edit a row to force a retry.

## Run a closed-month report

The calculation reads up to 1,000 orders at a time. Each page gets a new database snapshot. A late charge, order or refund can therefore mix old and new data in one report.

1. Use a fresh queue reserved for closed months. Freeze the source rows before adding the [November constraint and validator][closed]. Finish the setup through step 2 before submitting anything. The app and all workers need the same allowed months. Keep old months enabled for confirmation. Rebuild Next.js after each change. Never run a default worker here. Any worker can claim the oldest available job.
2. Set the pool's `max` to at least 2 so renewal has a connection while the report reads. Keep finite `connectionTimeoutMillis`, `query_timeout` and `statement_timeout` values well below five minutes.
3. For the CLI sample, run `node demo.mjs submit` once in `postgres-worker/server`, then `node demo.mjs confirm`. For Next.js, save once with the button and use **Check report**. Only if the one request is `pending`, run this command in `postgres-worker/server`. Check the original request again afterward. The sample should report five orders with two exceptions.

   ```sh
   node demo.mjs work-closed-month
   ```

4. For ongoing pickup, use `service.mjs` from the [service guide][service] in the same directory as the updated validator. Add the worker's own `pool.mjs` as above. Use [the separate Railway service][railway] or start from the app root.

   ```sh
   node postgres-worker/server/service.mjs --closed-month
   ```

- The worker asks to renew the five-minute lease after two minutes, then two minutes after each renewal reply. Each claim has a 30-minute limit that includes the save.
- In a custom `workLongReport` callback, check the second argument’s `signal` between reads and stop when it aborts. A query already sent may keep running until it finishes or times out.
- Keep synchronous work between pages short. It can delay renewal.
- Retries can overlap and there is no exactly-once guarantee. The limits of three claims and 64 KiB of JSON still apply.
- The sample finishes too quickly to test renewal. Before real use, run a synthetic report for longer than five minutes and check its saved result.

If the worker's reply is lost, confirm the original ID and body before running anything again. `succeeded` means the report was saved. `pending` may mean a claim is still active, so keep the closed-month service polling and check again. It can retry after the lease expires while claims remain. On `failed`, stop and investigate.

## Before real orders

- Adapt the report query, calculation, input check and input type together. Filter source rows by the authorized owner and keep the report read-only.
- Send `schema.sql` through the app's reviewed migration process. Never load `demo-orders.sql` into a real database.
- Connect to the primary with autocommit, default type parsers, verified TLS for remote hosts, query timeouts and a restricted role. Keep tables private.
- Orders are read when the worker runs. A retry can see newer rows. Three unsuccessful attempts exhaust a job.
- The published checks used synthetic data and local PostgreSQL 17. They do not cover this app's sign-in, origin, TLS or hosting. Verify those here.

[gh]: https://github.com/primitivesystemsdev/gh-first-worker/tree/b5b98da405d1f803f28e2ec41d76a1dad092b2e8
[release]: https://github.com/primitivesystemsdev/examples/releases/tag/postgres-worker-5127c4ed
[worker]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/postgres-worker/README.md
[handler]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/postgres-worker/route.mjs
[next]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/next-postgres/README.md
[local]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/postgres-worker/README.md#set-up-the-local-database
[service]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/postgres-service/README.md
[service-file]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/postgres-service/service.mjs
[drizzle]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/drizzle-report/README.md
[drizzle-check]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/drizzle-report/README.md#check-the-original
[drizzle-file]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/drizzle-report/report.mts
[drizzle-test]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/drizzle-report/report.test.mjs
[boss]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/pg-boss-recovery/drizzle/README.md
[approve]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/approve-report/README.md
[prisma]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/prisma-report/README.md
[railway]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/postgres-service/RAILWAY.md#run-a-longer-report-on-a-closed-month
[closed]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/next-postgres/README.md#run-a-15-minute-report-from-nextjs
