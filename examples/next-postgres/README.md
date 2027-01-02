# Return 202 from Next.js and run a report against live PostgreSQL rows

**Already sent a report?** Use the same account, ID and month. [Check the saved request in your app](#check-an-existing-report-in-your-app). For the November demo, choose **Check report** with the box unchecked or call `await orderReport("next-november", "2026-11").confirm()` with the [existing client](client.ts). Skip setup and keep the original database.

**Using your own query?** The route below expects a month and an orders table. To report on a billing statement, [use two Server Actions with your generated worker](bills/README.md). After a lost reply use only `checkBills(id)`. For a Route Handler, [report on unanswered tickets](backlog/README.md). The custom worker provides `server/queue.mjs`. The monthly `server/route.mjs` below belongs to a different setup.

**Starting fresh?** Preview with the [verified offline ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/next-offline-c1dea2ef), no account needed. Extract it outside your app. To connect an existing app, [add one route](#add-one-app-router-route).

A month-end report takes 90 seconds. Save the request in PostgreSQL, return 202 and let a separate worker read the orders. The app and worker need the same database primary. They can run on different machines without a shared disk.

[Use `after()` for an optional log line](after/README.md) once the request is saved. Try dropping both the callback and the HTTP reply, then check the same ID.

For a longer calculation over fixed rows, start with [the 15-minute report](#run-a-15-minute-report-from-nextjs) before setting up the queue.

## Add one App Router route

Use an existing Next.js 16 TypeScript app with `app/` or `src/app/` and the Node.js runtime (24.24+ on 24.x or 26.15.1+ on 26.x). Reserve the whole `/reports` subtree by default. This [optional catch-all](https://nextjs.org/docs/app/api-reference/file-conventions/dynamic-routes#optional-catch-all-segments) assumes no base path, rewrites or trailing slash. Check for conflicts before copying anything.

In a workspace, choose the package that serves the signed-in page where you’ll add the report button. A valid plan only shows that a package’s layout fits. It can’t tell you which package serves that page.

For example, `apps/api` and `apps/app` can both return `"ok":true`, `"code":"PLAN_REPORTS"` and `"route":"app/reports/[[...path]]/route.ts"`. The route is relative to each package. If the signed-in page is `apps/app/app/(authenticated)/page.tsx`, choose `apps/app` and run `cd apps/app` from the workspace root. Check the page and its session code yourself. Folder names don’t show who owns an account or its orders. If both `app/` and `src/app/` exist, stop and check which pages Next.js uses before adding files.

**Using Aider in a monorepo?** [`/run`](https://aider.chat/docs/usage/commands.html) starts at the Git root. With a trusted checkout of this repository named `examples` beside your app repository, choose the package explicitly. This local check replaces the npm route check below.

```text
/run node ../examples/examples/aider/next-report.mjs apps/web
```

Use `.` only if the Git root serves the page. For `apps/web/src/app/reports/page.tsx`, expect **Keep the existing /reports page. Review /api/reports**. The helper checks names only and prints a short decision. Aider can add both command and output to chat. For private paths or results, run the command in a terminal without `/run`. Stop on a refusal or existing worker. For a new worker, review the route and get approval before fitting templates from the chosen package.

**New worker with npm 11?** From that package, check the route before creating files. npm may download First Worker. If you already have `postgres-worker/`, keep it and skip setup. For [the 15-minute report](#run-a-15-minute-report-from-nextjs), use `0.73.0` in both commands here. That version refuses a grouped reports page.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.99.0 --plan-next-report --json
```

The planner lists names without loading app code or writing files. It prints one JSON object. Omit `--json` to read the plan as text. Every JSON plan has `"stop":true` and `"setupAuthorized":false`, so get approval before setup.

- **Exit 0, `"nextStep":"REVIEW_BEFORE_SETUP"`.** `workerStatus` is `missing`. Review `route`, `panel`, `client`, `access` and every `review` item. Reserve `reportPath` and everything under it. `PLAN_REPORTS` uses `/reports`. `PLAN_API_REPORTS` keeps an existing reports page and uses `/api/reports`.
- **Exit 0, `"nextStep":"REVIEW_EXISTING_WORKER"`.** `workerStatus` is `existing`. Keep the original worker, database and report path. Skip setup. After a lost reply, [confirm the original request](#check-an-existing-report-in-your-app).
- **Exit 2, `"ok":false`.** Stop on this `REFUSED_*` code. Read `message` and inspect the conflict by hand. If `reports` is inside a route group, see [which layouts work](#keep-a-grouped-reports-page).

Stop on any other output or exit code. Review configuration, middleware and ownership yourself. `routeImports` already includes the path adjustments below.

The planner checks unrelated root groups like `(marketing)` up to 3 levels, 16 groups and 256 entries total. It accepts [one grouped reports page](#keep-a-grouped-reports-page) within the same entry limit. It stops at any other grouped `reports` folder, grouped `api` folders and groups under `api`.

For a new worker, get permission to create files, then fit the inactive templates from the same package. This checks the layout again and creates only `postgres-worker/`.

**Using the Supabase Auth demo?** After setup, test the handler below. Then use [the UUID seed](#supabase-auth) instead of loading `demo-orders.sql` directly. The plain file assigns Alice’s five November orders to `demo-alice`.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.99.0 --init --postgres --nextjs --fit-app
```

Stop on refusal or error. Review the files, then test the handler offline.

```sh
node --test postgres-worker/server/route.test.mjs
```

Expect two tests with simulated storage. **Skip manual placement below.** [Connect report access](#connect-report-access) first. Copy the three reviewed templates to the printed destinations only if free. Leave the imports and `reportPath` as generated.

### Keep a grouped reports page

For a **new worker**, keep one grouped page such as `app/(dashboard)/reports/page.tsx` or `src/app/(team)/reports/page.jsx` where it is. The group must sit directly under `app/`. Use one `page.js`, `page.jsx`, `page.ts` or `page.tsx`.

With 0.99.0, that page can have one sibling folder like `[id]/` containing just `report.mts`. Use a single named parameter and a lowercase module name like `sales-total.mts`. Special files, another folder or a second file stop the plan. The check reads names only. The PostgreSQL example still uses its own report. It never imports or connects your calculation.

Expect exit 0, `PLAN_API_REPORTS` and `app/api/reports/[[...path]]/route.ts`, with a `src/` prefix for `src/app/`. Reserve all of `/api/reports`. Review the plan and get approval before running the `--fit-app` command above.

[Connect report access](#connect-report-access) before copying the templates. The dashboard layout doesn't protect the API. Recheck the session and report permission on every request. Then add the panel to the existing signed-in page with your live view key.

```tsx
import { NovemberReport } from "../../NovemberReport";

// Inside the existing page, alongside its other content
<NovemberReport viewKey={viewKey} />
```

This only offers **Check report**. After a lost reply, use it to confirm the original request and never save again on another path. To [rehearse one save](#lose-the-reply-on-purpose) on an empty demo queue, use `/api/reports` throughout.

**Stop on exit 2.** `REFUSED_UNCERTAIN_ROUTE` covers unclear grouped layouts, such as a second `reports` folder, nested groups around `reports`, different capitalization, catch-alls, a grouped `api` or extra files beside the page like `layout.tsx` or `route.ts`. Links are refused too. Never move or delete app files to get a plan.

### Manual template placement

Use these steps only for unfitted templates, shadcn or the ZIP. Stop after any refusal. With a local examples checkout you can use the [standalone planner](plan-route.mjs) in place of the npm plan command.

```sh
node "/absolute/path/to/examples/next-postgres/plan-route.mjs"
```

**Using `src/app/`?** Keep `postgres-worker/` at the app root. Put every `app/` and `lib/` file below under `src/`, including `src/lib/report-access.ts`. Never create a second `app/` at the root. Next.js would use it instead of your existing pages.

**Already have a reports page?** For a new route, [keep your page by mounting at `/api/reports`](../postgres-worker/route.md#keep-an-existing-reports-page). Follow those steps before copying files. Use that path throughout. Older templates without `reportPath` require the default `/reports` subtree.

**Already ran `--init --postgres` without `--nextjs`?** Keep that worker. If your app still has the matching First Worker package installed, skip both setup commands below. In Bash or Zsh at the app root, check the local files and find the three Next.js templates. This reads the files without changing them or connecting to a database.

```sh
(
  set -e
  route="$(node --no-global-search-paths -p 'require.resolve("@primitivesystemsdev/first-worker/examples/next-postgres/route.ts")')"
  examples="${route%/next-postgres/route.ts}"
  cmp postgres-worker/check-job-input.mjs "$examples/check-job-input.mjs"
  for file in route.mjs route.d.mts queue.mjs input.mjs report.mts schema.sql; do
    cmp "postgres-worker/server/$file" "$examples/postgres-worker/$file"
  done
  for file in route.ts client.ts NovemberReport.tsx; do
    test -f "$examples/next-postgres/$file"
  done
  printf '%s\n' "$examples/next-postgres"
)
```

Stop on any error or mismatch. From the printed folder, use `route.ts`, `client.ts` and `NovemberReport.tsx` in place of the three `.template` files in step 1. Review them before copying. Make any path edits in your copies. Leave `node_modules` and the worker untouched.

1. Put the [PostgreSQL worker](../postgres-worker/README.md) at the app root using one of [npm](../first-worker-package/README.md#add-a-background-worker-to-nextjs), [shadcn](../../docs/shadcn.md#add-a-postgresql-worker) or the [verified ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/postgres-worker-5127c4ed). Keep `check-job-input.mjs` one level above `server/route.mjs`. The app needs `pg` at runtime and `@types/pg` for development (tested with 8.23.1 for both).

   For a fresh npm setup, pick one command. Stop if `postgres-worker/` already exists. If your app already declares First Worker 0.49.0, resolve the installed CLI from there, even when npm placed it at the workspace root. Stop on a missing package or version mismatch.

   ```sh
   test -f package.json && test ! -e postgres-worker && test ! -L postgres-worker &&
   { { test -d app && test ! -d src/app; } || { test -d src/app && test ! -d app; }; } &&
   manifest="$(node --no-global-search-paths -p 'require.resolve("@primitivesystemsdev/first-worker/package.json")')" &&
   test "$(node -p 'require(process.argv[1]).version' "$manifest")" = 0.49.0 &&
   node "${manifest%/*}/examples/first-worker.mjs" --init --postgres --nextjs
   ```

   For a one-off download with approval, use this instead.

   ```sh
   npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.49.0 --init --postgres --nextjs
   ```

   It creates only `postgres-worker/`. Its three templates stay inactive until you copy them to the app paths in the steps below. Stop if a destination already exists.

   | Inactive file in `postgres-worker/nextjs/` | Default app path |
   | --- | --- |
   | `route.ts.template` | `app/reports/[[...path]]/route.ts` |
   | `client.ts.template` | `lib/order-report.ts` |
   | `NovemberReport.tsx.template` | `app/NovemberReport.tsx` |

2. For the default path, copy the npm template or, for shadcn or the ZIP, [route.ts](route.ts) to `app/reports/[[...path]]/route.ts`. Keep the original request intact. The handler checks the bytes for size, duplicate keys and the requested month.

   For `src/app/`, the route needs one extra `../` **only on the worker import**. Keep the paths to `lib/` from your chosen route. For `/api/reports`, also make the [paired route and client edits](../postgres-worker/route.md#keep-an-existing-reports-page).

   | Route under `src/app/` | Import `handleReportRequest` from |
   | --- | --- |
   | `reports/[[...path]]/route.ts` | `../../../../postgres-worker/server/route.mjs` |
   | `api/reports/[[...path]]/route.ts` | `../../../../../postgres-worker/server/route.mjs` |

### Connect report access

**Using Supabase Auth?** [Check the report after switching users](#supabase-auth). The local adapter uses the starter’s server client.

**Using next-forge?** [Recover a report after switching organizations](next-forge/README.md). Try the fitted route with a single test grant and no database server.

Keep `postgres-worker/` at the package root. For `--fit-app`, use the printed access path, such as `src/lib/report-access.ts`. The app needs `pg` and `@types/pg`.

Connect your existing database and [authorization checks](https://nextjs.org/docs/app/guides/authentication#route-handlers) in the access file (`lib/report-access.ts` for a root `app/`). Adapt the two module names to your app.

```ts
import "server-only";
export { pool } from "./db";
export { authorizedReportOwner } from "./permissions";
export const reportOrigin = process.env["REPORT_ORIGIN"];
```

- `authorizedReportOwner(): Promise<string | null>` checks the current session and permission to request and read order reports on **every** call. Return the stable owner key used by your orders query, scoped to the account and user, or `null` for 401. Never accept an owner from the browser. Let an unavailable session service throw.
- Set `REPORT_ORIGIN` in trusted server configuration to the exact public origin without a trailing slash, such as `http://localhost:3000` for local development. Never derive it from the Host header. Both POSTs reject a missing, null or different Origin with 403. Keep your CSRF checks and rate limits.
- Reuse a server-side `pg.Pool` with default parsers and autocommit. [Budget connections](https://node-postgres.com/guides/pool-sizing) across app instances and workers. On [Neon](https://neon.com/docs/connect/connection-pooling), pooled connections can change database sessions between transactions. This queue uses schema-qualified tables. Keep database credentials, tables and results private.

Check existing Proxy or middleware rules for all three paths. Preserve the URL and unread body. Avoid login redirects, cached responses or HTML error pages. Always authorize inside the route.

#### Supabase Auth

Alice saves November’s report and loses the reply. Bob signs in on the same laptop. Even if you give Bob permission to run reports, checking Alice’s ID from his account should return 404. Try it from the examples checkout with simulated Supabase users and an in-memory SQLite table.

```sh
node --test examples/next-postgres/supabase/report-access.test.mjs
```

For a fresh local [with-supabase starter](https://github.com/vercel/next.js/tree/217d3f3687a4137794e0b8e67ba0c5ac536ad9b3/examples/with-supabase), follow [the fitted route setup](#add-one-app-router-route). Use [report-access.ts](supabase/report-access.ts) as `lib/report-access.ts` in place of the generic snippet. Keep the starter’s `lib/supabase/server.ts` and cookie handling.

Use a clean Bash or Zsh terminal at the app root, with [local PostgreSQL 17](../postgres-worker/README.md#run-one-report-locally). Set `REPORT_USER_ID` privately to the signed-in test user’s lowercase UUID. For hidden input, turn off shell tracing and run `IFS= read -rs REPORT_USER_ID` on its own line, paste the UUID and press Return.

**Already loaded sample orders?** Skip creation. If a request might exist, [check the original report](#check-an-existing-report-in-your-app). Otherwise [check the demo owner](#check-the-demo-owner).

For a fresh demo, keep your existing Supabase Postgres database untouched. Run this once on local PostgreSQL in place of the CLI’s database setup. The seed reads the UUID from a connection setting. The SQL files stay unchanged.

```sh
(
  set +x
  set -o pipefail
  unset PGHOSTADDR PGSERVICE
  export LC_ALL=C PGHOST=127.0.0.1 PGDATABASE=primitive_worker_demo
  uuid='^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
  [[ ${REPORT_USER_ID-} =~ $uuid ]] || { echo 'Expected a lowercase test UUID' >&2; exit 1; }
  cd postgres-worker/server || exit 1
  [[ -r schema.sql && $(grep -Fc "'demo-alice'" demo-orders.sql) == 7 ]] || {
    echo 'Expected the original orders demo files' >&2; exit 1
  }
  createdb --encoding=UTF8 --template=template0 "$PGDATABASE" &&
  psql -X -v ON_ERROR_STOP=1 -f schema.sql &&
  sed "s/'demo-alice'/current_setting('demo.report_owner')::uuid::text/g" demo-orders.sql |
    PGOPTIONS="-c demo.report_owner=$REPORT_USER_ID" psql -X -v ON_ERROR_STOP=1 -f -
)
```

Stop on any error, including an existing database. Expect `INSERT 0 10` and `COMMIT`.

##### Check the demo owner

The route saves the UUID verified by Supabase Auth. The worker has no browser session. It reads orders through `pg` using the [saved owner](../postgres-worker/report.mts). With the standard seed it can succeed with **0 checked**. Changing the seed later won’t recalculate a saved result.

Before the first save, leave the app and worker stopped. In the same terminal, check the disposable local database with the test UUID still set. This reads the queue and November orders without saving or claiming a job.

```sh
(
  set +x
  unset PGHOSTADDR PGSERVICE
  export LC_ALL=C PGHOST=127.0.0.1 PGDATABASE=primitive_worker_demo
  uuid='^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
  [[ ${REPORT_USER_ID-} =~ $uuid ]] || { echo 'Expected a lowercase test UUID' >&2; exit 1; }
  check=$(PGOPTIONS="-c demo.report_owner=$REPORT_USER_ID" psql -XAt -v ON_ERROR_STOP=1 <<'SQL'
SELECT CASE
  WHEN EXISTS (SELECT 1 FROM primitive_reports.jobs) THEN 'used'
  WHEN count(*) FILTER (WHERE owner = 'demo-alice') > 0 THEN 'standard-seed'
  WHEN count(*) FILTER (WHERE owner = current_setting('demo.report_owner')) = 5 THEN 'ready'
  ELSE 'check-owner'
END
FROM primitive_reports.demo_orders
WHERE ordered_on >= '2026-11-01' AND ordered_on < '2026-12-01';
SQL
  ) || exit 1
  echo "$check"
  [[ $check = ready ]]
)
```

- `used` means the queue has a request. Stop. Check the original in [the app](#check-an-existing-report-in-your-app) if you saved it there. For a terminal submission, use only `node demo.mjs confirm` in the original worker. Never submit again to check.
- `standard-seed` means the plain orders were loaded. Keep that database intact. For a separate new trial, use a fresh local PostgreSQL server on another `PGPORT` and follow the UUID seed above.
- On `check-owner` or any error, stop. Check the test user, local database, port and PostgreSQL role privately.

Only `ready` exits 0. It means the queue was empty and the test UUID matched five November orders. For this fresh demo, run `export REPORT_USER_ID` and start the development app at `http://localhost:3000` in that terminal. [Skip ahead to the panel](#try-the-panel). Keep the UUID out of the panel. After the hidden reply, sign back in as the original user and choose **Check report**.

For the worker step only, use a second terminal with the same local PostgreSQL user and port. Run `export PGHOST=127.0.0.1 PGDATABASE=primitive_worker_demo` there before `node demo.mjs work`. Use **Check report** for `next-november` under your UUID. The CLI’s `confirm` checks `november` under `demo-alice`.

Keep private data behind your existing access checks and row-level policies. This single-user demo refuses production requests.

## Lose the reply on purpose

For `/api/reports`, replace the `/reports` prefix throughout this exercise, including confirmation and status reads.

Using the [Supabase Auth adapter](#supabase-auth)? Follow its database steps and skip to [the panel](#try-the-panel).

Follow [the local database setup](../postgres-worker/README.md#set-up-the-local-database) in `postgres-worker/server` through `demo-orders.sql` only. It loads ten synthetic orders, five for `demo-alice` in November. **Stop after loading the orders.** Skip the standalone `submit`, `confirm` and `status` commands. They use the ID `november`. If you submit both, the worker can finish `november` while the app still shows `next-november` as pending. Save and check in the app.

Point the test app at that disposable database. Use a signed-in test account whose owner matches the synthetic `demo-alice` rows. If necessary, adapt the sample rows before loading them. Keep the real permission check. Leave the worker stopped.

### Try the panel

For `--fit-app`, keep the files at the destinations printed by setup. For a grouped page, keep the panel and client in place. For other manual npm setups, use the two remaining templates from the table above. For shadcn or the ZIP, copy [client.ts](client.ts) to `lib/order-report.ts` and [NovemberReport.tsx](NovemberReport.tsx) to `app/NovemberReport.tsx`. The panel opens on **Check report**. Only the fresh demo below offers a new save.

Use `<NovemberReport viewKey={viewKey} />` on a signed-in page outside the handler’s subtree. Get `viewKey` from your app’s live access state. Use a non-secret string that changes with the session, account or membership. Pass `null` while checking access, on sign-out or when permission is lost. The key only resets the UI. The route authorizes every request.

1. **Save once.** On an empty demo queue, render `<NovemberReport viewKey={viewKey} demoStartFor="demo-alice-view" />` on a test page. Replace the literal with the test user’s exact view key. Never bind `demoStartFor` to the current viewer. Tick the box and click **Start report**. Wait for **Check report** to become available again. The panel hides a successful reply to `POST /reports`. If you see a rejection, stop. Either action closes the offer.
2. **Recover.** Leave the page. Return as the same user to the ordinary panel without `demoStartFor`. Click **Check report**. If you reload the test page, leave the box unchecked. Each check posts the original ID and month to `/reports/requests/confirm` and only reads. Expect **Pending** (HTTP 202, `Location: /reports/next-november`). Another allowed month gives `conflict`.
3. With only this job waiting, run `node demo.mjs work` once in `postgres-worker/server/`. Wait at least the `Retry-After` interval (two seconds here) before checking again. Expect **5 checked, 2 to review**.

On a shared queue, another account can have the same report ID. A worker can finish that report while yours is still pending. Confirm yours from the original account.

In your app, keep the approved ID and month on the server **before sending**. Restore them for the authorized account and offer only **Check report** on return. Never start work in a render or effect. A second `saveOnce()` on the same handle rejects. A new handle has no memory of earlier clicks.

Remount for a different ID or month. If you add an `AbortSignal`, discard late replies and leave Start hidden. A cancelled save can still commit. The Next.js builds below used the earlier button. Test this panel with your app’s session changes.

Stop on `failed`, `conflict` or `rejected`. Check access and [confirm again](../postgres-worker/route.md#try-an-interrupted-request) later for `unknown` or `missing`. After confirming the input, you can also read `GET /reports/next-november` as the same user.

To simulate a dropped response after saving, run `node --test examples/next-postgres/client.test.mjs` from the examples checkout. It uses the real handler and an in-memory stand-in for PostgreSQL. No install or database is needed.

For real data, run [a separate Node worker](../postgres-service/README.md) with its own pool. Keep the calculation read-only. A retry can see newer rows. Neither Next.js nor PostgreSQL starts the worker for you.

## Check an existing report in your app

Keep the [route and client](#add-one-app-router-route). Copy [SavedOrderReport.tsx](SavedOrderReport.tsx) to `app/SavedOrderReport.tsx` and import its named export `SavedOrderReport`. It uses `lib/order-report.ts` and works without the November demo. On a signed-in page outside the handler’s subtree, pass the original ID and month saved by your server for this account.

```tsx
<SavedOrderReport viewKey={viewKey} id={saved.id} month={saved.month} />
```

Use a live, non-secret `viewKey` that changes with the session, account or membership. Pass `null` while access is uncertain or revoked. Keep authorization in the route. **Check report** only confirms the saved request. It never starts work or polls. Totals are in cents. The response carries no currency code.

Want a live update? [Watch a pending report for up to one minute](watch/README.md) and keep **Check report** available if the watch ends first.

### Find a report after an app restart

If the app kept the ID and month, [check that pair](#check-an-existing-report-in-your-app). If the customer remembers only the month, look for a committed request on the same PostgreSQL primary.

Take both files from one examples checkout. The generator omits them. Copy [find-order-report.ts](find-order-report.ts) beside `lib/report-access.ts` and [SavedOrderReport.tsx](SavedOrderReport.tsx) into `app/`. If you use `src/`, both directories go there. Keep this read private and uncached. The signed-in user must have access to all monthly reports under that owner key.

In your signed-in `app/page.tsx`, render `<ReportForMonth month={month} viewKey={viewKey} />` for the selected month. Add this Server Component in the same file. Adjust both imports if you nest the page.

```tsx
import { findOrderReport } from "../lib/find-order-report";
import { SavedOrderReport } from "./SavedOrderReport";

async function ReportForMonth({ month, viewKey }: { month: string; viewKey: string | null }) {
  if (!viewKey?.trim()) return null;
  const saved = await findOrderReport(month);
  if (saved.match === "denied" || saved.match === "invalid") return null;
  if (saved.match === "unknown") return <p>Lookup unavailable. Check again later without starting a report.</p>;
  if (saved.match === "multiple") return <p>Several reports match. Open the original receipt or ask support to find it.</p>;
  if (saved.match !== "one") return <p>No saved match yet. Confirm the account and month before checking again.</p>;
  return <>
    <p>Found report {saved.id} for {saved.month}. Check it if the ID matches your request.</p>
    <SavedOrderReport viewKey={viewKey} id={saved.id} month={saved.month} />
  </>;
}
```

Clear the view on an account switch and reload it for the new session. One match can be an earlier request. For multiple matches, restore the ID and month from the original approval in your app. If you can't identify it, stop. Only **Check report** confirms the input and reads the status.

**Never retry Start based on this lookup.** A save can still be in flight. Keep the original approval, ID and month before sending.

To try it with the [November demo](#try-the-panel), leave the worker stopped after the save. Restart only the test app against the same database. Sign back in and open November 2026. Expect `next-november`, then **Pending** after **Check report**.

From the examples checkout, run `node --test examples/next-postgres/find-order-report.test.mjs` to reopen the database with fresh client and route modules. The test uses SQLite for storage and simulates sign-in and network delivery.

## Run a 15-minute report from Next.js

Use this variant only when you can **freeze orders, payments and refunds for every account** in a month, including late arrivals. Each page reads a new snapshot. A date in the past or a disabled button can't guarantee that the data is final. For orders that can still change, keep the single-query example above well under five minutes.

**Fresh trial only.** If the worker or queue has been used, or you’re unsure, stop. Keep the original files and database and [check the original request](#check-an-existing-report-in-your-app). Use [one examples checkout](https://github.com/primitivesystemsdev/examples/tree/c8d3e55543e023c71a1035891998c3364999594a/examples) for either path below.

**Fitted with First Worker 0.73.0.** For a new worker, follow [the route plan and approved setup](#add-one-app-router-route) through the two offline tests only. If you just did that, keep the untouched `postgres-worker/`. Don’t run setup again. Before connecting a database, compare the files from your app package root in Bash or Zsh.

```sh
(
  set -e
  examples="/absolute/path/to/checkout/examples"
  cmp postgres-worker/check-job-input.mjs "$examples/check-job-input.mjs"
  for file in demo.mjs input.mjs queue.mjs report.mts route.mjs schema.sql demo-orders.sql; do
    cmp "postgres-worker/server/$file" "$examples/postgres-worker/$file"
  done
  test ! -e postgres-worker/server/month.mjs
  test ! -L postgres-worker/server/month.mjs
  printf '%s\n' 'Files match the checkout.'
)
```

Stop unless you see **Files match the checkout.** This can’t prove the worker is unused. [Connect access](#connect-report-access) and copy the fitted templates only to the free paths printed by setup. Keep the generated imports and report path, including `/api/reports` if `/reports` is a page.

**From the checkout instead.** Keep the [app dependencies](#add-one-app-router-route) and skip the installers. Create a new `postgres-worker/` directory at the root of your app. Copy [check-job-input.mjs](../check-job-input.mjs) into it and [the worker folder](../postgres-worker/) into it as `server/`. Connect the route and the [November button](#lose-the-reply-on-purpose) as above.

Use a new local database named `primitive_worker_demo`. If that name is taken, use a fresh local PostgreSQL cluster. Point the app and both terminals at the same primary. Leave the app and worker stopped through step 2.

1. From `postgres-worker/server/`, follow [the local database setup](../postgres-worker/README.md#set-up-the-local-database) through `demo-orders.sql` only. Keep those rows fixed. In `psql`, limit all writers to the queue’s exact encoding for November.

   ```sql
   ALTER TABLE primitive_reports.jobs ADD CONSTRAINT frozen_month
     CHECK (input COLLATE "C" IN ('{"month":"2026-11"}'));
   ```

2. In `server/` rename `input.mjs` to `month.mjs`. Keep `input.d.mts`. Copy [closed-input.mjs](closed-input.mjs) there as `input.mjs`. It starts with no allowed months. Uncomment `"2026-11",` for this trial. Both the route and worker use this file. A December save or confirmation now returns 400 before reaching the database. Confirmations for allowed months still check the original input.
3. Build and start the Next.js app with the new validator. Skip database setup in the [button exercise](#lose-the-reply-on-purpose). Save once from the app and confirm `next-november` as the same owner, even after a lost reply. Only if that request is `pending` and alone in the queue, run `node demo.mjs work-closed-month` once in `server/`. Wait two seconds and use **Check report** again. Expect **5 checked, 2 to review**. Never run the default worker on this queue.

For ongoing pickup, configure [the service with `--closed-month`](../postgres-service/SERVICE.md#run-a-long-report-on-a-closed-month) with at least two pool connections and bounded timeouts. Leave time to save within 30 minutes. The result must fit in 64 KiB.

To add a month, freeze its rows first. Keep earlier months enabled so users can still check saved requests. Extend the database constraint and deploy every worker with the new list before allowing new requests. **Rebuild and redeploy Next.js after each change to the list.** A process restart alone loads the old compiled validator.

The constraint checks requests. It can’t freeze the source data or control which worker polls the queue. Limit inserts to the authenticated app and worker updates to queue state. Test the constraint in a disposable database first.

## What we tested

For the closed month, we built the route and button with Turbopack and webpack in Next.js 16.5.2. Both builds rejected December before a database call. After enabling November, the old build still rejected it until we rebuilt. The [offline test](client.test.mjs) covers a lost reply and pickup across two pages of synthetic orders.

We separately ran the client, Fetch handler and worker with PostgreSQL 17 on Node 24 and 26. The constraint rejected three invalid writes. After a lost 202, another process confirmed the request. One attempt checked five orders and found two exceptions. The other account couldn’t read the result.

For the default example, we built the route with Turbopack and webpack in Next.js 16.5.2. On both Node 24 and 26 the compiled Turbopack route handled 35 in-process requests against PostgreSQL 17. Two synthetic accounts used the same ID and got separate results. After one save lost its reply, confirmation found the original job.

We also ran the client over local HTTP against the built route with a simulated database. After one lost reply, we confirmed the original request and checked that a different month returned 409 and a second account saw 404. A separate client test used real PostgreSQL across two database restarts.

These checks used test accounts. Try the button in your own browser and verify sign-in, origin checks and database access before letting customers use the route.
