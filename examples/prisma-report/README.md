# Queue a PostgreSQL report in a Prisma 8 transaction

An accountant approves November’s order review in Next.js. If the app saves the approval and exits before queuing the job, nobody runs the report.

[Save both changes in one transaction](report.mjs). After commit, a separate Node process can pick up the job even if the app exits. If the reply disappears, check the same draft without approving it again.

Want to try this without an ORM? [Run the same exercise with node-postgres](../approve-report/README.md).

## Connect the draft to the queue

Use a Next.js App Router app on Node 24.24+ on 24.x or 26.15.1+ on 26.x, [Prisma ORM 8](https://www.prisma.io/docs/prisma-orm/quickstart/existing-app/postgresql) and PostgreSQL 17. Point the app and worker at the same primary.

Add this model to the app’s Prisma contract. Keep the default table name and `public` schema. For PostgreSQL 17, check the [capabilities](https://www.prisma.io/docs/orm/contract-authoring/capabilities) include `+postgres17` and `+postgresDriver`. Use a fresh, disposable database named `primitive_worker_demo`. In a new Prisma 8 project, [emit the contract](https://www.prisma.io/docs/cli/contract-emit), then [initialize the local database](https://www.prisma.io/docs/cli/db-init). Review the dry run first. In an existing app, follow its migration process.

```prisma
model ReportDraft {
  owner    String
  id       String
  month    String
  approved Boolean @default(false)

  @@id([owner, id])
}
```

1. Copy [report.mjs](report.mjs) to `examples/prisma-report/` in the app. Put [queue.mjs](../postgres-worker/queue.mjs) and [input.mjs](../postgres-worker/input.mjs) in `examples/postgres-worker/`.
2. Prepare the [separate worker directory](../postgres-worker/README.md#run-one-report-locally) with `pg`. In the same disposable database, run [schema.sql](../postgres-worker/schema.sql) and [demo-orders.sql](../postgres-worker/demo-orders.sql) once. Keep the guide’s local `PGHOST` and `PGDATABASE` settings. Skip database creation and sample submission. Leave the worker stopped.
3. Reserve this queue for the approval action. Keep the tables private. Make each draft immutable from review onward. A correction needs a new ID, even if the month stays the same. The action requires a fresh `(owner, id)`. Reusing a matching job could attach work that started before approval.

## Lose the reply

Run this once in the app’s server-side test harness with its existing Prisma client `db`. Keep the original owner, ID and month fixed. Use 1–64 ASCII letters, digits, dots, underscores or hyphens for the ID, starting with a letter or digit.

```js
import { approveReport, confirmReport } from "./examples/prisma-report/report.mjs";

const original = ["demo-alice", "november", "2026-11"];
const [owner, id, month] = original;
await db.orm.public.ReportDraft.create({ owner, id, month });
await approveReport(db, ...original); // Ignore the reply.
console.log(await confirmReport(db, ...original)); // { status: "pending" }
```

With only this job waiting, run `node demo.mjs work` once in the worker’s `server/` directory. Call only `confirmReport(db, ...original)` again. Expect `succeeded`, five orders checked and two exceptions. Changing the requested month to December gives `conflict`. A different owner without a matching draft gets `missing`.

On `pending`, wait a few seconds before checking again. Stop on `failed` or `conflict`. On `missing` or a connection error, verify the original account, approval and database. A save may still be in flight. Check again later without resubmitting.

## Use two Next.js Server Actions

For a root `app/actions.js`, adapt the client and permission imports. Your `requireReportDraft` must validate the ID, check the session and [authorize each action](https://nextjs.org/docs/app/guides/authentication#server-actions). Load the original draft for the signed-in owner. Reject denied requests. Never take the owner or month from the browser.

```js
"use server";

import { db } from "../src/prisma/db";
import { requireReportDraft } from "../lib/permissions";
import { approveReport, confirmReport } from "../examples/prisma-report/report.mjs";

export async function approve(draftId) {
  const { owner, id, month } = await requireReportDraft(draftId, "approve");
  return approveReport(db, owner, id, month).catch(() => ({ status: "unknown" }));
}

export async function check(draftId) {
  const { owner, id, month } = await requireReportDraft(draftId, "read");
  return confirmReport(db, owner, id, month).catch(() => ({ status: "unknown" }));
}
```

Call `approve` on an explicit click. After sending, including on `unknown` or a lost response, use only `check`. Confirmation reads the matching approved draft and job in one query. Removing approval hides the result. The worker can still run. Keep both records and never reuse an ID. Approval fixes the month. The worker reads the live numbers when it runs.

Already inside a [Prisma 8 transaction](https://www.prisma.io/docs/orm/reference/transactions-and-runtime#dbtransactioncallback)? Pass its `tx` to `approveReport`. Prisma uses a savepoint. Let errors escape the outer callback and wait for the outer commit before acknowledging the save. Calling with the root client inside that callback would start an independent transaction.

Reuse the app client. Give the [worker](../postgres-service/README.md) its own pool. The default report reads live rows and must finish well inside five minutes. Keep results under 64 KiB. Attempts can overlap and see different data. Keep the calculation read-only.

## What we checked

With Prisma ORM 8.0.1 and PostgreSQL 17.12 on Node 24 and 26, two approvals raced and one saved the job. Rolling back the outer transaction undid both writes. After a lost response, a separate process read the result. A pre-existing pending job couldn’t approve a draft.

We built the Server Actions in Next.js 16.5.2 with Turbopack and webpack and checked the permission and database failure paths. We then called the compiled Turbopack actions directly against PostgreSQL with a test account. A new process found the approval after a lost reply. The worker checked five orders in one attempt. This check skipped HTTP and the browser.

For the offline checks, run `node --test examples/prisma-report/report.test.mjs` in the examples checkout. They use the real queue functions and a small Prisma stand-in over in-memory SQLite. Verify the app’s own permissions and PostgreSQL setup separately.
