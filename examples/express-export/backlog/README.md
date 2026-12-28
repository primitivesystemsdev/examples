# Check a support backlog after an Express request ends

How many tickets still need a first reply? If the query takes 90 seconds, let Express save the request and return 202. A separate Node process counts tickets in PostgreSQL at pickup, so a reply sent in the meantime changes the count.

**Already clicked Start?** Keep the original worker, database, signed-in account, report ID and cutoff. [Check with GET](#check-the-same-report). A timeout or 503 can hide a successful save.

Use this path for live tables on one PostgreSQL primary. Keep a queue that already works. For a CSV export on persistent local disk, see the [SQLite example](../README.md).

## Try the router offline

With Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11, run the test from the root of a fresh examples checkout.

```sh
cd ./examples/express-export &&
npm ci --ignore-scripts --no-audit --no-fund &&
node --test backlog/express.test.mjs
```

After installation the tests run offline. Express 5.3.0 listens on a temporary loopback port. A simulated database saves the request, the HTTP connection drops and GET recovers the report.

## Add a report to your app

Start in your own Express 5 app root with ES modules, PostgreSQL 17 and no `postgres-worker/`. Save [backlog.mts](../../next-postgres/backlog/backlog.mts) here. The [sample table](../../next-postgres/backlog/tickets.sql) is for a fresh disposable database only. Adapt the read-only query before setup. Keep the owner filter. Each attempt reads a new snapshot. Stay under 120 seconds per statement and 150 seconds per read transaction. Return at most 64 KiB of plain JSON.

After review, generate the worker once. Setup can download the CLI. Changing the module or export selects a different queue.

```sh
test ! -e postgres-worker && test ! -L postgres-worker &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.57.0 --init --postgres --report './backlog.mts#buildReport'
```

Stop on failure. Review the generated files, then run `node postgres-worker/server/report.mjs`. It imports the module. Expect `loaded` and the schema in `postgres-worker/server/job.json`.

Copy [express.mjs](express.mjs) and [handler.ts](../../next-postgres/backlog/handler.ts) into `reports/` at the app root. Node runs both files directly. Replace the first import in each file.

```js
// reports/express.mjs
import { backlogRoute } from "./handler.ts";
```

```ts
// reports/handler.ts
import { confirm, submit, type QueryPool } from "../postgres-worker/server/queue.mjs";
```

Copy [express.test.mjs](express.test.mjs) beside them. Run `node --test reports/express.test.mjs` to check the imports and recovery before connecting a database.

## Mount the router

Install the worker driver with `npm install --prefix ./postgres-worker --ignore-scripts --no-audit --no-fund`. Follow [Use your own tables](../../postgres-report/README.md#use-your-own-tables) for migration and the dedicated worker pool. Express needs its own `pg.Pool` with autocommit and default parsers on the same primary.

Reserve `/reports/:id`. POST requires an exact Origin match. Set `appOrigin` from trusted configuration, such as `https://support.example`. Keep session middleware, CSRF checks and rate limits.

```js
import { backlogRouter } from "./reports/express.mjs";

async function authorize(req, id, action) {
  const viewer = await supportAccess(req);
  if (!viewer?.canReadBacklog || (action === "start" && !viewer.canStart)) return null;
  const report = await approvedReport(viewer, id);
  if (!report || report.owner !== viewer.owner) return null;
  return { owner: viewer.owner, id: report.id, before: report.before };
}

app.use("/reports", backlogRouter(pool, appOrigin, authorize));
```

Implement `supportAccess` to check the current session, account membership and permission to see all counts on every call. `approvedReport` looks up this viewer's saved approval or returns null. Before the first click, save a unique ID per report within the account and an exclusive cutoff like `2026-05-20`. Keep both fixed, with the date as text. IDs must match `^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$`.

## Check the same report

On the signed-in page set `const url = "/reports/" + encodeURIComponent(id)`. After any Start attempt, use **GET only**. Call `fetch(url, { cache: "no-store" })` to check the saved cutoff without submitting again.

- For `pending`, `unknown` or `missing`, check again later.
- For `denied`, `failed` or `conflict`, stop and check access and the original request.
- Only `succeeded` supplies `waiting`, `urgent` and `oldest`.

## Try a new report

For a disposable trial, follow the [shift change](../../next-postgres/backlog/README.md#try-the-shift-change) with this Express route. Load the sample tickets first and approve `review-05` for `violet` with cutoff `2026-05-20`.

1. On an explicit Start click, call `fetch(url, { method: "POST" })`. A confirmed pending save returns 202. Close the tab and use GET on return.
2. While the worker is stopped, use the linked SQL to mark ticket 4 answered.
3. With just that request pending, run `node postgres-worker/server/service.mjs --once` from the app root. GET again. Account `violet` should see three waiting, two urgent and May 3 as the oldest date.

For continuous pickup, supervise `node postgres-worker/server/service.mjs` separately.
