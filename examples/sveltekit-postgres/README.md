# Run an order report after a SvelteKit request ends

Save a November report, discard the reply and recover the result after a
separate Node process checks five orders. The route returns 202 once
PostgreSQL has the request. You run the worker. Keep your existing queue if
it already does this.

**Already tried saving?** Keep the same route, database, account, request ID
and input. Skip setup and [confirm the original request](#confirm-the-original-request).

## Check the app first

Use a local TypeScript app with sign-in, SvelteKit 3.7.0, a Node server
runtime and no base path. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x.
Start in the checkout or extracted folder containing `examples/` in Bash
or Zsh on macOS or Linux. Set `app` to the package containing `src/routes`.

```sh
kit="$(pwd -P)/examples"
app="/absolute/path/to/your-app"
node --test "$kit/sveltekit-postgres/endpoint.test.mts" "$kit/sveltekit-postgres/plan-route.test.mjs" &&
(cd "$app" && node "$kit/sveltekit-postgres/plan-route.mjs")
```

These checks need no database or install. The planner checks names and
configuration markers without loading your app or writing files.

- `CANDIDATE_REPORTS` — use `reports` below.
- `CANDIDATE_API_REPORTS` — keep the existing page. Set `mount=api/reports`
  and follow the three changes under [Add the route](#add-the-route).
- Any refusal or error — stop. Check for a partial install or an existing
  report before changing anything.

Check hooks, redirects, proxies and service workers yourself. The chosen URL
must reach the endpoint without a trailing slash. Stop if an existing action,
page or endpoint already saves this report.

## Copy into the app

In the same shell, adjust `mount` to match the plan. This creates a new
worker folder and route. Stop on any error and inspect partial copies.

```sh
mount=reports
(
  set -eC
  cd "$app"
  case "$mount" in reports|api/reports) ;; *) exit 1 ;; esac
  for dest in postgres-worker "src/routes/$mount" src/lib/server/report-{access,endpoint}.ts; do
    if test -e "$dest" || test -L "$dest"; then echo "Stop: $dest exists"; exit 1; fi
  done
  mkdir postgres-worker postgres-worker/server
  cp "$kit/check-job-input.mjs" postgres-worker/
  for file in demo.mjs demo-orders.sql schema.sql queue.mjs queue.d.mts report.mts input.mjs input.d.mts route.mjs route.d.mts; do
    cp "$kit/postgres-worker/$file" postgres-worker/server/
  done
  mkdir -p src/lib/server
  if test "$mount" = api/reports; then mkdir -p src/routes/api; fi
  mkdir "src/routes/$mount" "src/routes/$mount/[...path]"
  cat "$kit/sveltekit-postgres/endpoint.ts" > src/lib/server/report-endpoint.ts
)
```

Run the remaining shell commands from the **app root** (`cd "$app"`).
If the app lacks `pg` or its types, add the missing dependency with your
package manager. For an npm app missing both, run

```sh
npm install --ignore-scripts --save-exact pg@8.23.1 &&
npm install --ignore-scripts --save-dev @types/pg
```

## Set up the disposable database

Use a clean shell and a local PostgreSQL 17 server with `createdb` and
`psql`. Choose its socket directory (`/tmp` is common on macOS,
`/var/run/postgresql` on Linux) or `127.0.0.1`. Set `PGUSER` and `PGPORT`
if needed. Stop if the database exists. Use synthetic data only.

```sh
export PGHOST=/tmp PGDATABASE=primitive_worker_demo
createdb --encoding=UTF8 --template=template0 "$PGDATABASE" &&
psql -X -v ON_ERROR_STOP=1 -f postgres-worker/server/schema.sql &&
psql -X -v ON_ERROR_STOP=1 -f postgres-worker/server/demo-orders.sql
```

Start the app and worker with the same local host, port, database and user.
Keep the app’s session store separate. If it also uses `PG*`, isolate the
report pool settings before proceeding. **Do not run `demo.mjs submit`.**
Its submit, confirm and status commands use ID `november`. The route trial
uses `first-report`.

## Add the route

Create two new files below. Never replace an existing file. In
`src/lib/server/report-access.ts`, replace the auth imports with your
real session and permission checks. Grant only one dedicated local test user
permission to **both save and read** reports for `demo-alice`.

```ts
import type { RequestEvent } from "@sveltejs/kit";
import { Pool } from "pg";
import { currentUser, canUseReports } from "./auth";

// Match demo.mjs. A missing setting must not select a different queue.
const { PGHOST: host = "", PGDATABASE: database = "" } = process.env;
const localDemo = database === "primitive_worker_demo" &&
  (host.startsWith("/") || host === "127.0.0.1" || host === "::1");
export const pool = new Pool({ host, database, max: 2, connectionTimeoutMillis: 5000 });
pool.on("error", () => console.error("An idle report connection closed."));
export const reportOrigin = "http://localhost:5173";

export async function authorizedReportOwner(event: RequestEvent) {
  const user = await currentUser(event);
  if (!user || !(await canUseReports(user, "demo-alice"))) return null;
  if (!localDemo) throw new Error("Check the local report database settings.");
  return "demo-alice";
}
```

Check access on every request without consuming the body. For real orders,
derive the permitted owner from the session and your account permissions.
Never take it from the browser. Set `reportOrigin` to the exact browser
origin without a trailing slash. POSTs with a missing or different origin
get 403. Missing access gets 401. A thrown check, including a redirect,
returns 503. For an authorized user, a missing or invalid `PGHOST` or
`PGDATABASE` also returns 503 before accessing the report queue.

Create `src/routes/reports/[...path]/+server.ts` in the new folder.

```ts
import { authorizedReportOwner, pool, reportOrigin } from "../../../lib/server/report-access";
import { createReportEndpoint } from "../../../lib/server/report-endpoint";
import { handleReportRequest } from "../../../../postgres-worker/server/route.mjs";
import type { RequestEvent } from "./$types";

const reports = createReportEndpoint<RequestEvent>({
  origin: reportOrigin,
  authorize: authorizedReportOwner,
  handle: (request, owner) => handleReportRequest(request, owner, pool),
});

export { reports as GET, reports as POST };
```

For **`api/reports` only**, use `src/routes/api/reports/[...path]/+server.ts`.
Add one more `../` to all three relative module imports above, pass
`"/api/reports"` as the fourth argument of `handleReportRequest` and use
`/api/reports` instead of `/reports` in every browser request below.

## Save once

Start the app from the configured shell and sign in as the test user. In
the browser console on the app’s own page, run this **once** for a new
trial. Ignore the response, then reload the page.

```js
void await fetch("/reports", {
  method: "POST", headers: { "content-type": "application/json" },
  body: '{"id":"first-report","input":{"month":"2026-11"}}',
});
```

## Confirm the original request

As the same user, send the original body to the check endpoint. It compares
the input without saving anything. For a different request, use its original
path, ID and input.

```js
{
  const r = await fetch("/reports/requests/confirm", {
    method: "POST", headers: { "content-type": "application/json" },
    body: '{"id":"first-report","input":{"month":"2026-11"}}',
  });
  console.log(r.status, r.headers.get("location"), await r.json());
}
```

Expect 202, `/reports/first-report` and `{ status: "pending" }` on a fresh trial.

- **200** — read `succeeded` or `failed`. Stop here.
- **404** — check the account and database. A save may still be in flight.
  Wait and confirm again. **409** means different input. Stop.
- **503 or lost reply** — the save may have committed. Confirm again later.
  For any other refusal, resolve it before checking again.

Only for a confirmed pending trial, run one worker pass in a separate terminal
at the app root with the same `PG*` settings. It claims the oldest available
job in the queue, regardless of ID.

```sh
node postgres-worker/server/demo.mjs work
```

After `Retry-After` (two seconds), read the confirmed URL in the browser,
even if the worker’s terminal closed.

```js
console.log(await (await fetch("/reports/first-report")).json());
```

Expect `succeeded` with `result.ordersChecked` of 5, two exceptions,
`overpaidCents` of 2599 and `underpaidCents` of 2500.

If `first-report` stays `pending` even when the worker says `idle`, compare
the app and worker host, port and database. In `psql` on the original
disposable `primitive_worker_demo` only, check the confirmed test request.
Never use real customer data, edit the row or submit again.

```sql
SELECT status, attempts, lease_until, clock_timestamp() AS db_now
FROM primitive_reports.jobs
WHERE owner = 'demo-alice' AND id = 'first-report';
```

No row or a different status? [Confirm in the original app](#confirm-the-original-request)
as the same test user. Keep the database that accepted the save.

For a `pending` row, zero attempts means no worker has claimed it.
If `lease_until` is later than `db_now`, wait and check again. The lease
can last five minutes even if the worker stopped. After expiry, a worker
can reclaim the report or mark an expired third attempt `failed`.
If `attempts` is positive but the lease is empty, a pass failed.
Check the calculation before another worker pass.

**Optional screen.** After finishing this trial on `/reports`, try the
[November page](client-view.md). It saves a separate request named
`november`. It cannot check `first-report`. If you may have saved
`november` before, choose **Check without saving** first.
