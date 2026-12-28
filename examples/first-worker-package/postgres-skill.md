---
name: primitive-tanstack-postgres
description: Use when a TanStack Start React app needs the monthly sample orders report on a PostgreSQL background worker, or to check an original First Worker report after a lost reply. For a new query on your own tables, use primitive-postgres-report. The app and a separate Node process share the database.
license: MIT
metadata:
  purpose: Generate and test First Worker's PostgreSQL queue and connect one authenticated TanStack Start server route.
  type: framework
  framework: react
  library: '@primitivesystemsdev/first-worker'
  library_version: '0.59.0'
requires: []
sources:
  - primitivesystemsdev/examples:examples/first-worker.mjs
  - primitivesystemsdev/examples:examples/postgres-worker/route.mjs
  - primitivesystemsdev/examples:examples/postgres-service/SERVICE.md
  - primitivesystemsdev/examples:examples/tanstack-postgres/reports.$.ts
---

# Run a report after the tab closes

Use the installed First Worker 0.59.0 CLI. Use `--tanstack` only for the monthly sample orders. For a new query on your own tables, use the `primitive-postgres-report` skill. Keep a queue that already works.

## Recover before starting

**Used `--report` with your own tables?** You have `postgres-worker/server/queue.mjs` without `server/route.mjs`. Skip the commands and `/reports` routes in this guide. Keep the original database, module, schema, owner, ID and exact input. In the same account, use the app's existing check. For the overdue bills example, [**Check overdue bills**](https://github.com/primitivesystemsdev/examples/blob/b5364b2daad5a0721d0d6f1fe2cf16e862be82da/examples/tanstack-postgres/README.md#start-once-and-check-from-a-fresh-tab) sends only GET. If the app has no check, ask before [connecting one to the original queue](https://github.com/primitivesystemsdev/examples/blob/b5364b2daad5a0721d0d6f1fe2cf16e862be82da/examples/tanstack-postgres/README.md#check-overdue-bills-in-tanstack-start). Skip its worker generation step and adapt the copied code to your module's input and result. Never repeat POST to check.

**Lost the monthly report's reply?** Skip setup and submission. Keep the original route. With the default path, as the same authorized user, send the original JSON with ID and month to `POST /reports/requests/confirm`. It only reads. After a match, `GET /reports/:id` checks status by ID alone.

For the fixed demo only, from the original app root with the same disposable database, run

```sh
(cd postgres-worker/server && node demo.mjs confirm)
```

Return a saved result. On pending, check the same request after the retry delay. On missing, conflict, failure or uncertainty, preserve the original and stop. Never resubmit to check acceptance.

## Verify a new worker offline

For the monthly sample orders only, use Bash or Zsh and Node 24.24+ on 24.x or 26.15.1+ on 26.x at the app root. Stay in that app even if npm hoisted the package or pnpm linked it. Get permission to write. Stop on errors. Never install missing tools or replace a worker.

```sh
pwd -P &&
test ! -e postgres-worker && test ! -L postgres-worker &&
manifest="$(node --no-global-search-paths -e '
  const pkg = "@primitivesystemsdev/first-worker"
  const file = require.resolve(pkg + "/package.json")
  const { name, version } = require(file)
  const expected = process.argv[1]
  if (name !== pkg || version !== expected) {
    console.error(`This guide needs First Worker ${expected}. Found ${name}@${version} at ${file}.`)
    console.error("Stop setup. Use list --json with the approved Intent CLI here. Choose a listed guide for the installed version.")
    process.exitCode = 1
  } else console.log(file)
' 0.59.0)" &&
cli="${manifest%/*}/examples/first-worker.mjs" &&
test -x "$cli" &&
"$cli" --init --postgres --tanstack
```

Review the generated files, then run both tests. No database, credentials, network or server needed.

```sh
node --test postgres-worker/server/route.test.mjs
```

## Connect TanStack Start

Review the inactive files in `postgres-worker/tanstack/`. Reserve `/reports` and its children by default. Stop on file or route conflicts. With permission, use `route.ts.template` at `src/routes/reports.$.ts` and `client.ts.template` at `src/lib/order-report.ts`. Keep `postgres-worker/` at the app root.

If a page already uses `/reports`, reserve `/api/reports` and its children for the new worker. Follow **Keep an existing reports page** in `postgres-worker/server/route.md` before copying. Use `src/routes/api.reports.$.ts` instead, change the file route, set `reportPath` in the client and pass it to the handler. Use your chosen path throughout the guide.

Follow [the React guide](https://github.com/primitivesystemsdev/examples/blob/87ce10ce4675ed6839a35be0d950fa152965374a/examples/tanstack-postgres/README.md) starting with the access file. In `src/lib/report-access.server.ts`, export `authorizedReportOwner`, `reportOrigin` and `pool`. Verify report permission and session on every request. Never accept an owner from the caller. Leave the body unread for [the route](https://github.com/primitivesystemsdev/examples/blob/87ce10ce4675ed6839a35be0d950fa152965374a/examples/tanstack-postgres/reports.$.ts). Keep the trusted Origin check on both POSTs. Use an autocommit pool on the primary. Only submit to the chosen route with approval.

## Optional local demo

After approval to install the driver and set up PostgreSQL, open `postgres-worker/server/README.md`. You already have the files. From the app root, run only the shell block under **From the ZIP**, then **Set up the local database** through `demo-orders.sql`. Use a fresh local PostgreSQL 17 database `primitive_worker_demo`. Return to the app root in that shell with `cd ../..`.

The demo bypasses app authentication with fixed owner `demo-alice`, ID `november` and month `2026-11`. Never expose it to users. With approval, submit once on an empty queue. Confirm as above even after a lost reply.

```sh
(cd postgres-worker/server && node demo.mjs submit)
```

Only on `pending`, with permission and no other jobs or workers, pick up the oldest request. Confirm again for five orders and two exceptions.

```sh
(cd postgres-worker/server && node demo.mjs work)
```

For scheduled pickup, review `postgres-worker/server/SERVICE.md` and configure a dedicated worker pool on the same primary. With the same approval and queue checks, use `node postgres-worker/server/service.mjs --once` from the app root instead of the demo worker. It can claim any eligible report. Confirm the original request even after exit 0 or an error.

Keep live reports read-only and well under five minutes. For longer jobs, freeze orders, payments and refunds. Enforce frozen months at submission and use a separate database and queue. Substitute `node demo.mjs work-closed-month` for `node demo.mjs work`. Never mix modes. Each long claim has 30 minutes including the final save.
