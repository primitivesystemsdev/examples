# Check overdue bills from a Next.js app

Use the worker you generated for the [overdue bills query](../../postgres-report/README.md) with `--init --postgres --report './bills.mts#buildReport'`. A Server Action saves the request. A separate Node process runs the 90-second query. Another action checks the original request without starting work.

**Lost a reply?** Keep the same signed-in account, statement ID, cutoff, database and generated worker. Use only `checkBills(id)`. Regenerating with a changed query or export selects another queue.

**Want to try the query first?** [Run the Docker demo](../../postgres-report/compose/README.md) without setting up Next.js or a database. It discards the first reply and checks two accounts. The test data goes away on exit.

## Connect an approved billing statement

This assumes a Next.js 16 App Router page on the Node.js runtime. Your app needs a saved, immutable statement ID and cutoff **before** the first click. Use one ID per approved report. It must be unique within its owner and match `^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$`. Keep the original date as a `YYYY-MM-DD` string. Never recompute it from today's date.

Copy [overdue.ts](overdue.ts) to `app/bills/overdue.ts`. Replace its first line so the app uses the queue generated for this query at your app root.

```ts
import { confirm, submit, type QueryPool } from "../../postgres-worker/server/queue.mjs";
```

For `src/app/`, put both app files in `src/app/bills/` and use `../../../postgres-worker/server/queue.mjs`. Keep `postgres-worker/` at the app root.

Add `app/bills/actions.ts`. Adapt the import from your server-only `lib/billing.ts` (`src/lib/billing.ts` for `src/app/`). The Next.js package needs its own `pg` dependency and `@types/pg` for development. The worker package is separate.

```ts
"use server";

import { pool, verifiedBillingAccess, findApprovedStatement } from "../../lib/billing";
import { overdueBills } from "./overdue";

async function authorize(id: string, action: "start" | "check") {
  const viewer = await verifiedBillingAccess();
  if (!viewer?.canReadOverdue || (action === "start" && !viewer.canStartOverdue)) return null;
  const saved = await findApprovedStatement(viewer, id);
  if (!saved || saved.owner !== viewer.owner) return null;
  return { id: saved.id, owner: viewer.owner, before: saved.before };
}

export async function startBills(id: string) {
  return overdueBills(pool, authorize, "start", id);
}

export async function checkBills(id: string) {
  return overdueBills(pool, authorize, "check", id);
}
```

- `verifiedBillingAccess()` checks the current session and account membership on every call. Return `{ owner: string, canReadOverdue: boolean, canStartOverdue: boolean }` or `null`. Reading requires permission to see the count for **all** bills belonging to that owner. Starting also requires permission to run the report. Never derive the owner from a URL or client argument.
- `findApprovedStatement(viewer, id)` returns `{ id: string, owner: string, before: string }` only for an approved statement this viewer may access. Otherwise return `null`. Treat the ID as untrusted. Keep your Server Action origin checks and rate limits.
- Export `pool` as the app's existing `pg.Pool` with autocommit and default parsers against the same primary as the [worker service](../../postgres-report/README.md#use-your-own-tables). Keep the local demo pool out of the app.

## Try one request

In a Client Component on the approved statement page, import `{ startBills, checkBills }` from `./actions`. Call `await startBills(statement.id)` from an explicit **Start** click only. Remember the attempt in your app before sending. Show only **Check** on return. That click calls `await checkBills(statement.id)` with the saved ID. Clear old results and discard late replies on account, permission or statement changes.

For the [sample rows](../../postgres-report/README.md#prepare-a-disposable-database), use a signed-in test account authorized for owner `alice` and statement `due-1` with cutoff `2026-12-01`. If you already submitted it from the demo, skip Start. Otherwise save, close the page and reopen it. Check for `pending` with the worker stopped. If it already succeeded, read the count and stop.

With only this request pending, run `node postgres-worker/server/service.mjs --once` from the app root in the configured demo shell. Check again for `{ status: "succeeded", overdue: 2 }`.

Display the count only on `succeeded`. For `pending` or `unknown`, check again later. For `denied`, `missing`, `conflict` or `failed`, stop and verify access and the original request. Never start a new save just because a reply went missing.

From the examples checkout, run `node --test examples/next-postgres/bills/overdue.test.mjs` on Node 24.24+ or 26.15.1+ within those majors. The test uses the queue source and a synthetic pool. It needs no app, database or install.
