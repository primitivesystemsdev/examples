# Return 202 from Next.js and run a report against live PostgreSQL rows

A month-end report takes 90 seconds. Save the request in PostgreSQL, return 202 and let a separate worker read the orders. The app and worker need the same database primary. They can run on different machines without a shared disk.

## Add one App Router route

Use an existing Next.js 16 TypeScript app with a root `app/` directory and the Node.js runtime (24.24+ on 24.x or 26.15.1+ on 26.x). Reserve the whole `/reports` subtree. This [optional catch-all](https://nextjs.org/docs/app/api-reference/file-conventions/dynamic-routes#optional-catch-all-segments) assumes no base path, rewrites or trailing slash. Stop if a page or route already owns that URL.

1. Put the [PostgreSQL worker](../postgres-worker/README.md) at the app root using [shadcn](../../docs/shadcn.md#add-a-postgresql-worker) or the [verified ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/postgres-worker-df54511d). Keep `check-job-input.mjs` one level above `server/route.mjs`. The app needs `pg` at runtime and `@types/pg` for development (tested with 8.23.1 for both).
2. Copy [route.ts](route.ts) to `app/reports/[[...path]]/route.ts`. Keep the original request intact. The handler checks the bytes for size, duplicate keys and the requested month.
3. Connect your existing database and [authorization checks](https://nextjs.org/docs/app/guides/authentication#route-handlers) in `lib/report-access.ts`. Adapt the two module names to your app.

```ts
import "server-only";
export { pool } from "./db";
export { authorizedReportOwner } from "./permissions";
export const reportOrigin = process.env.REPORT_ORIGIN;
```

- `authorizedReportOwner(): Promise<string | null>` checks the current session and permission to request and read order reports on **every** call. Return the stable owner key used by your orders query, scoped to the account and user, or `null` for 401. Never accept an owner from the browser. Let an unavailable session service throw.
- Set `REPORT_ORIGIN` in trusted server configuration to the exact public origin without a trailing slash, such as `http://localhost:3000` for local development. Never derive it from the Host header. Both POSTs reject a missing, null or different Origin with 403. Keep your CSRF checks and rate limits.
- Reuse a server-side `pg.Pool` with default parsers and autocommit. [Budget connections](https://node-postgres.com/guides/pool-sizing) across app instances and workers. On [Neon](https://neon.com/docs/connect/connection-pooling), pooled connections can change database sessions between transactions. This queue uses schema-qualified tables. Keep database credentials, tables and results private.

Check existing Proxy or middleware rules for all three paths. Preserve the URL and unread body. Avoid login redirects, cached responses or HTML error pages. Always authorize inside the route.

## Lose the reply on purpose

Follow [the local database setup](../postgres-worker/README.md#set-up-the-local-database) in `postgres-worker/server`. Point the test app at that disposable database. Use a signed-in test account whose owner matches the synthetic `demo-alice` rows. If necessary, adapt the sample rows before loading them. Keep the real permission check. Leave the worker stopped.

In a same-origin browser event handler, submit once and ignore the response. Keep the original ID and input.

```js
const body = JSON.stringify({ id: "next-november", input: { month: "2026-11" } });
const post = (url) => fetch(url, {
  method: "POST", headers: { "Content-Type": "application/json" }, body,
});
await post("/reports");
```

1. Call `await post("/reports/requests/confirm")` with the original body after a lost reply. Expect 202, `pending` and `Location: /reports/next-november`. Confirmation only reads. Changing the month returns 409.
2. With only this job waiting, run `node demo.mjs work` once from the database setup directory in the same shell.
3. Call `await fetch("/reports/next-november", { cache: "no-store" })` as the same user. Expect 200 with `succeeded`, five orders checked and two exceptions. Another owner without that ID gets 404.

While pending, wait at least the `Retry-After` interval in seconds before the next GET. Stop on 200 even for `failed`. A 503 leaves the outcome unknown. After a lost reply, [confirm the original request](../postgres-worker/route.md#try-an-interrupted-request) before considering another save.

For real data, run [a separate Node worker](../postgres-worker/README.md#return-202-from-your-app) with its own pool. Keep the calculation read-only. A retry can see newer rows. Neither Next.js nor PostgreSQL starts the worker for you.

## What we tested

We built the route with Turbopack and webpack in Next.js 16.5.2. On both Node 24 and 26 the compiled Turbopack route handled 35 in-process requests against PostgreSQL 17. Two synthetic accounts used the same ID and got separate results. After one save lost its reply, confirmation found the original job.

This used test sessions and a local database. Verify your own sign-in, origin checks and database connection before letting customers use the route.
