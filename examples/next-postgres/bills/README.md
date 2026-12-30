# Check overdue bills from a Next.js app

Use the worker you generated for the [overdue bills query](../../postgres-report/README.md) with `--init --postgres --report './bills.mts#buildReport'`. A Server Action saves the request. A separate Node process runs the 90-second query. Another action checks the original request without starting work.

**Lost a reply?** Keep the same signed-in account, statement ID, cutoff, database and generated worker. Use only `checkBills(id)`. Regenerating with a changed query or export selects another queue.

**Want to try the app logic first?** [Recover a lost Start reply with PGlite](../../postgres-report/pglite/next.md) in the full examples checkout. The app helpers find the same job after the reply is lost. After a payment, the saved count stays at two while the live count drops to one. No Docker or Next.js server is needed.

To check the module and export without running the query, [check the sample file](../../postgres-report/README.md#try-a-query). The [Docker demo](../../postgres-report/compose/README.md) runs the query for two accounts and discards the test data on exit.

## Connect an approved billing statement

This assumes a Next.js 16 App Router page on the Node.js runtime. Your app needs a saved, immutable statement ID and cutoff **before** the first click. Use one ID per approved report. It must be unique within its owner and match `^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$`. Keep the original date as a `YYYY-MM-DD` string. Never recompute it from today's date.

### Install the actions from a checkout

To rehearse the installed actions first, complete the [PGlite install](../../postgres-report/pglite/next.md). From `examples/postgres-report/pglite`, run `node actions.mjs`. It creates a disposable project and calls the installed action bodies with a synthetic session. One save loses its reply. One explicit worker pass finishes the job. Revoking access during a read hides the count. Expect the last line to be `{"inserts":1,"saved":2,"revoked":"denied"}`. This runs locally without a Next.js server.

For a new integration, start in your Next.js package with the [bundled bills worker](../../postgres-report/README.md#try-a-query) already generated there. Supply your own server-only `lib/billing.ts` or `src/lib/billing.ts` as described below. Set `examples` to the absolute path of your reviewed examples checkout. Preview without writing files.

```sh
node "${examples:?}/examples/next-postgres/bills/install-actions.mjs"
```

Review the [action template](actions.ts.template). With approval, repeat the command with the exact suffix printed, either `--write app/_bills` or `--write src/app/_bills`. Use a quiet working tree. The installer creates four files in one new directory. It leaves your page and adapter alone. On any error, stop and inspect the files. Never regenerate a worker to recover a request.

Typecheck before connecting the page. From `app/bills/page.tsx` or `src/app/bills/page.tsx`, import from `../_bills/SavedBills` and `../_bills/actions` instead of the same-directory paths below. Skip the manual copies. Keep the worker separate.

### Copy by hand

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

### Reuse a Drizzle pool

If your server already uses [Drizzle with node-postgres](https://orm.drizzle.team/docs/get-started-postgresql#node-postgres) and a primary `pg.Pool`, keep the actions and permission checks above. Copy [pool.ts](drizzle/pool.ts) beside `lib/billing.ts`. In that server module, use the existing Drizzle instance to supply the pool.

```ts
import { billingPool } from "./pool";

export const pool = billingPool(db);
```

This reuses the pool passed to `drizzle({ client: pool })`. Check the database, role and default parsers yourself. Raw queries bypass Drizzle hooks and run independently of any Drizzle transaction. Use only after approval commits. Skip this path for a replica, transaction client, postgres.js or HTTP driver. Leave pool shutdown to the app.

To [rehearse a lost reply](drizzle/reuse.test.mjs) offline in a checkout with `drizzle-orm@0.45.4` and `pg@8.23.1` available, run `node --test examples/next-postgres/bills/drizzle/reuse.test.mjs`. The test scripts the pool replies. A single save followed by two checks recovers Alice’s count.

## Check from another tab or device

Use the account’s approved statement page to find the same report. The browser needs the statement ID. It doesn’t need a copy of the original response.

Copy [SavedBills.tsx](SavedBills.tsx) and [saved.ts](saved.ts) beside `actions.ts`. From the page, show the button once the server has confirmed access to the statement.

```tsx
import { SavedBills } from "./SavedBills";

<SavedBills id={statement.id} viewKey={viewKey} />
```

Supply a stable, nonempty `viewKey` for this view. Change it when the viewer, account, permissions or statement revision changes, even if the ID stays the same. Use a public identifier for that context. Never pass a session token. Hide the component while access is uncertain, including during sign-out. The action checks current permissions on each request.

Opening the page makes no worker request. **Check overdue bills** calls only `checkBills`. Another click while it’s pending does nothing. A fresh check clears the old count. After 30 seconds without a reply the button lets you check again. Late replies can’t replace that answer. The timeout only affects the display.

## Try one request

In a Client Component on the approved statement page, import `{ startBills, checkBills }` from `./actions`. Call `await startBills(statement.id)` from an explicit **Start** click only. Remember the attempt in your app before sending. On return, show only the [check button](#check-from-another-tab-or-device).

For the [sample rows](../../postgres-report/README.md#prepare-a-disposable-database), use a signed-in test account authorized for owner `alice` and statement `due-1` with cutoff `2026-12-01`. If you already submitted it from the demo, skip Start. Otherwise save, close the page and reopen it. Check for `pending` with the worker stopped. If it already succeeded, read the count and stop.

With only this request pending, run `node postgres-worker/server/service.mjs --once` from the app root in the configured demo shell. Check again for `{ status: "succeeded", overdue: 2 }`.

Display the count only on `succeeded`. For `pending` or `unknown`, check again later. For `denied`, `missing`, `conflict` or `failed`, stop and verify access and the original request. Never start a new save just because a reply went missing.

From the examples checkout, run `node --test examples/next-postgres/bills/overdue.test.mjs examples/next-postgres/bills/saved.test.mjs` on Node 24.24+ or 26.15.1+ within those majors. The tests use the queue source, a synthetic pool and delayed replies. They need no app, database or install.
