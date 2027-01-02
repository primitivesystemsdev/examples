---
name: first-postgres-worker
description: Add a first PostgreSQL worker to Next.js, TanStack Start or Node.js. Run a TypeScript query, recover a lost reply, commit approval with a job in Drizzle, Prisma 8 or pg, or report on a closed month.
---

# Add a first PostgreSQL report worker

## Recover a lost reply first

**Interrupted `--report` or `--bills` deploy?** Pause writes, pickup and restarts. Before running files, [compare with the original](https://github.com/primitivesystemsdev/examples/blob/19976c40ca19ed0f3ee6639505dc94ee412204ae/examples/postgres-report/README.md#check-a-worker-after-an-interrupted-deploy). On mismatch restore the complete approved copy. Check pool and primary separately. Review results even on `succeeded`.

Lost reply? With permission verify access, primary, ID and input. Skip setup, migrations, saves and pickup.

**Query worker (`--report` or `--bills`)** Use the clean original worker and schema. Call `confirm(pool, { owner, id, input })` from `server/queue.mjs` with the signed-in owner, saved ID and JSON. In [Next.js][bills] use **Check overdue bills** (`checkBills(id)`).

[Local bills trial][query] only. Restore connection settings. In the original parent verify `sample.json` contains `{"before":"2026-12-01"}`.

```sh
test "$PGDATABASE" = primitive_worker_demo && test -n "$PGHOST" &&
node postgres-worker/server/demo.mjs confirm due-1 alice < sample.json
```

Read `succeeded` results. For `pending`, check the service and confirm later. Otherwise stop and investigate. Never resubmit or use monthly commands.

For **approval and a report in one transaction**, check the original draft through the same integration. Keep its queue separate from the generic HTTP routes below. Never approve again to check.

- In the [Drizzle and postgres.js trial][drizzle], run `node examples/drizzle-report/trial.mts check` in the original trial directory. In the app, call `confirmReport` on the primary with the original owner, ID and month.
- For [node-postgres][approve], run `node examples/approve-report/trial.mjs check` in that trial. For [Prisma 8][prisma], use the app’s `check` action.
- For [Drizzle and pg-boss][boss], read the app receipt by account and request UUID. The demo uses `node trial.mts check first` for the first request. A receipt confirms acceptance. Track completion separately.

**Monthly CLI demo only.** Run `node demo.mjs confirm` in the original `postgres-worker/server/` with unchanged database settings. It bypasses app auth and checks only `demo-alice`, `november`, `2026-11`.

A lost reply or 503 may hide a save. Append `/requests/confirm` to the original path (`/reports` or `/api/reports`). As the same user, POST the original JSON there with `Content-Type: application/json`. This only reads. Never save or change IDs to check.

For monthly orders call `await orderReport(id, month).confirm()` with the saved values. In November demos leave the box unchecked as the same user. Use **Check report** in [Next.js][next-check] or **Check** in [TanStack Start][tanstack-check]. Never click Start to recover. A GET by ID alone cannot verify the month.

New local trial only. Never replace a saved request.

```json
{"id":"first-report","input":{"month":"2026-11"}}
```

| Confirm reply | What it means | Next step |
| --- | --- | --- |
| 202 `pending` | Saved | Wait at least `Retry-After` seconds, then GET the `Location` path |
| 200 `succeeded` or `failed` | Finished | Stop polling and show that outcome |
| 409 `conflict` | Different input | Stop and find the original body |
| 404 `missing` | No visible match | The write may be in flight, so confirm again |
| 503 `unknown` | Uncertain | Confirm again later with the same body |

Keep the ID and body even on `missing`. Never resubmit to check. A new save needs explicit approval. A 400, 401 or 403 cannot rule out a save.

## Check the fit

Keep short work inline and queues that meet the deadline. On one host with private persistent storage, [consider SQLite][fit].

App and worker need the same primary. Check limits. Pick one path.

- Atomic approval? [Use one transaction](#when-approval-and-the-job-must-commit-together). Skip generic routes.
- TypeScript over live rows? [Use its own queue](#run-your-own-typescript-query).
- Monthly orders? [Generate one worker](#add-the-files-for-a-separate-report-queue) for your app.

**Keep pg-boss** with [Drizzle and `drizzle-orm/node-postgres`][boss]. Choose the exclusive policy. Set `singletonKey` to the account from the session. Keep one request UUID. In one transaction insert the receipt and pass `db: fromDrizzle(tx, sql)` to `boss.send` on the same database. If a new job is required, throw on `null` inside the transaction to roll back. Lost reply? Use `checkReport(pool, accountId, reportId)` on the primary. A missing receipt can mean a commit in flight. Repeat only the read. This separate queue example stops before pickup.

Time monthly jobs through the final save on representative data in an approved test environment.

| Report | Next step |
| --- | --- |
| Finishes well within five minutes | Use the default mode, including for live orders |
| Needs longer, fits well inside 30 minutes and the month is final | Use [closed-month mode](#run-a-closed-month-report) |
| Takes longer and the month can still change | Stop. Shorten it to fit the default mode or wait until the month is final |

Ask the data owner. A month is final only when orders, payments and refunds are frozen for all accounts. November orders can still be refunded in December.

Choose something else in these cases.

- The job sends email, moves money or changes orders. Retries can overlap.
- A closed-month pass cannot finish and save well within 30 minutes.
- Nothing can keep a Node process running or call one on a schedule.
- The result exceeds 64 KiB of JSON.
- Request-time results require a snapshot the app lacks.

## Run your own TypeScript query

For a 90-second [query][query], bind `job.owner` in every parameterized `SELECT`. Read only. Retries may see newer rows. Keep within 120 seconds per statement, 150 per transaction and 64 KiB JSON output.

Ask before downloads, edits or commands. For Docker only, review the [Compose demo][bills-demo]. Verify ZIP SHA-256 `cb228f675068a88697cc7395d32cd8db7f78abfc4dd63db19179aca4e0891125`. Run `sh run.sh` in `overdue-bills/`. Expect `due-1`, Alice 2 and Bob 1. Stop there.

Stop if `postgres-worker/` exists. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. Choose one.

**No query file?** Run once in an empty private folder. Setup needs no database.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.76.0 --init --postgres --bills
```

Stop on error. Review `postgres-worker/server/query.mts`. With approval follow **Prepare a disposable database** in `postgres-worker/README.md`. Confirm `due-1` as Alice. Expect `{"overdue":2}` after pickup. Stop here.

**Own query?** From the app root substitute your trusted self-contained `.mts` file (≤256 KiB) and named export.

```sh
test ! -e postgres-worker && test ! -L postgres-worker &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.57.0 --init --postgres --report './bills.mts#buildReport'
```

Changed bytes or exports select another queue. Review the copy. With permission run `node postgres-worker/server/report.mjs`. It runs top-level code. Expect `loaded` and the schema in `server/job.json`. Stop on mismatch.

Follow `postgres-worker/README.md` for `pg` and the dedicated pool. Run `node postgres-worker/server/service.mjs` separately. Skip monthly routes and closed-month mode.

Use `server/queue.mjs`. Authorize each call. Get `owner` from the session. Save the approved ID and validated input before `submit(pool, { owner, id, input })`. Return 202 only on confirmed `pending`. [Next.js example][bills].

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

Ask before downloads, edits and commands. Trusted app or empty private trial only. Existing `postgres-worker/`? Skip setup. Node 24.24+ on 24.x or, outside TanStack Start, 26.15.1+ on 26.x.

Monthly orders? Plan in the Next.js 16 TypeScript package serving the page (`app/` or `src/app/`, never both). npm 11, names only.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --plan-next-report --json
```

Omit `--json` for text. Agents need one JSON object (`schemaVersion: 1`, `stop: true`, `setupAuthorized: false`). Stop on `REFUSED_*` (exit 2), errors or mismatches. Skip setup on `existing` (text `found`). Keep the worker, path and database.

Even on exit 0, stop after review. Show paths and `review` only for `ok: true`, `workerStatus: "missing"`.

Reserve `/reports` (`PLAN_REPORTS`) or keep the page and use `/api/reports` (`PLAN_API_REPORTS`), including children. Keep `app/(team)/reports/page.tsx` and `app/(team)/feed.xml/route.ts`. Expect `PLAN_API_REPORTS` here or under `src/`.

Check middleware, proxy, redirects, page extensions, rewrites and callers. Stop on conflicts, base paths or trailing slashes.

After approval choose **one** generator. [Manual Next.js 0.70.0][manual].

| Project | npm 11 | [gh first-worker v1.16.0][gh] |
| --- | --- | --- |
| [Next.js](#connect-nextjs-app-router) | `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --init --postgres --nextjs --fit-app` | `gh first-worker postgres --nextjs` only for root `app/` with free `/reports` |
| [TanStack Start](#connect-tanstack-start), React file routes under `src/routes/` | `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.43.0 --init --postgres --tanstack` | `gh first-worker postgres --tanstack` |
| Plain Node.js or a disposable CLI trial | `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.43.0 --init --postgres` | `gh first-worker postgres` |

Only [`postgres-worker/`][worker] is created. No active route, driver or DB access.

Plain Node only. Unzip [postgres-worker.zip][release] in an empty folder after checking SHA-256 `babd5972d7c3e385b8210edd0f8f2abba6ebfbbf1501553351b6b062b27f473c`.

Review and test offline from the parent. Stop on failure.

```sh
node --test postgres-worker/server/route.test.mjs
```

With approval install `pg` 8.23.1 per **From the ZIP** in `postgres-worker/server/README.md`. Use an approved disposable DB. Stop before submitting. Skip generic saves for approval flows. Short trials use CLI or HTTP. [Set up closed months](#run-a-closed-month-report) first. Keep pickup stopped until confirmation.

## Connect private app access

Next.js and TanStack Start use templates with the same rules.

Pass the original unread `Request` to [the handler][handler]. Use trusted server auth and pool.

```js
import { handleReportRequest } from "./postgres-worker/server/route.mjs";

export async function reports(request) {
  const owner = await authorizedReportOwner(request);
  return handleReportRequest(request, owner, pool);
}
```

- Check the session and report permission on every call, including confirm and GET. Return a stable account and user key, or `null` for a 401. Never accept an owner value supplied by the caller.
- The shared handler does not check `Origin`. In plain Node, keep the app's own CSRF checks and rate limits in front of both POSTs.
- In both frameworks keep the original request body unread. Use an autocommit `pg.Pool` on the primary with default parsers. Keep credentials server-side. Set `REPORT_ORIGIN` to the exact trusted public origin before startup, including any port and no trailing slash. Never derive it from `Host`. Both POSTs reject a missing, null or different Origin with 403. Keep CSRF checks and rate limits.

### Connect Next.js App Router

Keep `postgres-worker/` at the package root. Use Node.js, `pg` and dev `@types/pg`. [Connect access][next] first. Import `server-only` and export `authorizedReportOwner()`, `reportOrigin` and `pool` at the printed path (default `lib/report-access.ts`).

**Fitted.** Setup rechecks paths. With approval copy reviewed `postgres-worker/nextjs/` templates unchanged to free printed paths. Keep imports and `reportPath`. Quote paths. For the group under `src/` expect

```text
src/lib/report-access.ts
src/lib/order-report.ts
src/app/api/reports/[[...path]]/route.ts
src/app/NovemberReport.tsx
```

**Manual only.** [Default paths][manual]. For `/api/reports`, follow `server/route.md` first. Stop without `reportPath`. For `src/app/`, put app and lib files under `src/` and add one `../` to the worker import. Never overwrite.

Build and type-check. Route tests cover only the shared handler.

Approved demo only. Complete [setup](#try-the-default-route-on-a-disposable-database) through step 1. Skip CLI submission and `first-report`. In the [panel][next-check], bind `viewKey` to live access, clear on sign-out and limit `demoStartFor` to the test user’s fixed key. Start once on an empty queue. Keep the worker stopped until **Check report** shows **Pending**. Never click Start to check.

### Connect TanStack Start

After the route tests pass, keep `postgres-worker/` at the app root. Skip generation in the [TanStack guide][tanstack]. Use `pg` at runtime and `@types/pg` for development. In `src/lib/`, use `report-access.server.ts` to export `authorizedReportOwner(request)`, `reportOrigin` and `pool` before copying routes.

With permission, copy both inactive templates. Stop if a destination exists. Run the app's build and type checks. The offline route tests cover the shared handler only.

| From `postgres-worker/tanstack/` | Under `src/` |
| --- | --- |
| `route.ts.template` | `routes/reports.$.ts` |
| `client.ts.template` | `lib/order-report.ts` |

#### Try a lost reply with synthetic orders

1. Follow [disposable setup](#try-the-default-route-on-a-disposable-database) through step 1 only. Keep the worker stopped. Skip the CLI submission and `first-report`.
2. Follow [the November demo][tanstack-check] to add `November.tsx` on a signed-in page. Pass a non-secret `ownerKey` from the session. Change it when the user or account changes and pass `null` while unresolved or signed out. The server independently maps the test session to `demo-alice`.
3. **Only for a new, approved trial on an empty queue**, use `demoStartFor="november-demo"` with that test user's matching panel key. Tick the approval box and click **Start** once. The panel ignores a successful reply on purpose.
4. Reload and click **Check** with the box unchecked. Stop on a rejection. On `missing` or `unknown`, check the original account and database, then repeat only the read. Stop on `conflict` or `failed`.
5. Only on **Saved** with this one request pending, run `node demo.mjs work` once from `postgres-worker/server/` in the setup shell. Wait at least two seconds between checks. **Check** again for **5 checked, 2 to review**. If already finished, read the result and skip pickup.

## Try the default route on a disposable database

Get approval for these commands and this disposable database. If unsure, show host and database name and ask. Never load samples into a real database. Skip setup if already prepared.

Use [local PostgreSQL 17][local] in a clean shell without production credentials or inherited `PG*` settings. Set `PGHOST` to the socket directory or `127.0.0.1`. Run once in `postgres-worker/server` for default mode only. [Closed months][closed] need separate setup. Stop on any error, including an existing database.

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

For remote use, connect both processes to the same primary with verified TLS. Use the provider’s certificate hostname, trusted CA and a restricted role. With `pg`, use `ssl: { rejectUnauthorized: true }` and include the trusted `ca` in that object if required. Do not combine the `ssl` object with URL options such as `sslmode`, `sslrootcert`, `sslcert` or `sslkey` that can replace it. Stop if those options are required. Configure postgres.js separately if used. Stop on verification failure. Keep connection strings and raw driver errors out of logs.

For the disposable HTTP trial, after confirming `pending`, run this from the app root **in place of** the one-pass worker. Give the operator the command for real deployments. Never start it against real data yourself.

```sh
node postgres-worker/server/service.mjs
```

`Report worker polling.` means the modules loaded. Confirm pickup with a fresh authorized GET of the saved `Location` or the original approval check. Respect `Retry-After`. Idle polls can be 30 seconds apart. Stop the trial with Ctrl+C and let the active pass finish.

### Prepare a worker for an existing Fly.io or Render app

Check costs and obtain permission before preparing a separate worker. For an unchanged starter, use [the helper][prepare] instead of copying `service.mjs` manually. Set `EXAMPLES` to the absolute path of a reviewed examples checkout at `87ce10ce4675ed6839a35be0d950fa152965374a`. From the app root, run this before adapting the report query.

```sh
node "${EXAMPLES:?}/examples/postgres-service/prepare.mjs" --stage &&
node --test postgres-worker/server/route.test.mjs
```

Stop on a mismatch. For [Fly.io][fly], preserve every existing process group and keep the worker out of HTTP services. For [Render][render], stop unless the approved database endpoint supports hostname and certificate verification without URL query options. Never weaken TLS or expand network access.

Use the host guide's dedicated `pool.mjs`. Run `node "${EXAMPLES:?}/examples/postgres-service/prepare.mjs" --check` from the app root. This checks the worker files and the presence of the pool without loading it. It cannot verify connectivity. Leave deployment to the operator.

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

- Adapt the report query, calculation, input check and input type together. Filter source rows by the authorized owner and keep the report read-only. Check actual driver values before summing charges. The sample expects safe integers. PostgreSQL `bigint[]` can arrive as strings.
- Send `schema.sql` through the app's reviewed migration process. Never load `demo-orders.sql` into a real database.
- Connect to the primary with autocommit, default type parsers, verified TLS for remote hosts, query timeouts and a restricted role. Keep tables private.
- Orders are read when the worker runs. A retry can see newer rows. Three unsuccessful attempts exhaust a job.
- The published checks used synthetic data and local PostgreSQL 17. They do not cover this app's sign-in, origin, TLS or hosting. Verify those here.

[query]: https://github.com/primitivesystemsdev/examples/blob/19976c40ca19ed0f3ee6639505dc94ee412204ae/examples/postgres-report/README.md
[bills]: https://github.com/primitivesystemsdev/examples/blob/2e5bc1ac6f277d4f7b2f4aa63c8741778927cd04/examples/next-postgres/bills/README.md#check-from-another-tab-or-device
[bills-demo]: https://github.com/primitivesystemsdev/examples/releases/tag/overdue-bills-c057225c
[fit]: https://github.com/primitivesystemsdev/examples/blob/e99e579b31a8bcc7beb64af2033e3482ff24c919/docs/first-worker.md#where-will-the-worker-run
[gh]: https://github.com/primitivesystemsdev/gh-first-worker/tree/5701a76f890b3eee8258caf7f1d187d234d20de0
[tanstack]: https://github.com/primitivesystemsdev/examples/blob/e99e579b31a8bcc7beb64af2033e3482ff24c919/examples/tanstack-postgres/README.md#add-one-server-route
[tanstack-check]: https://github.com/primitivesystemsdev/examples/blob/e99e579b31a8bcc7beb64af2033e3482ff24c919/examples/tanstack-postgres/README.md#lose-the-reply-on-purpose
[prepare]: https://github.com/primitivesystemsdev/examples/blob/87ce10ce4675ed6839a35be0d950fa152965374a/examples/postgres-service/prepare.mjs
[fly]: https://github.com/primitivesystemsdev/examples/blob/87ce10ce4675ed6839a35be0d950fa152965374a/examples/postgres-service/fly/README.md
[render]: https://github.com/primitivesystemsdev/examples/blob/87ce10ce4675ed6839a35be0d950fa152965374a/examples/postgres-service/RENDER.md
[release]: https://github.com/primitivesystemsdev/examples/releases/tag/postgres-worker-5127c4ed
[worker]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/postgres-worker/README.md
[handler]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/postgres-worker/route.mjs
[manual]: https://github.com/primitivesystemsdev/examples/blob/622cf6ce66734eadaa80f57eabc036e1dc14bde5/examples/first-worker-package/README.md#manual-nextjs-templates
[next]: https://github.com/primitivesystemsdev/examples/blob/622cf6ce66734eadaa80f57eabc036e1dc14bde5/examples/next-postgres/README.md#connect-report-access
[next-check]: https://github.com/primitivesystemsdev/examples/blob/622cf6ce66734eadaa80f57eabc036e1dc14bde5/examples/next-postgres/README.md#lose-the-reply-on-purpose
[local]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/postgres-worker/README.md#set-up-the-local-database
[service]: https://github.com/primitivesystemsdev/examples/blob/87ce10ce4675ed6839a35be0d950fa152965374a/examples/postgres-service/README.md
[service-file]: https://github.com/primitivesystemsdev/examples/blob/87ce10ce4675ed6839a35be0d950fa152965374a/examples/postgres-service/service.mjs
[drizzle]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/drizzle-report/README.md
[drizzle-check]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/drizzle-report/README.md#check-the-original
[drizzle-file]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/drizzle-report/report.mts
[drizzle-test]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/drizzle-report/report.test.mjs
[boss]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/pg-boss-recovery/drizzle/README.md
[approve]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/approve-report/README.md
[prisma]: https://github.com/primitivesystemsdev/examples/blob/db6034089b4ed56a5ddadde7350c144012befc1c/examples/prisma-report/README.md
[railway]: https://github.com/primitivesystemsdev/examples/blob/87ce10ce4675ed6839a35be0d950fa152965374a/examples/postgres-service/RAILWAY.md#run-a-longer-report-on-a-closed-month
[closed]: https://github.com/primitivesystemsdev/examples/blob/e99e579b31a8bcc7beb64af2033e3482ff24c919/examples/next-postgres/README.md#run-a-15-minute-report-from-nextjs
