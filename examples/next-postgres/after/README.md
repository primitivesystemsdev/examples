# Can I use `after()` for a Next.js background job?

Would it matter if the callback never ran?

For an optional log line, use [`after()`](https://nextjs.org/docs/app/api-reference/functions/after). The route's time limit still applies. For a report the customer expects to download tomorrow, save the request first. The [Next.js background jobs guide](https://nextjs.org/docs/app/guides/background-jobs) shows how to use Workflow SDK if you need durable steps and retries.

Here the app already uses Postgres. The [Route Handler](../route.ts) saves a month and request ID before returning `202`. A [separate worker](../../postgres-worker/README.md) picks up the row. The only thing we put in `after()` is a log line.

**Lost the reply?** [Check the original ID](../README.md#check-an-existing-report-in-your-app) with the same account and month. Don't start the report again. If the worker is down, a saved request can stay pending until the worker starts.

## Add one optional event

Start with [the signed-in route](../README.md#add-one-app-router-route) on the Node.js runtime. Copy [pending.ts](pending.ts) next to that route's `route.ts`. Keep its origin check, session lookup, worker import and exports.

Add these imports at the top of `route.ts`.

```ts
import { after } from "next/server";
import { recordPending } from "./pending";
```

For `/reports`, replace the final `return handleReportRequest(...)` inside `reports` with these lines.

```ts
const response = await handleReportRequest(request, owner, pool);
return recordPending(request, response, after, event => console.info(event));
```

For `/api/reports`, keep the route's `reportPath` import and pass it to both calls instead.

```ts
const response = await handleReportRequest(request, owner, pool, reportPath);
return recordPending(request, response, after, event => console.info(event), reportPath);
```

A pending submission can log `report_submission_pending`. A retry can log it again. A confirmation also uses POST and can return `202`, but it never schedules the event. The recorder gets only the event name. For a count of distinct jobs, read the saved rows.

## Drop the callback and the receipt

From the root of this examples repository, run the six callback tests on Node 24.24+ or 26.15.1+.

```sh
node --test examples/next-postgres/after/pending.test.mjs
```

To check the report itself, use a **fresh disposable** PostgreSQL database with [schema.sql](../../postgres-worker/schema.sql) and [demo-orders.sql](../../postgres-worker/demo-orders.sql) loaded. Keep other workers off. The exercise claims the next available job. Never point it at a shared queue.

In a test script at the repository root, pass the disposable `pg.Pool` explicitly.

```js
import { exercisePending } from "./examples/next-postgres/after/pending.test.mjs";

await exercisePending(pool);
```

For each route the exercise drops the callback and the first reply. It confirms the same ID, runs one worker pass and checks the November result. Expect five orders and no event from either confirmation. The six callback tests run without a database. The exercise calls the handler directly and supplies its own scheduler.
