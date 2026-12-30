# Add a PostgreSQL background worker to TanStack Start

Your React app needs a month-end report that outlives the request. Save the request in PostgreSQL, return 202 and let a separate Node process read the orders. The customer can close the tab. If an existing queue handles this job, keep it.

**Starting from a blank app?** [Try the bills add-on](add-on/README.md). It includes two server routes, a check button and a local database exercise. Save once, miss the reply and check the count after a payment.

**Using your own SQL?** [Check overdue bills after closing the tab](#check-overdue-bills-in-tanstack-start). Use the original query worker if a request might have saved.

**Already sent the monthly report?** Keep its database and URL. As the original user, call `await orderReport(id, month).confirm()` with the saved values. This reads without submitting. Skip setup.

**Can you read everything up front?** For a calculation on a small, non-sensitive snapshot with no network access, [try a hosted worker from TanStack Start](../tanstack-hosted-report/README.md). The app keeps the receipt. Primitive runs the TypeScript.

**Longer than five minutes?** Use [closed-month mode](../postgres-worker/README.md#when-the-report-takes-more-than-five-minutes) only if you can freeze orders, payments and refunds. Restrict submissions to frozen months. The sample route only checks the month format. Keep a separate database and queue for closed months. Run `node demo.mjs work-closed-month` in place of `node demo.mjs work`. Never mix worker modes on a queue. Each claim has 30 minutes including the final save.

## Try the route before changing your app

Use Node 24.24+ on 24.x. In a workspace, run these commands in the trusted Start app (for example `apps/web`), whether npm hoists packages or pnpm links them.

Use First Worker 0.61.5, 0.61.4 or 0.49.0 installed and declared in the app for this optional check. Save the raw [rehearse.mjs](rehearse.mjs) file in `~/Downloads/` and review it before running either command.

If the app has `@tanstack/intent` installed (tested with 0.5.7), this command prints the installed `@primitivesystemsdev/first-worker#primitive-tanstack-postgres` guide. Respect the project's `intent.skills` choices. If you only ran Intent with `npx`, skip this step.

```sh
node --no-global-search-paths "$HOME/Downloads/rehearse.mjs" guide
```

With permission to run the installed code in a temporary folder outside the app, try a dropped response. This works without Intent.

```sh
node --no-global-search-paths "$HOME/Downloads/rehearse.mjs" rehearse
```

The generated route, client and worker run in one process with a simulated session, HTTP transport and database. Expect one save, five orders checked and two exceptions. The script removes its temporary files. It opens no port, uses no existing queue and leaves your routes alone.

## Add one server route

Use a React Start app with file routing under `src/routes`. By default reserve `/reports` and its children, with no base path, rewrites or trailing slash. Tested with `@tanstack/react-start` 1.170.1, `@tanstack/react-router` 1.171.0 and Vite 8.4.5.

**Already have a reports page?** For a new worker, [keep your page by mounting at `/api/reports`](../postgres-worker/route.md#keep-an-existing-reports-page). Follow those steps before copying files. Use that path throughout. Older templates without `reportPath` require the default `/reports` subtree.

Already generated `postgres-worker/` here? Keep it and skip both setup commands. Otherwise, with permission, [generate the worker and two templates](../first-worker-package/README.md#run-a-background-job-in-tanstack-start) once from the app root. Stop on any error.

**Installed First Worker 0.61.5, 0.61.4 or 0.49.0 (npm or pnpm).** Check the destinations below first. If the package is missing or the version differs, stop.

```sh
test -f package.json && test -d src/routes &&
test ! -e postgres-worker && test ! -L postgres-worker &&
manifest="$(node --no-global-search-paths -p 'require.resolve("@primitivesystemsdev/first-worker/package.json")')" &&
node -e '
  const { name, version } = require(process.argv[1])
  if (name !== "@primitivesystemsdev/first-worker" || !["0.49.0", "0.61.4", "0.61.5"].includes(version)) {
    console.error("Check the installed First Worker package and version.")
    process.exitCode = 1
  }
' "$manifest" &&
node "${manifest%/*}/examples/first-worker.mjs" --init --postgres --tanstack
```

**One-off download with npm 11.** Only use this alternative with approval.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.49.0 --init --postgres --tanstack
```

Review the generated files before running the two offline tests.

```sh
node --test postgres-worker/server/route.test.mjs
```

The app needs `pg` and, for development, `@types/pg` (tested with 8.23.1 for both). Create `src/lib/report-access.server.ts` or adapt the existing module to your app.

```ts
export { pool } from "./db.server";
export { authorizedReportOwner } from "./permissions.server";
export const reportOrigin = process.env.REPORT_ORIGIN;
```

- Use an autocommit `pg.Pool` on the primary with default parsers. Keep credentials server-side. A new `POST /reports` returns 202 after the insert commits.
- `authorizedReportOwner(request: Request): Promise<string | null>` checks the session and report permission on every call. Return the stable account and user key used by the orders query, or `null` for 401. Never take the owner from the caller. Let outages throw for 503.
- Before starting the server, set `REPORT_ORIGIN` to the exact trusted app origin, e.g. `http://localhost:3000`. Both POSTs require that Origin. Keep your CSRF checks and rate limits. Leave the body unread through middleware and auth so [the handler](../postgres-worker/route.mjs) can reject duplicate JSON keys and oversized input.

Copy both generated templates. Keep `postgres-worker/` at the app root. Stop if a destination already exists.

| From the app root | Default destination |
| --- | --- |
| `postgres-worker/tanstack/route.ts.template` | `src/routes/reports.$.ts` |
| `postgres-worker/tanstack/client.ts.template` | `src/lib/order-report.ts` |

## Lose the reply on purpose

In `postgres-worker/server/`, follow [local database setup](../postgres-worker/README.md#set-up-the-local-database) through `demo-orders.sql` only. Use a fresh disposable PostgreSQL 17 database. Skip the terminal submission. Point the app at the same database, sign in as a test user mapped to `demo-alice` and leave the worker stopped.

Copy [November.tsx](November.tsx) to `src/components/November.tsx`. On an authenticated page directly under `src/routes/`, render the panel with a stable, non-secret key from your session. Change the key when the account or user changes. Pass `null` during sign-out or while resolving the session.

```tsx
import { November } from "../components/November";

export function ReportPanel({ ownerKey }: { ownerKey: string | null }) {
  return <November ownerKey={ownerKey} demoStartFor="november-demo" />;
}
```

1. **Start once.** For the signed-in test user, pass `november-demo` as the panel key. The server maps the session to `demo-alice` independently. Only on a fresh queue, tick the approval box and click **Start**. It sends `{"id":"november","input":{"month":"2026-11"}}` to `POST /reports`. The panel ignores a successful reply on purpose. Stop on rejection.
2. **Recover.** Reload the page, even if the reply never arrived. Leave the box unchecked. Click **Check** to send the original ID and month to `POST /reports/requests/confirm` without writing. If the request is still missing, check the original account and database before checking again. Never start a second request to find the first. After a match the JSON link reads `GET /reports/november` by ID alone.
3. **Finish.** When the panel says **Saved**, run `node demo.mjs work` once in the setup shell. It takes the oldest available job, so keep only this request waiting. Wait at least two seconds between checks. Click **Check** again for **5 checked, 2 to review**.

## Try the same queue from a terminal

Only in this disposable database, [demo.mjs](../postgres-worker/demo.mjs) uses the fixed owner `demo-alice`, ID `november` and month `2026-11`. It bypasses app authentication. Never expose it as an endpoint.

From `postgres-worker/server/`, use `node demo.mjs submit` **instead of Start** only on a fresh queue. After either submission, including a lost reply, run `node demo.mjs confirm`. Only on `pending`, run `node demo.mjs work` and confirm again.

## What if the worker stops?

Leave the original request in place. Check it with **Check** or `node demo.mjs confirm` in the demo. If another worker finds nothing to do, the stopped worker may still hold the claim. Keep polling with the same worker mode. After the claim expires, the next worker can take the job.

In a test on PostgreSQL 17, we stopped the closed-month worker after it claimed November and before it read the orders. A second worker reported `idle`. After the five-minute claim expired, the next attempt saved the same five-order report. The queue held one request with two attempts and one result.

## Use your own orders

Keep the original owner, ID and month on the server. The panel uses the key to clear results when the session changes. The server authorizes every request. Omit `demoStartFor` for a read-only panel. Use your own approval flow for new requests. Never infer approval from a URL or a missing result. Remount the panel for a different report.

After a lost reply, confirm the original request before using the status link. On `missing` or `unknown`, check the account, database and connection before confirming again. Neither response approves another save. On a conflict, rejection or worker failure, keep the original request and investigate.

For live orders, adapt [the owner-filtered query](../postgres-worker/report.mts) and run [a separate worker](../postgres-service/README.md). Keep the calculation read-only and well under the five-minute lease. A retry can see newer rows.

## Check overdue bills in TanStack Start

**Already started the report?** Reopen the statement and choose **Check overdue bills**. Keep the original worker, schema and PostgreSQL primary. The monthly `--tanstack` example uses another queue.

**Creating a blank React Start app?** [Generate the routes, button and worker together](add-on/README.md). Try a lost reply in memory before connecting PostgreSQL. Skip the manual setup below.

For a new report, [save the overdue bills query](../postgres-report/README.md#try-a-query) as `bills.mts` in a fresh private folder. With npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x, run this there.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.57.0 --init --postgres --report './bills.mts#buildReport'
```

Review the files. Move the new `postgres-worker/` directory to the root of the Start app before installing its dependencies. Stop if that path is already in use. Follow the generated README to install the worker driver. [Review the schema, driver and worker setup](../postgres-report/README.md#use-your-own-tables). The app also needs its own `pg` dependency and `@types/pg` for development. You can [try two accounts in Docker](../postgres-report/compose/README.md) before changing your app. For the sample database, stop after inserting the bills. Start and check the report from the app.

For a React Start app with the default base path, reserve `/api/bills/$id` and `/api/bills/$id/start`. Start from the examples checkout. Copy only into unused paths.

| Source under `examples/` | App destination | Change in the copy |
| --- | --- | --- |
| [`tanstack-postgres/api.bills.$id.ts`](api.bills.$id.ts) | `src/routes/api.bills.$id.ts` | None |
| [`tanstack-postgres/api.bills.$id.start.ts`](api.bills.$id.start.ts) | `src/routes/api.bills.$id.start.ts` | None |
| [`tanstack-postgres/bills.ts`](bills.ts) | `src/lib/bills.server.ts` | Import `overdueBills` from `"./overdue.server"` |
| [`next-postgres/bills/overdue.ts`](../next-postgres/bills/overdue.ts) | `src/lib/overdue.server.ts` | Import `confirm`, `submit` and `type QueryPool` from `"../../postgres-worker/server/queue.mjs"` |
| [`tanstack-postgres/check-bills.ts`](check-bills.ts) | `src/components/bills/check-bills.ts` | None |
| [`next-postgres/bills/saved.ts`](../next-postgres/bills/saved.ts) | `src/components/bills/saved.ts` | None |
| [`next-postgres/bills/SavedBills.tsx`](../next-postgres/bills/SavedBills.tsx) | `src/components/bills/SavedBills.tsx` | Replace `from "./actions"` with `from "./check-bills"` |

Keep the literal `$id` in both filenames. Quote the paths in your shell. The client imports only the check adapter, the shared control and React.

Create `src/lib/bills-access.server.ts` with a named `billsAccess: BillsAccess` export. Import the type from `"./bills.server"`. Supply your app's fixed canonical `origin` (scheme and host, optional port, no trailing slash) and its autocommit `pg` pool with default parsers. Implement `authorize(request, id, action)` using the current verified session **on every call**. Check membership, statement access and permission to see the owner's entire count. For `"start"`, require permission to run it too. Return the approved statement’s stored `{ owner, id, before }` or `null`. Use a `YYYY-MM-DD` string for `before` and a numeric result for `overdue`. Derive the owner on the server. For a date column, select `to_char(cutoff, 'YYYY-MM-DD') AS before`. Keep existing origin checks and rate limits.

From `src/routes/index.tsx`, import `{ SavedBills }` from `"../components/bills/SavedBills"`. On the approved statement page render

```tsx
<SavedBills id={statement.id} viewKey={viewKey} />
```

Use one immutable, nonsecret statement ID matching `^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$`. Change the nonempty public `viewKey` when the viewer, account, access or statement revision changes. Hide the control while access is uncertain. Keep tokens out of both props.

### Start once and check from a fresh tab

For the sample, use `due-1` with a cutoff of `2026-12-01`. Use your approved statement ID and cutoff in your own app.

**First save only.** After explicit approval, record the attempt and send one empty same-origin `POST /api/bills/due-1/start` for sample statement `due-1`. The browser supplies Origin. Expect 202, `{"status":"pending"}` and a Location of `/api/bills/due-1`. No owner, cutoff, query string or body.

**Lost a reply?** Reopen the statement in the same account and choose **Check overdue bills**. It sends only GET. A pending or unknown result permits another check later. For denied, missing, failed or conflict, stop and verify the original approval and request. Never repeat POST to find out what happened. The separate worker service picks up pending requests. Display the count only on success.

Run the route and client checks from the root of the examples checkout with Node 24.24+ on 24.x or 26.15.1+ on 26.x.

```sh
node --test examples/tanstack-postgres/bills.test.mjs examples/tanstack-postgres/check-bills.test.mjs
```

We also wired the button into a React Start 1.170.1 build with simulated sessions, database calls and completion. Two people checked the same statement ID in separate accounts. They saw counts of two and one. All 13 checks used GET, including after a lost 202 and a lost database reply.
