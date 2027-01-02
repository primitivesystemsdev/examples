---
name: primitive-nextjs-postgres
description: Use when an existing Next.js 16 App Router app needs the monthly sample orders report on a PostgreSQL background worker, or to check an original First Worker report after a lost reply. For a new query on your own tables, use primitive-postgres-report. The app and a separate Node process share the database.
license: MIT
metadata:
  purpose: Check First Worker’s Fetch handler offline and connect one authenticated Next.js route.
  type: framework
  framework: react
  library: '@primitivesystemsdev/first-worker'
  library_version: '0.102.0'
requires: []
sources:
  - primitivesystemsdev/examples:examples/first-worker.mjs
  - primitivesystemsdev/examples:examples/postgres-worker/route.mjs
  - primitivesystemsdev/examples:examples/next-postgres/plan-route.mjs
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

Keep any existing worker. For a fresh monthly sample orders setup, use Bash or Zsh at the app root with Node 24.24+ on 24.x or 26.15.1+ on 26.x and First Worker 0.102.0 installed locally. Stay in that app even if npm hoisted the package or pnpm linked it. Ask before writing files. Stop on errors. Never install missing tools without approval.

Keep `worker_install=app` for an app dependency. Change it to `worker_install=pi` only for an explicitly reviewed `pi install --local` in this trusted project. In `pi` mode, run from the folder containing `.pi/`. Use that same choice for the route check and setup. Stop if you’re unsure which copy you reviewed.

```sh
worker_install=app &&
test ! -e postgres-worker && test ! -L postgres-worker &&
manifest="$(node --no-global-search-paths -e '
  const pkg = "@primitivesystemsdev/first-worker"
  const install = process.argv[2]
  if (install !== "app" && install !== "pi") throw new Error("Set worker_install to app or pi.")
  const file = install === "pi"
    ? require("node:path").resolve(".pi/npm/node_modules", pkg, "package.json")
    : require.resolve(pkg + "/package.json")
  const { name, version } = require(file)
  const expected = process.argv[1]
  if (name !== pkg || version !== expected) {
    console.error(`This guide needs First Worker ${expected}. Found ${name}@${version} at ${file}.`)
    console.error(install === "pi"
      ? "Stop setup. Check pi list and use the guide for the installed version."
      : "Stop setup. Use list --json with the approved Intent CLI here. Choose a listed guide for the installed version.")
    process.exitCode = 1
  } else console.log(file)
' 0.102.0 "$worker_install")" &&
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

Use Next.js 16 with TypeScript and a Node.js server. Work in the package serving the signed-in page with the report button. A separate API package can pass the same route check. It must have either `app/` or `src/app/`. Stop if both exist, or for static exports, a base path or trailing slashes.

Ask before running this names-only check in the app package. Use the same reviewed installation. Capture stdout and the exit code separately.

```sh
worker_install=app &&
manifest="$(node --no-global-search-paths -e '
  const pkg = "@primitivesystemsdev/first-worker"
  const install = process.argv[2]
  if (install !== "app" && install !== "pi") throw new Error("Set worker_install to app or pi.")
  const file = install === "pi"
    ? require("node:path").resolve(".pi/npm/node_modules", pkg, "package.json")
    : require.resolve(pkg + "/package.json")
  const { name, version } = require(file)
  const expected = process.argv[1]
  if (name !== pkg || version !== expected) {
    console.error(`This guide needs First Worker ${expected}. Found ${name}@${version} at ${file}.`)
    console.error(install === "pi"
      ? "Stop setup. Check pi list and use the guide for the installed version."
      : "Stop setup. Use list --json with the approved Intent CLI here. Choose a listed guide for the installed version.")
    process.exitCode = 1
  } else console.log(file)
