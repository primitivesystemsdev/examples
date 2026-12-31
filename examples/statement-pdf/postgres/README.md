# Get the original PDF after a customer edits a statement

A customer requests a two-page statement and closes the tab. Someone approves a correction while the PDF is still queued. Which file should the customer get when they come back?

Save the **account and revision** in the link before you submit. In this example, `/statements/AC-00102/r1` still selects the original two pages after `r2` exists. If the customer has since lost access to either site, the download returns `404`.

**App and worker on different hosts?** [Save the request and PDF in PostgreSQL](../shared/README.md) for up to 16 pages. On one host, the local queue below handles up to 50.

**Already sent this revision to Primitive?** [Use the saved run to serve the PDF](../hosted.md#read-a-saved-render-from-postgresql). The read-only route keeps the original revision and checks current access before it returns the file.

## Try it without a database server

Use a fresh checkout of the [examples repository](https://github.com/primitivesystemsdev/examples) on a private, writable disk. From its root with Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11, run the route tests. These need no installation.

```sh
cd examples/statement-pdf &&
node --test postgres/test.mjs
```

From that same folder, review [the trial](try.mjs) and [the local worker](../local.mts) before running them. The installs download the locked dependencies.

```sh
npm ci --omit=dev --ignore-scripts --no-audit --no-fund &&
npm --prefix postgres ci --ignore-scripts --no-audit --no-fund &&
node postgres/try.mjs
```

The trial uses two [sample sites](sample.sql), a fixed test session and PGlite, a PostgreSQL build that runs in memory. It drops the POST response, reopens the request, inserts a correction, then starts a new Node process to render the original. It opens the PDF to count the pages and revokes access to one site.

```text
GET /statements/AC-00102/r1 202 pending
GET /statements/AC-00102/r1 200 original two-page PDF
GET /statements/AC-00102/r1 404 after one site revoked
```

No listener or cloud account is involved. The trial removes its temporary queue when it exits normally. If it gets interrupted, check any leftover `.statement-*` directory before starting again. The next trial creates a new queue.

## Add the route to a Node app

Keep an existing durable queue if it already handles your PDFs. The [loader](load.mjs) can also supply that queue. The rest of this example is for a first worker on **one persistent host**. The app reads approved revisions from PostgreSQL. A separate process renders a copy of the approved data. Both processes share a private SQLite queue on local disk that holds the inputs, receipts and PDFs.

1. Review [schema.sql](schema.sql) in a fresh development database. Use a separate owner to create the schema. Give the application role `USAGE` on `statement_pdf` and `SELECT` on its three tables. Keep the rights to insert revisions and manage permissions separate. Use the primary with fresh reads and the default `pg` integer and boolean parsers.
2. At approval, insert the header and all pages together. Use a new revision for an edit. The schema prevents ordinary updates, deletes and truncation. The loader checks page count, order and current access to every site in one query. Missing a page or a grant withholds the whole statement.
3. In a fresh copy of `examples/statement-pdf` with the dependencies above, review and initialize the named worker once. Keep the generated directory private and out of source control. Reuse it for later requests.

```sh
node ../first-worker.mjs --init --from './local.mts#renderStatement' --name statements
```

4. In a server module in that folder, mount the [handler](route.mjs) on `/statements/:account/:revision`. Pass a Web Request and return the Response. Supply your own PostgreSQL pool, trusted origin, session and authorization functions.

```js
import { statementResponse } from "./local.mts";
import { postgresStatementRoute } from "./postgres/route.mjs";

export function createHandler({ pool, origin, readSession, canSubmit }) {
  return postgresStatementRoute({ client: pool, origin, readSession, canSubmit, statementResponse });
}
```

`readSession(request)` must read current server state on each call and return `{ sessionId, viewerId, accountId }` or `null`. The path must match the session account. `canSubmit(request, { sessionId, viewerId, account, revision })` must check the app's CSRF token and permission to request that revision. Only literal `true` permits submission. The handler also requires an exact Origin match on POST.

## Recover the same request

Save the link with the signed-in customer's approval record. POST once. If the reply goes missing, **GET that same link first**. A lookup of the latest statement could select the correction.

| GET | Next step |
| --- | --- |
| 200 | Read the attached PDF. Access was checked again before release. |
| 202 | Check the worker. The trial shows how to use `work-checked` with the exact saved input and ID. |
| 401 or 404 | Check the original session, account, revision and site permissions. Stop if any have changed. |
| 409 | Review the approved data against [the renderer](../jobs/statements.ts). |
| 503 | The result is unknown. Check database availability, the original queue and the request ID before any retry. |

PostgreSQL approval and local submission are separate writes. If approval succeeded and the queue has no record, confirm the correct disk and revision before resubmitting. Identical account, month and ordered page data can share a render. Keep each approval record and revision in the app. A receipt verifies the saved result. It cannot prove delivery.

The renderer uses sample rates. It handles 1 to 50 sites and the base64 result must fit in 256 KiB of JSON. Keep the renderer fixed while requests wait. Revocation prevents a fresh download. It leaves stored files in the queue and cannot recall bytes already sent.
