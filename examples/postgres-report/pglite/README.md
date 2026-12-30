# Check a saved report after a bill is paid

Alice requests an overdue bills report and misses the reply. A payment
arrives after the worker finishes. Can she still see the original count?

Use Node 24.24.0 or 26.15.1 and npm 11. [PGlite](https://pglite.dev/docs/api)
runs PostgreSQL in memory. You can run it without Docker, a database server or credentials.

From the examples repository root, review [the check](check.mjs) and
[the lockfile](package-lock.json). The install downloads PGlite. The check itself runs offline.

```sh
cd examples/postgres-report/pglite &&
npm ci --workspaces=false --ignore-scripts --no-audit --no-fund &&
node check.mjs
```

Expect exit code 0 and this line.

```json
{"aliceSaved":2,"aliceNow":1,"bobSaved":1}
```

The check installs the [queue schema](../../postgres-worker/schema.sql) in an
empty database and inserts five sample bills. It discards Alice’s submission
reply and [confirms the request](../../postgres-worker/queue.mjs) with her
original ID and cutoff. A changed cutoff returns `conflict`. Bob sees
`missing` until he submits his own request with the same ID.

Two worker passes run the [overdue bills query](../compose/bills.mts).
The calculation uses a read-only transaction. PostgreSQL rejects a payment
there with [SQLSTATE 25006](https://www.postgresql.org/docs/current/errcodes-appendix.html).
Paying the bill separately changes the live count. Confirming Alice’s
original request still returns the saved two.

Every run starts empty and closes the database on exit. This exercise uses
one process and one connection. For separate processes, driver behavior
and recovery after closing a terminal, [run the PostgreSQL 17 trial](../README.md#try-a-query).
