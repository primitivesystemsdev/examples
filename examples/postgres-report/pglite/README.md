# Check a saved report after a bill is paid

Alice requests an overdue bills report and misses the reply. A payment
arrives after the worker finishes. Can she still see the original count?

Use Node 24.24.0 or 26.15.1 and npm 11. [PGlite](https://pglite.dev/docs/api)
runs PostgreSQL in memory for the basic check. You can run it without Docker, a database server or credentials.

**Want to close the terminal before the worker starts?**
[Run the installed CLI and keep the request on disk](installed/README.md).
Start in one process, confirm in another and compare the saved answer
with a new query after a payment.

**Without a checkout**, [download the saved report ZIP and SHA256SUMS](https://github.com/primitivesystemsdev/examples/releases/tag/pglite-saved-report-6f9f4c5e).
Follow the release steps to verify the ZIP and run the basic check from
`pglite-saved-report/postgres-report/pglite`. The ZIP omits the Next.js helpers.

**With the full checkout**, [try the Next.js app helpers](next.md) to recover
a lost Start reply without running a Next.js server.

For the basic check, start at the repository root. Review [the script](check.mjs) and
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
