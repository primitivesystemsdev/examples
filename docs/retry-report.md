# Identical files after a retry can hide a second write

**December 18, 2026** · [Reproduce on PostgreSQL](../examples/postgres-retry.mjs) · [Reproduce on SQLite](../examples/worker-crash.mjs)

For each storage engine we generated the same 100,000 synthetic rows. Attempt one committed the CSV and exited with code 42 before acknowledging success. Attempt two generated the same bytes and exited normally. We changed only the key policy between the two runs on each engine.

| Local store | Key on the second attempt | Exits | Committed records | Bytes per record |
| --- | --- | --- | ---: | ---: |
| PostgreSQL 17 | Reuse the export ID | 42, 0 | 1 | 2,377,880 |
| PostgreSQL 17 | New attempt ID | 42, 0 | 2 | 2,377,880 |
| SQLite in Node 24 | Reuse the export ID | 42, 0 | 1 | 2,377,880 |
| SQLite in Node 24 | New attempt ID | 42, 0 | 2 | 2,377,880 |

All records had SHA-256 `0521686ea4ff8ff6890666933705c377ba11b5cbc4a9bc39f91a015d6b43b10e`. If you only checked the file and the final exit code, both duplicate cases would look fine.

## Reproduce locally

From this repository, use Node 24.20 or later on the 24.x line. The first command needs only Node. For the second, put PostgreSQL 17's `initdb`, `pg_ctl` and `psql` on PATH on macOS or Linux. Run as a regular user.

```sh
node examples/check.mjs
node examples/postgres-retry.mjs
```

The PostgreSQL test creates and removes a temporary cluster with a private local socket and no TCP listener. It passes no credentials or inherited database settings. Both examples keep the CSV and ID together so the database enforces uniqueness atomically.

For a file you can inspect, [export the two PostgreSQL traces](retry-trace.md). The [retry inspector](https://primitivesystems.dev/tools/retry-inspector) reads the receipts locally and can save a summary without the original identifiers.

## Did my request save if the other server timed out?

[Run two API processes against one PostgreSQL database](../examples/postgres-worker/SHARED.md) from the examples checkout. One loses its `202`. The other times out on the same insert. Check the original ID in a fresh process before saving again. Both clients should find the same five orders, with one request and one worker attempt.

## Can an old worker overwrite the retry?

[Run two workers](../examples/postgres-worker/competing.mjs) against the [real queue](../examples/postgres-worker/queue.mjs) on a **private, disposable PostgreSQL 17 server**. Use a local Unix socket, a role that can create databases without a password prompt and Node 24.24+ on 24.x or 26.15.1+ on 26.x. From this checkout in Bash or Zsh, copy the three files to a fresh directory and install the driver there.

```sh
trial=$(mktemp -d "${TMPDIR:-/tmp}/report-claims.XXXXXXXX") &&
cp examples/postgres-worker/{competing.mjs,queue.mjs,schema.sql} "$trial/" &&
cd "$trial" &&
npm install --prefix . --ignore-scripts --no-save --no-audit --no-fund pg@8.23.1
```

Stop on any error. Replace the socket directory, port and role below with your private server's values. Create an empty database once. The check installs the schema and leaves three synthetic jobs there for inspection. It refuses a second run on that queue. Discard the temporary server when done.

```sh
socket=/path/to/private/socket
port=5432
role=demo
env -i PATH="$PATH" PGHOST="$socket" PGPORT="$port" PGUSER="$role" \
  createdb -E UTF8 primitive_claims_demo &&
env -i PATH="$PATH" PGHOST="$socket" PGPORT="$port" PGUSER="$role" \
  PGDATABASE=primitive_claims_demo node competing.mjs --disposable
```

Worker A pauses. B can't claim the job until the check moves its lease deadline into the past. A returns a deliberately wrong total of 999 before B claims, during B's calculation or after B saves. Expect `A lost, B succeeded, saved total 250` in all three cases. Both calculations can run. Only the current claim can save the answer.

## Apply it to a real queue

Use a durable identity tied to the owner and the requested export, then verify that every reuse has the same input fingerprint. In PostgreSQL a [unique constraint with ON CONFLICT](https://www.postgresql.org/docs/current/sql-insert.html) can protect the receipt. Check that a conflicting row refers to the expected content. A different payload under the same key is an error. A [SKIP LOCKED claim](https://www.postgresql.org/docs/current/sql-select.html) can help distribute work among consumers, but the claim alone cannot prevent a second effect after a lease expires.

The experiment covers one database transaction. Sending email, charging a card or writing to object storage adds another system. Keep an outbox, propagate a stable key to the receiver and reconcile the receiver's ledger. If records are missing, report the outcome as unknown.

For a private file, [test the app restart and download boundary](../nextjs/README.md). For a hosted synthetic example, use the [free crash trial](https://primitivesystems.dev/try). It uses a smaller fixture and a different artifact store. [Compare runtimes and costs](compare.md) only after the write semantics are clear.