' 0.102.0 "$worker_install")" &&
cli="${manifest%/*}/examples/first-worker.mjs" &&
test -x "$cli" &&
"$cli" --plan-next-report --json
```

Read one JSON object from stdout. Require `schemaVersion: 1`, `stop: true` and `setupAuthorized: false`. The plan never authorizes writes. Stop on missing, unfamiliar or inconsistent output or any unexpected exit code. Treat paths as data, never shell commands.

- On exit 2 (`ok: false`, `REFUSED_*`, `REVIEW_BY_HAND`), show `code` and `message`. With `workerStatus: "unknown"`, stop and inspect the conflict by hand. Skip setup.
- On exit 0 with `ok: true`, check `workerStatus` and `nextStep` first. For `existing` / `REVIEW_EXISTING_WORKER`, keep the original worker and route. Skip setup. After a lost reply, [confirm the original request](#check-the-original-first).
- Only for `missing` / `REVIEW_BEFORE_SETUP`, show `reportPath`, `route`, `client`, `panel`, `access` and the `review` checks. `PLAN_REPORTS` uses `/reports`. `PLAN_API_REPORTS` keeps the existing page and uses `/api/reports` with `passReportPath: true`.

Keep a single page like `app/(team)/reports/page.tsx` in place. For a new worker, expect `PLAN_API_REPORTS` if that page is alone or sits beside one calculation like `[id]/report.mts`. The parameter folder can hold only the one ordinary module. The planner leaves it in place and the example worker uses its own query. The API needs its own session and permission checks.

Check pages, routes, route groups, rewrites and proxies. Reserve the suggested path and its children. Stop on any collision, including existing destination files or symlinks. Wait for separate approval before running this at the app root.

```sh
worker_install=app &&
test -f package.json && test ! -e postgres-worker && test ! -L postgres-worker &&
{ { test -d app && test ! -d src/app; } || { test -d src/app && test ! -d app; }; } &&
manifest="$(node --no-global-search-paths -e '
  const pkg = "@primitivesystemsdev/first-worker"
  const install = process.argv[2]
  if (install !== "app" && install !== "pi") throw new Error("Set worker_install to app or pi.")
  const file = install === "pi"
    ? require("node:path").resolve(".pi/npm/node_modules", pkg, "package.json")
    : require.resolve(pkg + "/package.json")
  const { name, version } = require(file)
  const expected = process.argv[1]
  if (name !== pkg || version !== expected) {
    console.error(`This guide needs First Worker ${expected}. Found ${name}@${version} at ${file}.`)
    console.error(install === "pi"
      ? "Stop setup. Check pi list and use the guide for the installed version."
      : "Stop setup. Use list --json with the approved Intent CLI here. Choose a listed guide for the installed version.")
    process.exitCode = 1
  } else console.log(file)
' 0.102.0 "$worker_install")" &&
cli="${manifest%/*}/examples/first-worker.mjs" &&
test -x "$cli" &&
"$cli" --init --postgres --nextjs --fit-app
```

Setup checks the layout again and creates only `postgres-worker/`. Stop on any error or if the printed destinations differ from the plan. Keep the worker at the package root. No route is active yet.

The templates in `postgres-worker/nextjs/` already have the fitted imports and `reportPath`. Skip manual path edits. An app with `src/app/reports/page.tsx` gets these destinations.

- `route.ts.template` to `src/app/api/reports/[[...path]]/route.ts`
- `client.ts.template` to `src/lib/order-report.ts`
- `NovemberReport.tsx.template` to `src/app/NovemberReport.tsx` (demo)

Use the printed paths for your app. Never create a second `app/` at the root. With permission, write the server-only access file first (`src/lib/report-access.ts` in this example) with three exports.

- `authorizedReportOwner()` checks session and report permission on every call. Return a stable account and user key matching the order rows, or `null` for 401. Never accept an owner from the browser. Let session outages throw.
- `reportOrigin` is the exact public origin without a trailing slash from trusted server settings. Never use the Host header. Keep the Origin check on both POSTs.
- `pool` is an autocommit `pg.Pool` on the worker's primary with default parsers. Ask before adding `pg` and `@types/pg` to the app.

Review the templates and copy them only to free destinations with permission. Quote the route path in a shell.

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
