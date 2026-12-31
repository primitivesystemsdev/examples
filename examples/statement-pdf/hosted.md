# Check a hosted render against an approved PDF

The buyer closes the tab before the November statement is ready. If your server already runs [a local worker](README.md#return-the-pdf-after-the-app-exits), keep it. If it only handles short requests, rehearse saving a run and serving the right file when the buyer returns.

**Already have a hosted receipt?** [Read it from PostgreSQL](#read-a-saved-render-from-postgresql) or [look it up in SQLite](#serve-the-buyers-next-get).

## Preview the PDF from the standalone ZIP

Follow the [statement pickup release](https://github.com/primitivesystemsdev/examples/releases/tag/statement-pickup-179922de) through the six local tests. Stay in `statement-pickup/`. The tests check the file in memory. To see the same synthetic November statement without a queue or account, run this on macOS or Linux.

```sh
node --input-type=module <<'JS'
import { hash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { snapshot } from "./fixture.mjs";
import { parse, render } from "./jobs/statements.ts";
const pdf = await render(parse(snapshot), new AbortController().signal);
if (hash("sha256", pdf) !== "702f8905157d41031aa133a44583f2e14b3dab5a51cb1ec3d3c290f834cba913") throw Error("Unexpected sample PDF");
writeFileSync("sample-statement.pdf", pdf, { flag: "wx", mode: 0o600 });
JS
```

Open `sample-statement.pdf` (50 pages, 74,921 bytes). The command refuses to overwrite a file. It creates no receipt. To serve an existing approved run, follow **Add GET to a Next.js app** in the ZIP's README. The commands below use a full checkout.

## Try the handoff offline

Use a disposable checkout containing [check-hosted.mjs](check-hosted.mjs) and Node 24.24+ on 24.x or 26.15.1+ on 26.x with npm 11. Start at the repository root. Only installation needs the network.

```sh
cd examples/statement-pdf &&
test -f ./check-hosted.mjs &&
test "$(npm prefix)" = "$(pwd -P)" &&
npm ci --omit=dev --ignore-scripts --no-audit --no-fund &&
npm install --workspaces=false --ignore-scripts --no-audit --no-fund --no-save @primitivesystemsdev/sdk@0.2.4 &&
node --test check-hosted.mjs
```

Expect two passing tests. The SDK talks to an in-memory API. The [job](jobs/statements.ts) renders 50 synthetic sites. No account, key or deployment is needed.

Compare with `node demo.mjs`. The reference digest covers **74,921 PDF bytes**. The SQLite worker's receipt covers 99,898 bytes of base64 JSON. This migration check requires a trusted reference. For unseen reports, design a separate check of the printed quantities before delivery.

## What happens if submission times out?

1. [prepareStatement](hosted.mjs) checks a development project's identity, active version, bundle digest, [manifest](jobs/statements.json), estimate and both available budgets. The simulated quote reserves (120 + 60) × 2 = 360 seconds. Its example rate of 100 micro-USD per second gives a maximum hold of $0.036. Review current pricing and approve a ceiling first. After settlement, check `run.costMicroUsd`.
2. Store the approval and exact plan once per account and revision in your persistent app database. Record the attempt before sending. Creation targets the active version by name. Stop if it could change between review and submission.
3. A missing reply leaves the outcome unknown. The test reopens SQLite, simulates separate approval for a first execution and repeats only the **saved input and key** in the same scope. Work can start if the original never arrived. Stop if permission, budget, version or key retention is uncertain. Never infer a match from history or use `runs.replay` to recover a receipt. See the [SDK recovery rules](https://github.com/primitivesystemsdev/typescript-sdk#what-can-i-do-after-a-lost-response).

## Serve the buyer's next GET

Look up the approved account and revision on the server. Return 404 if the row is missing. Decode the row’s approval, plan and create receipt from JSON first. Use a separate `Jobs` client for the approved origin with only `read` scope, `retries: 0` and a short per-request timeout.

```js
import { hostedStatementResponse } from "./hosted.mjs";
import { sqliteStatementLoader } from "./sqlite-loader.mjs";

// Inside the authenticated handler. Each load must see current permissions.
const load = sqliteStatementLoader(db, { viewerId: viewer.id, account, revision });
const saved = { idempotencyKey: row.plan.params.idempotencyKey, receipt: row.receipt };
return hostedStatementResponse(reader, row.approval, saved, load);
```

[Forward the Web response](README.md#send-the-result-through-express-5). Check again later for `202`. Stop on `409` for unresolved or unsuccessful work, `404` for denied or changed access, `410` for confirmed expiry and `503` for missing or inconsistent proof. Reading never starts work.

`output.artifactId` selects the file on that run. The commit receipt tracks a separate write. The reader verifies metadata, bytes, page count, title and current access. A second valid PDF with one changed quantity fails. Approved files are limited to 256 KiB. The SDK buffers the response before verification.

## Read a saved render from PostgreSQL

Your app has a PostgreSQL database and a customer needs the original 50-page statement after a billing correction. If an operator already submitted that revision to Primitive, the download route needs only a reader. For new work that fits the [16-page PostgreSQL worker](shared/README.md), a separate worker can use your database for both the queue and the PDF.

From the same folder after the install above, run the [pickup test](postgres/pickup.test.mjs) and the route tests.

```sh
npm --prefix postgres ci --ignore-scripts --no-audit --no-fund &&
node --test --test-concurrency=1 postgres/pickup.test.mjs postgres/test.mjs postgres/next-download.test.mjs
```

The tests use synthetic data, PGlite and a simulated API. Two callers compete for the same attempt. Only one gets it. Two accounts share the revision name. The reader can collect only its own PDF. Revoking one site during the download withholds the whole file.

1. Start with [the approved statement and grants](postgres/README.md#add-the-route-to-a-node-app), steps 1 and 2. In that development database, have the schema owner run [receipt.sql](postgres/receipt.sql) once. Give the app reader `USAGE` on the schema and `SELECT` on the two new tables as well. Keep writes with a separate trusted operator.
2. A trusted operator needs `SELECT` on those five tables and `INSERT` on the two new ones. Use a pool on the primary outside a transaction. Keep permission to change grants with a separate role.
3. Before any new submission, authorize the cost, confirm the reviewed development target and load the current session. [reserveStatement](postgres/record.mjs) checks the frozen pages, current site permissions, approved input hash, manifest and spending limits. It saves the approval and exact request together. Use PostgreSQL `json` with its default parser to keep property order intact. Protect the input like the statement itself.

```js
import { reserveStatement, recordReceipt } from "./postgres/record.mjs";

// On the server, in a new, separately authorized attempt only.
const saved = await reserveStatement(operatorPool, approval, session, checks);
if (!saved) throw Error("Already reserved. Check the original attempt.");

// After receiving the create response for this exact reservation.
await recordReceipt(operatorPool, saved, acceptedRun);
```

The tests simulate the response. Neither helper submits work. Supply the reviewed fields in [the test](postgres/pickup.test.mjs) from trusted server records. Use the signed-in viewer and account for `session`. Only the caller that gets a new reservation can proceed with `saved.plan`. Check permission and the active version again before a paid submission. Keep the original arguments and save the accepted run's `id`, `versionId` and `job` with this revision.

A lost database or create reply can hide a successful write. Stop on an error or an existing reservation. If the receipt is missing, the download returns `409`. Reconcile the same attempt before doing anything else.

For a Next.js App Router project, use the [GET adapter](postgres/next-download.mjs) on a new route such as `app/api/statements/[account]/[revision]/pdf/route.js`. Keep the existing URL and queue for a previous local submission.

```js
import { nextStatementDownload } from "@/lib/statements/postgres/next-download.mjs";
import { hostedPickup } from "@/lib/statements/postgres/pickup.mjs";
import { pool, readSession, reader } from "@/lib/statements/access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const GET = nextStatementDownload({
  client: pool, readSession, statementResponse: hostedPickup(pool, reader),
});
```

Use the server modules together and supply your own primary pool, fresh session lookup and read-only client. The example assumes Cache Components are off. Each permission check gets the original request, including when the app has a base path. For a plain Node app serving `/statements/:account/:revision`, pass the same options to [postgresStatementRoute](postgres/route.mjs). Mount only GET.

A successful pickup reads the saved run and verifies the file before delivery. It makes no submission. Keep this example for reports with a trusted reference digest and a PDF of at most 256 KiB.

## Check a statement from the account page

A download button that saves every successful response can turn a pending
`202` into an empty PDF. After the first request, keep the same account and
revision. **Check statement** makes one GET. Only a PDF that passes
the checks below gets a **Save PDF** link.

Use the [button](next/pickup-button.mjs) and [reader](next/status.mjs)
together on a signed-in page for the Next.js GET route above. These two files
need no server imports or SDK. Give the control an empty element of its own.

```js
import { mountPickup } from "./next/pickup-button.mjs";

const dispose = mountPickup(document.querySelector("#statement"), {
  account: "AC-00102", revision: "r1", basePath: "/portal",
});
```

Use the approved identifiers from your app. Omit `basePath` at the site root.
Call `dispose()` **before** changing accounts or revisions, signing out or
removing the view. Revoke the previous link on session expiry too. The link
points to bytes already in the browser. The timer clears it after one minute.
Revoking access blocks the next GET but cannot recall a delivered file.

The reader checks the response type, byte limit, PDF header and final marker.
The server checks the actual digest and current permissions. If the reply
goes missing, check the same statement. Stop at `409` and reconcile the
attempt. No button starts a job.

From `examples/statement-pdf`, run

```sh
node --test --test-concurrency=1 next/status.test.mjs next/pickup-button.test.mjs
```

These tests use synthetic responses and a small DOM stand-in. The PostgreSQL
pickup test above also passes those GETs through the route, checks the
original 50 pages and revokes access during a download. Try a real download
and sign-out in your own app before rollout.
