# Recover a lost Start reply in your app code

[This check](next.mjs) connects the app’s [overdueBills](../../next-postgres/bills/overdue.ts)
and [savedCheck](../../next-postgres/bills/saved.ts) helpers to the real
[worker queue](../../postgres-worker/queue.mjs) through one in-memory PGlite database.
It doesn’t start Next.js or render a page.

Use the full examples checkout and the Node and npm versions in the [README](README.md).
From the repository root, run

```sh
cd examples/postgres-report/pglite &&
npm ci --workspaces=false --ignore-scripts --no-audit --no-fund &&
node next.mjs
```

Expect exit code 0 and this line.

```json
{"saved":2,"live":1,"jobs":1,"revoked":"denied"}
```

1. Checking before Start returns `missing` and creates no job.
2. Start commits a job but loses the database reply. The app gets `unknown`.
3. Checking the same statement finds it `pending`. The worker then saves a count of two.
4. A bill is paid. The live count is one, but checking still returns two.
5. Access is revoked during another check. The app gets `denied` instead of the count.

The finished job stays unchanged through the later checks, and the worker finds nothing else to run.

## Move it into your app

| In this check | In your app |
| --- | --- |
| `db` | Your `pg.Pool` in the app and the worker’s own connection, both to the same primary |
| `authorize` | Current session, permissions and approved statement |
| `overdueBills(..., "start", id)` | `startBills(id)`, called only from a Start click |
| `control.check()` | The check button, which calls `checkBills(id)` |
| `workOne(db, calculate)` | The generated worker, running in a separate process |

Follow [the app guide](../../next-postgres/bills/README.md#connect-an-approved-billing-statement)
for the files and import path. After `unknown`, check the same statement ID. Don’t create a new one.

This check uses one process and one connection. It doesn’t cover `pg` behavior,
separate processes or Server Action transport.
