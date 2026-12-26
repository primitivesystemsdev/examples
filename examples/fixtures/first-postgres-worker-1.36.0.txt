---
name: first-postgres-worker
description: Add a first long-running report to a Node or Next.js app that already uses PostgreSQL. Recover lost POSTs and read live orders without a shared disk.
---

# Add a first PostgreSQL report worker

## Recover a lost POST first

Before installing or starting anything, identify the original app, account and database. Only read status with permission.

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

Use this when a report outlasts the HTTP request, the app already has a PostgreSQL primary and a separate Node process can reach it. The web app and worker can run on different machines without sharing a disk.

Choose something else in these cases.

- A working queue already handles background jobs. Keep it.
- The job sends email, moves money or changes orders. Retries can overlap.
- One pass cannot finish well within the five-minute lease.
- Nothing can keep a Node process running or call one on a schedule.
- The result exceeds 64 KiB of JSON.
- The report must show orders as they were at request time and the app has no saved version or snapshot to reference.

## Add the files

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. Start in an empty private directory for the trial. To integrate directly, use the app root only if `postgres-worker/` is unused. Get permission before downloading tools or writing files.

Choose one method. With the [GitHub CLI extension v1.10.0][gh] already installed, run `gh first-worker postgres`. Otherwise use npm.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.35.0 --init --postgres
```

Both tools write the [worker][worker] and its support files. Neither installs dependencies or connects to a database. For a manual install, download `postgres-worker.zip` from the [standalone release][release]. Extract it in an empty directory only if its SHA-256 is `c6c87e181f2f09384130897d67c11fe4895f66a8d9468b2564c03db057fae992`.

Review the files. With permission, check the routes offline from the parent of `postgres-worker/`.

```sh
node --test postgres-worker/server/route.test.mjs
```

For a local trial, follow **From the ZIP** in `postgres-worker/server/README.md` starting with driver installation. The app needs `pg` at runtime. The example pins 8.23.1. Use only an approved disposable database. Choose either the CLI exercise in that README or the HTTP trial below. Keep the worker stopped until you've confirmed the first request.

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

## Try it locally only if the user opts in

Run this setup only with approval for the commands and the specific disposable database. If the target is unclear, show the host and database name and ask. Never load sample orders into a real database. Skip setup if the trial database is already prepared.

The [local setup][local] needs PostgreSQL 17 on this machine and a clean shell with no production credentials or inherited `PG*` settings. Adjust `PGHOST` to the local socket directory or `127.0.0.1`. In `postgres-worker/server`, run this once. Stop on any error, including a database that already exists.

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

## Run a dedicated worker

Neither Next.js nor PostgreSQL starts the worker. Follow the [service guide][service]. If `postgres-worker/server/service.mjs` is missing, copy `service.mjs` from that guide. Add `pool.mjs` there with a named `pool` export. Use a `pg.Pool` that only this process uses and can close. Give the user this command for the app root.

```sh
node postgres-worker/server/service.mjs
```

Do not start it against real data yourself. `Report worker polling.` proves only that the modules loaded. Check a saved request to prove pickup.

## Before real orders

- Adapt the report query, calculation, input check and input type together. Filter source rows by the authorized owner and keep the report read-only.
- Send `schema.sql` through the app's reviewed migration process. Never load `demo-orders.sql` into a real database.
- Connect to the primary with autocommit, default type parsers, verified TLS for remote hosts, query timeouts and a restricted role. Keep tables private.
- Orders are read when the worker runs. A retry can see newer rows. Three unsuccessful attempts exhaust a job.
- The published checks used synthetic data and local PostgreSQL 17. They do not cover this app's sign-in, origin, TLS or hosting. Verify those here.

[gh]: https://github.com/primitivesystemsdev/gh-first-worker/tree/0773a17a58d05d7fd4ab1c60bad77b7fb8330b54
[release]: https://github.com/primitivesystemsdev/examples/releases/tag/postgres-worker-df54511d
[worker]: https://github.com/primitivesystemsdev/examples/blob/9a59e37977da94e0a72529ffdf2aaaab86e05a28/examples/postgres-worker/README.md
[handler]: https://github.com/primitivesystemsdev/examples/blob/9a59e37977da94e0a72529ffdf2aaaab86e05a28/examples/postgres-worker/route.mjs
[next]: https://github.com/primitivesystemsdev/examples/blob/9a59e37977da94e0a72529ffdf2aaaab86e05a28/examples/next-postgres/README.md
[local]: https://github.com/primitivesystemsdev/examples/blob/9a59e37977da94e0a72529ffdf2aaaab86e05a28/examples/postgres-worker/README.md#set-up-the-local-database
[service]: https://github.com/primitivesystemsdev/examples/blob/9a59e37977da94e0a72529ffdf2aaaab86e05a28/examples/postgres-service/README.md
