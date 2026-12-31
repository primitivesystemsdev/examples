# Keep the approved PDF when the app and worker run on different hosts

A customer asks for revision `r1`. The app saves the two approved pages in PostgreSQL and the reply goes missing. A correction creates `r2` before the worker runs. Open the original link and you still get the two pages from `r1`.

The app and worker need access to **one PostgreSQL primary**. They can run in separate containers. This example uses a [dedicated report queue](../../postgres-worker/queue.mjs) and the [same renderer](../jobs/statements.ts) as the local worker. They share no files. Keep an existing queue that meets your deadline and use the [approved page loader](../postgres/load.mjs) with it.

**Already requested a file?** Keep the original session, account and revision URL. Use GET. Stop on a missing, denied or conflicting result. A missing row can mean a save is still in flight. Don't submit a second request to check.

## Try a lost reply

Use a fresh [examples checkout](https://github.com/primitivesystemsdev/examples). From its root on macOS or Linux, use Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. The four tests need no database.

```sh
cd examples/statement-pdf &&
npm ci --omit=dev --ignore-scripts --no-audit --no-fund &&
node --test shared/test.mjs
```

For a real restart trial, use a **disposable local PostgreSQL 17 cluster** with peer authentication, the PostgreSQL command line tools and a role that can create a database. In a clean shell set `PGHOST` to the absolute Unix socket directory, `PGPORT` to the port number and `PGUSER` to the local role. Stay in `examples/statement-pdf` throughout. Keep production credentials out of this shell.

```sh
export PGHOST="${PGHOST:?}" PGPORT="${PGPORT:?}" PGUSER="${PGUSER:?}"
export PGDATABASE=primitive_statement_trial
(
  set -eu
  case "$PGHOST" in /*) ;; *) exit 1 ;; esac
  test -S "$PGHOST/.s.PGSQL.$PGPORT"
  npm --prefix shared ci --ignore-scripts --no-audit --no-fund
  createdb -w -E UTF8 -T template0 "$PGDATABASE"
  psql -X -w -v ON_ERROR_STOP=1 -f ../postgres-worker/schema.sql -f postgres/schema.sql -f postgres/sample.sql
  node shared/trial.mjs request
)
```

Stop on any error, including an existing database. The [trial](trial.mjs) uses a fixed synthetic viewer inside the process. It drops the reply and exits. Save a correction under a new revision, then read the original request from a fresh process.

```sh
psql -X -w -v ON_ERROR_STOP=1 <<'SQL'
BEGIN;
INSERT INTO statement_pdf.approved_statements (account, revision, month, page_count)
  VALUES ('AC-00102', 'r2', '2026-11', 1);
INSERT INTO statement_pdf.statement_pages
  (account, revision, page_count, page, code, received, picked, returns)
  VALUES ('AC-00102', 'r2', 1, 1, 'WHX-002', 499, 1319, 3);
COMMIT;
SQL
```

```sh
node shared/trial.mjs check
```

Expect `GET /statements/AC-00102/r1 202 pending`. Only on that result, let a worker find the request. It receives no account, revision or job ID.

```sh
node shared/trial.mjs work &&
node shared/trial.mjs check
```

Expect `Worker succeeded` and `GET /statements/AC-00102/r1 200 original two-page PDF`. Run just the check again after a restart. To see what happens when the viewer loses access to one site, revoke that one grant in the disposable database.

```sh
psql -X -w -v ON_ERROR_STOP=1 <<'SQL'
DELETE FROM statement_pdf.site_access
  WHERE viewer = 'reader' AND account = 'AC-00102' AND code = 'WHX-002';
SQL
```

```sh
node shared/trial.mjs check
```

Expect `404 missing or access denied`. The original file stays in the private queue. No page goes to the viewer.

## Use your app's session

Already have approved warehouse billing rows? [Copy one revision and check the original PDF after a correction](billing.md).

In a server module beside [response.mjs](response.mjs), supply the primary `pg.Pool` and your own session, origin and approval checks. Mount this handler on `/statements/:account/:revision`. See [how to load immutable revisions](../postgres/README.md#add-the-route-to-a-node-app) with live access to every page.

```js
import { postgresStatementRoute } from "../postgres/route.mjs";
import { sharedStatementResponse } from "./response.mjs";

export function statements({ appPool, origin, readSession, canSubmit }) {
  return postgresStatementRoute({
    client: appPool, origin, readSession, canSubmit,
    statementResponse: sharedStatementResponse(appPool),
  });
}
```

- Keep the session and permission checks current on every call. Authorize each POST on the server. Keep the original account and revision URL before submitting. Revisions are unique per account, even across months. Keep the original row for as long as its link must work.
- A POST saves a snapshot before it returns `202`. GET checks the owner, revision and all approved inputs. Pending returns `202`. The [handler](../postgres/route.mjs) rechecks the session and the worker client reloads the approved pages before releasing a finished PDF. Keep the response private and outside shared caches.
- Handle `409` as a mismatch and `500` as a failed job. After a timeout or `503`, check the same URL. Investigate with the [queue status query](../../postgres-worker/README.md#check-a-pending-report-without-claiming-it). The queue's ID is the lowercase SHA-256 hex digest of the UTF-8 revision. Keep account and revision IDs out of public logs.

In the worker process call `await workOneStatement(workerPool)` from [worker.mjs](worker.mjs) once per poll. Reserve the table for this renderer. Each call can claim the oldest eligible job from **any account**. Back off on `idle`, inspect a failed job and leave a lost lease to the queue. A claim lasts five minutes and an interrupted calculation can run again. The worker only computes the PDF.

Limit this path to **16 pages**. The queue stores at most 64 KiB of JSON for each base64 result. A larger renderer can exceed that limit even on a shorter statement. For up to 50 pages on one host with private persistent disk, use the [local worker](../postgres/README.md). Set access, retention and deletion policies for both the saved inputs and PDFs.

### Separate database roles

The local trial uses a disposable owner for convenience. In your app use separate roles for migrations, approvals, site grants, the server and the worker. The following grants assume the two runtime roles already exist. Both services are trusted to handle data across accounts. Never expose these roles or the queue to a browser.

```sql
GRANT USAGE ON SCHEMA statement_pdf TO statement_app;
GRANT SELECT ON statement_pdf.approved_statements, statement_pdf.statement_pages,
  statement_pdf.site_access TO statement_app;
GRANT USAGE ON SCHEMA primitive_reports TO statement_app, statement_worker;
GRANT INSERT (owner, id, input), SELECT (owner, id, input, status, result)
  ON primitive_reports.jobs TO statement_app;
GRANT SELECT (owner, id, input, status, attempts, claim_token, lease_until, created_at),
  UPDATE (attempts, claim_token, lease_until, status, result)
  ON primitive_reports.jobs TO statement_worker;
```

We tested separate processes and private directories with Node 24 and 26 in both directions, two restricted roles and PostgreSQL 17.12 over a local Unix socket. We restarted the database before pickup and again before reading the PDF. The same row survived both restarts. This trial runs the route in process and doesn't simulate a network partition.
