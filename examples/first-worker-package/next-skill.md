---
name: primitive-nextjs-postgres
description: Use when an existing Next.js 16 App Router app needs the monthly sample orders report on a PostgreSQL background worker, or to check an original First Worker report after a lost reply. For a new query on your own tables, use primitive-postgres-report. The app and a separate Node process share the database.
license: MIT
metadata:
  purpose: Check First Worker’s Fetch handler offline and connect one authenticated Next.js route.
  type: framework
  framework: react
  library: '@primitivesystemsdev/first-worker'
  library_version: '0.70.0'
requires: []
sources:
  - primitivesystemsdev/examples:examples/first-worker.mjs
  - primitivesystemsdev/examples:examples/postgres-worker/route.mjs
  - primitivesystemsdev/examples:examples/next-postgres/route.ts
  - primitivesystemsdev/examples:examples/next-postgres/client.ts
  - primitivesystemsdev/examples:examples/next-postgres/NovemberReport.tsx
---

# Run a live orders report outside Next.js

## Check the original first

Use `--nextjs` only for the monthly sample orders. For a new query on your own tables, use the `primitive-postgres-report` skill.

**Used `--report` with your own tables?** You have `postgres-worker/server/queue.mjs` without `server/route.mjs`. Skip the commands and `/reports` routes in this guide. Keep the original database, module, schema, owner, ID and exact input. In the same account, use the app's existing check. If it has none, ask before connecting one of these to the original queue. Skip worker generation and adapt the copied code to your module's input and result.

