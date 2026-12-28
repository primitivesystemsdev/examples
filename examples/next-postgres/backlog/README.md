# Which support tickets still need a first reply?

Four support tickets need a first reply. Your teammate answers one while the report waits. The next shift should see three. A Next.js Route Handler saves the request, then a PostgreSQL worker reads the rows at pickup.

**Already tried Start?** Keep the original worker, database, account, report ID and cutoff. [Use GET](#check-the-request). Changing the query or its export selects a different queue.

## Prepare the query

Use Next.js 16 App Router with a root `app/`, Node 24.24+ on 24.x or 26.15.1+ on 26.x, npm 11 and PostgreSQL 17. In a trusted app with no `postgres-worker/`, save [backlog.mts](backlog.mts) at the root. Map `public.support_tickets` to your table or use the [sample tickets](#try-the-shift-change). Each ticket has an `owner`, an `opened_on` date, a `priority` and nullable `first_reply_on` and `closed_on` dates.

Keep the owner filter. Allow under 120 seconds for the SELECT and under 150 seconds for the read transaction. The cutoff is exclusive. A ticket answered before pickup drops out of the report. The query formats the date in SQL because `pg` returns a JavaScript `Date` for a raw date and the queue accepts only plain JSON. The integer casts assume at most 2,147,483,647 tickets per count.

After reviewing the code, generate a worker once. Setup can download a package. The module check imports your code.

```sh
test ! -e postgres-worker && test ! -L postgres-worker &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.57.0 --init --postgres --report './backlog.mts#buildReport' &&
  node postgres-worker/server/report.mjs
```

Stop unless you see `loaded` and the schema in `postgres-worker/server/job.json`. Review the generated files. Install the worker's pinned driver with `npm install --prefix ./postgres-worker --ignore-scripts --no-audit --no-fund`. Follow [Use your own tables](../../postgres-report/README.md#use-your-own-tables) for the migration and dedicated worker pool. The Next.js app needs its own `pg` dependency and `@types/pg` for development.

## Connect the route

Copy [handler.ts](handler.ts) to `lib/backlog-route.ts`. Replace its first line to use the generated queue.

```ts
import { confirm, submit, type QueryPool } from "../postgres-worker/server/queue.mjs";
```

Export these from your server-only `lib/support.ts`.

- `pool` is the app's separate `pg.Pool` with autocommit against the same primary.
- `appOrigin` is the exact trusted origin, such as `https://support.example`.
- `approvedBacklog(id, action)` checks the current session, account membership and access to all counts each time. For `"start"`, also require permission to run the report. Resolve to `null` on denial or `{ owner, id, before }` with the signed-in owner and the saved approval.

Keep `before` as text. For a PostgreSQL date use `to_char(cutoff, 'YYYY-MM-DD') AS before`.

Before the first click, persist a unique ID per approved report within the account and a fixed cutoff like `2026-05-20`. IDs must match `^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$`. Add `app/api/backlog/[id]/route.ts`.

```ts
import { backlogRoute } from "../../../../lib/backlog-route";
import { appOrigin, approvedBacklog, pool } from "../../../../lib/support";

export const runtime = "nodejs";
const report = backlogRoute(pool, appOrigin, approvedBacklog);
export { report as GET, report as POST };
```

## Check the request

On the signed-in page, set `const url = "/api/backlog/" + encodeURIComponent(id)`. Keep your normal rate limits.

1. Only on an explicit Start click, call `fetch(url, { method: "POST" })`. A confirmed pending save returns 202.
2. On return or after a lost reply, call `fetch(url, { cache: "no-store" })`. GET checks the original input without saving again. For `missing`, `pending` or `unknown`, check again later. For `denied`, `failed` or `conflict`, stop and inspect access and the original request.
3. With one pending request in a private trial and no worker running, run `node postgres-worker/server/service.mjs --once` from the app root. GET again. A completed report can look like `{"status":"succeeded","waiting":3,"urgent":2,"oldest":"2026-05-03"}`. With no matches both counts are zero and `oldest` is null.

## Try the shift change

Use a new, disposable PostgreSQL 17 database. [Load eight synthetic tickets](tickets.sql) before starting the report. Give the worker read access to the ticket table. Keep the worker stopped. In your test app, approve `review-05` with cutoff `2026-05-20` for the signed-in test account `violet`. Use the route above with that account.

1. Start once. Close the tab. Open a new tab and use GET for the same ID. Expect `pending`.
2. In the disposable database, mark ticket 4 answered before the worker starts.

   ```sql
   UPDATE public.support_tickets SET first_reply_on = '2026-05-21'
   WHERE owner = 'violet' AND ticket = 4;
   ```

3. Run the worker once. Check again. You should see three waiting, two urgent, oldest May 3. The ticket opened on the cutoff stays out.

We tested a dropped save reply with PostgreSQL 17.12 and Node 24. The insert committed, POST returned 503 and GET found the pending request. Two other test accounts used the same ID with separate approvals. One had a single urgent ticket, the other had none. The worker picked up each request once in this test. A failed attempt can retry.

From the examples checkout, run `node --test examples/next-postgres/backlog/backlog.test.mjs`. The tests use synthetic tickets and a simulated queue connection.