- In the **Server Action** example, [check saved overdue bills](https://github.com/primitivesystemsdev/examples/blob/b5364b2daad5a0721d0d6f1fe2cf16e862be82da/examples/next-postgres/bills/README.md#check-from-another-tab-or-device) with only `checkBills(id)`. [Connect it](https://github.com/primitivesystemsdev/examples/blob/b5364b2daad5a0721d0d6f1fe2cf16e862be82da/examples/next-postgres/bills/README.md#connect-an-approved-billing-statement) in `app/bills/actions.ts`.
- If the **Route Handler** loses the POST reply, [check unanswered tickets with GET](https://github.com/primitivesystemsdev/examples/blob/b5364b2daad5a0721d0d6f1fe2cf16e862be82da/examples/next-postgres/backlog/README.md#check-the-request). The server confirms the saved cutoff. [Connect it](https://github.com/primitivesystemsdev/examples/blob/b5364b2daad5a0721d0d6f1fe2cf16e862be82da/examples/next-postgres/backlog/README.md#connect-the-route) in `app/api/backlog/[id]/route.ts`.

Never start or POST again to check.

**Already sent the monthly report?** Keep the original database. Skip setup and submission. Sign in with the original account and user. In browser code, call `await orderReport(id, month).confirm()` with the saved values. For the demo, leave the box unchecked and choose **Check report**, or use `await orderReport("next-november", "2026-11").confirm()`.

Use the original route. The default `POST /reports/requests/confirm` only reads. On `pending`, wait for `Retry-After` (two seconds here) before checking again. On `succeeded`, return the saved result. On `unknown` or `missing`, check access and the database before confirming again. Stop on `failed`, `rejected` or `conflict` (409, same ID with different input). Never resubmit or change the ID to check acceptance. A GET by ID alone cannot verify the month.

## Check the installed worker offline

Keep any existing worker. For a fresh monthly sample orders setup, use Bash or Zsh at the app root with Node 24.24+ on 24.x or 26.15.1+ on 26.x and First Worker 0.70.0 installed locally. Stay in that app even if npm hoisted the package or pnpm linked it. Ask before writing files. Stop on errors. Never install missing tools without approval.

```sh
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
' 0.70.0)" &&
cli="${manifest%/*}/examples/first-worker.mjs" &&
test -x "$cli" &&
trial="$(mktemp -d "${TMPDIR:-/tmp}/first-worker.XXXXXXXX")" &&
(cd "$trial" && "$cli" --init --postgres --nextjs) &&
printf '%s\n' "$trial"
```

Review the temporary files and run the two Fetch handler tests. In a new shell, first set `trial` to the printed path.

```sh
(cd "${trial:?}" && node --test postgres-worker/server/route.test.mjs)
```

These check authorization, routing and input handling without a database or network. They don't exercise Next.js, your sign-in or a saved report.

## Connect the app

Use Next.js 16 with TypeScript and a Node.js server. Work in the app package, such as `apps/web`. It must have either `app/` or `src/app/`. Stop if both exist, or for static exports, a base path or trailing slashes.

Ask before running this check in the app package. npm may download the tool. The planner reads names only.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.70.0 --plan-next-report
```

On `REFUSED_*` (exit 2), stop and inspect the conflict. If a worker exists, skip setup. Reserve the suggested path and its children. `PLAN_REPORTS` uses `/reports`. `PLAN_API_REPORTS` keeps the existing page and uses `/api/reports`. Check pages, routes, route groups, rewrites and proxies. Stop on any collision, including existing destination files or symlinks. With permission, run at the app root.

```sh
test -f package.json && test ! -e postgres-worker && test ! -L postgres-worker &&
{ { test -d app && test ! -d src/app; } || { test -d src/app && test ! -d app; }; } &&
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
' 0.70.0)" &&
cli="${manifest%/*}/examples/first-worker.mjs" &&
test -x "$cli" &&
"$cli" --init --postgres --nextjs
```

**Using `src/app/`?** Keep `postgres-worker/` at the app root. Prefix every `app/` and `lib/` destination below with `src/`, including `src/lib/report-access.ts`. Never create a second `app/` at the root.

Copy from `postgres-worker/nextjs/` without overwriting. Quote the route path in a shell.

- `route.ts.template` to `app/reports/[[...path]]/route.ts`
- `client.ts.template` to `lib/order-report.ts`
- `NovemberReport.tsx.template` to `app/NovemberReport.tsx` (demo)

For `/api/reports`, follow **Keep an existing reports page** in `postgres-worker/server/route.md` before copying. Put the route at `app/api/reports/[[...path]]/route.ts` instead, adjust both imports, set the client’s `reportPath` to `"/api/reports"` and pass it to the handler.

Use the printed imports as shown. If adjusting the original template for `src/app/` instead, apply any `/api/reports` edits first. Then add one more `../` **only to the worker import**. [Check the final paths](https://github.com/primitivesystemsdev/examples/blob/93c70f3c24f0bb8764a9539583c90495bbe857b2/examples/next-postgres/README.md#add-one-app-router-route). Skip that guide’s setup commands.

Write a server-only `lib/report-access.ts` with three exports.

- `authorizedReportOwner()` checks session and report permission on every call. Return a stable account and user key matching the order rows, or `null` for 401. Never accept an owner from the browser. Let session outages throw.
- `reportOrigin` is the exact public origin without a trailing slash from trusted server settings. Never use the Host header. Keep the Origin check on both POSTs.
- `pool` is an autocommit `pg.Pool` on the worker's primary with default parsers. Ask before adding `pg` and `@types/pg` to the app.

Keep the Node.js runtime, unread request body and `no-store` responses. Don't redirect, rewrite or cache these paths. Before `saveOnce()`, store the approved ID and month for that owner on the server. Each ID is unique per owner. A new handle forgets earlier clicks. On return offer only `confirm()`. Never submit in a render or effect.

## Run one local report

With approval for the worker driver and a fresh local PostgreSQL 17 database, open `postgres-worker/server/README.md`. From the app root run only the shell block under **From the ZIP**, then **Set up the local database** through `demo-orders.sql`. Stop there. The standalone submit, confirm and status commands use `november`, a different ID. Return to the app root with `cd ../..` in that shell.

Follow [the panel exercise](https://github.com/primitivesystemsdev/examples/blob/93c70f3c24f0bb8764a9539583c90495bbe857b2/examples/next-postgres/README.md#lose-the-reply-on-purpose) from “Point the test app”. Point the test app at the same `primitive_worker_demo` primary. Use a signed-in test owner matching `demo-alice`. Set `viewKey` from live access state. Only set `demoStartFor` to a fixed test view key on an empty queue. Never bind it to the current viewer. With approval, tick the box and choose **Start report** once. Return without `demoStartFor` and choose **Check report**.

Only on `pending` with that job alone in the queue and no other worker, run in the database setup shell from the app root.

```sh
(cd postgres-worker/server && node demo.mjs work)
```

Check again in the app. Expect **5 checked, 2 to review**. Next.js never starts the worker. For real data, run a separate Node process with its own pool. Deployment needs separate approval.

Live rows can change between attempts. Keep the calculation read-only and well under five minutes. Longer reports need the guide's frozen-month setup in a separate database and queue. Never mix modes.
