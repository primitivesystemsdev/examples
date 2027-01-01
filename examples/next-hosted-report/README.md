# Send a slow Next.js report to Primitive from a Server Action

**Already approved a run or unsure?** [Check the original report](#check-after-a-lost-approval-reply) with the same account and request ID. Skip setup and approval. If the terminal sent the request, [read its original records](../bring-a-job/TERMINAL.md#read-the-original-records).

**Lost only the preparation output, before anyone tried to approve?** [Read back the saved review](#recover-a-review-before-approval). Keep the original row and files.

Your report takes 45 seconds. The action waits for a receipt and returns while the report runs. A second action can check the same request after a refresh. Use an existing PostgreSQL database for one receipt row. Primitive runs the job, so you don’t have to keep a worker process alive.

This is one **paid development comparison** of a deterministic TypeScript function against its saved local answer. Use a small synthetic snapshot with no network, secrets or database access inside the job. If it needs live rows, try the [PostgreSQL worker](../next-postgres/README.md).

Using the Nhost Next.js starter? [Compare two and four processing slots for an import](../nhost-batch/README.md). Reopen the forecast with the same Nhost account if you miss the reply.

Using React with TanStack Start? [Keep the receipt checks and use one server route](../tanstack-hosted-report/README.md).

Have a local match for your own calculation? [Keep that stage](#prepare-your-report-once).

## Rehearse a lost reply

**One download.** Get the [Next.js rehearsal ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/next-rehearsal-8e45f58f). Check its SHA-256 against `7d49ebf49a4204bd8e5624524045388e5f5ab07340b62ffc3630956163ddf2f6`. Extract it into an empty private folder outside your app and keep the included `node_modules/`. Open `next-rehearsal/START.md`. From `next-rehearsal/` with Node 24.24+ on 24.x or 26.15.1+ on 26.x, leave `NEXT_REPORT_TEST_SOCKET` unset and run

```sh
node examples/next-hosted-report/report.test.mjs --rehearse
```

**Already have this checkout?** Skip the ZIP. From the examples root with Node 24.24+ on 24.x, review the [test](report.test.mjs). Leave `NEXT_REPORT_TEST_SOCKET` unset. With permission to download the SDK, run

```sh
npm install --prefix examples/bring-a-job --workspaces=false --ignore-scripts --no-save --package-lock=false @primitivesystemsdev/sdk@0.2.4 &&
node examples/next-hosted-report/report.test.mjs --rehearse
```

Expect **12 passing tests** either way. Both run the [latency report](../own-function/src/report.ts) on [20 sample requests](../own-function/sample.json) with temporary SQLite storage and simulated sign-in and SDK replies. The ZIP runs offline without an install. Neither route needs a Next.js server, PostgreSQL, account or payment.

**Separate app and operator machines?** The tests [read a prepared review without a shared disk](#review-without-a-shared-disk), [check a CSV download](#download-an-inline-csv) and [verify a simulated charge without the staging files](#check-the-saved-app-record). In the ZIP, open `examples/next-hosted-report/APP.md` for the read-only handoff. It can't approve a run.

**The browser missed the reply.** Two approval attempts send one run to the local stub. The app saved an `accepted` receipt. New actions check `report-1` for the same owner without the approval replies. Look for `pending`, then `matched`, and the original answer.

```json
{"region":"São Paulo","requests":20,"p95Ms":260,"overBudget":2}
```

**What did you approve, and what was charged?** After the missed reply, `checkOriginal` reads the same accepted run and the rehearsal prints

```text
Simulated charge. Reviewed hold 18000 micro-USD ($0.018000). Verified settled cost 6000 micro-USD ($0.006000). Answer matched. Submitted requests 1.
Missing or contradictory evidence returned unverified with no amount. Submitted requests still 1.
```

One US dollar is 1,000,000 micro-USD, so this hold is 1.8 US cents and this settled cost is 0.6 cents. The hold is the maximum you reviewed. The settled cost is the charge. Both amounts are simulated and neither is a quote. If the check returns no amount, don't assume a charge or a free run. For a real run, [check the original answer](#check-the-original-answer-after-submission).

**The database connection dropped while saving the receipt.** One simulation loses the write. The other loses only its reply. The action reads the row on the primary and tries the save once more only if the original claim is still there. In both cases a fresh check returns `matched` with one submission.

**The SDK never got a run receipt.** In this separate case the check returns `unknown`. A run may have started. Stop and investigate the original request without approving again.

The stub controls when the answer is ready. In your app, [check the original report](#check-after-a-lost-approval-reply) after a lost reply. To run the tests without the walkthrough, use `node --test examples/next-hosted-report/report.test.mjs`.

**Already have a ZIP?** The [eight-test ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/next-rehearsal-da4f39ba) covers the lost reply. The [nine-test ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/next-rehearsal-d89b4eea) adds the simulated cost and changed-answer check. For the read-only handoff, unpack the latest ZIP in a new folder.

### Optional PostgreSQL rehearsal

Use the checkout for this step. The rehearsal ZIP only covers SQLite. Try two approvals at the same time using PostgreSQL 17 on your development machine. The SDK still uses the local stub. After the SQLite test, set `DEMO_PG_SOCKET` to the absolute path of the Unix socket directory for a disposable local instance. Set `PGUSER` and `PGPORT` for that instance if needed. Use a role that can create a database. With permission to install `pg` and create a database, run the whole block. Stop if the database already exists.

```sh
(
  socket="${DEMO_PG_SOCKET:?Set the local test socket directory}"
  unset PGHOSTADDR PGSERVICE
  case "$socket" in /*) ;; *) exit 1 ;; esac
  npm install --prefix examples/next-hosted-report --workspaces=false --ignore-scripts --no-save --package-lock=false pg@8.23.1 &&
  createdb --no-password -h "$socket" --encoding=UTF8 --template=template0 primitive_next_report_demo &&
  NEXT_REPORT_TEST_SOCKET="$socket" node --test examples/next-hosted-report/report.test.mjs
)
```

Expect thirteen passing tests. Both approvals reach the claim together. A separate connection sees the committed claim before submission, and a fresh read-only pool recovers the answer. The same simulated charge check runs over a read-only connection. Remove only the disposable `primitive_next_report_demo` database you created when finished.

## Prepare your report once

**Already tried to submit anywhere?** Check that original request. Each new preparation gets a new key and could cost you twice.

1. If you have a local match, keep the original worker, request ID, input bytes, staged job name and timeout. Use one attempt, a timeout of 30 to 120 seconds and non-null inline JSON up to 64 KiB without an artifact reference. Starting fresh? [Run your function locally](../first-worker-package/README.md#run-a-function-from-your-app). For a 45-second report, use the [longer staging example](../first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds) and keep its 120-second timeout throughout. For work under 30 seconds, [stage and compare](../first-worker-package/README.md#take-a-finished-calculation-to-a-serverless-app). Require `matchesSavedResult: true`. Stop if the comparison also returns `hostedTrialIssue`.
2. Copy [report.mjs](report.mjs), [hosted.mjs](../bring-a-job/hosted.mjs) and [check-job-input.mjs](../check-job-input.mjs) into your app with the same `examples/` paths. Check for existing files first. Copy the three files by name. Leave the rehearsal’s `node_modules` behind.

### Check the app SDK before signing up

Run your app on Node 24.24+ on 24.x or 26.15.1+ on 26.x. For a new app, install **`@primitivesystemsdev/sdk@0.2.5`** in production. With `engine-strict` enabled, npm rejects SDK 0.2.3 on Node 26.

Already using 0.2.4 or 0.2.5? Keep it and skip the install. On Node 24 you can also keep 0.2.3.

Keep the examples checkout and deployment CLI on Node 24.24+ on 24.x. The standalone rehearsal ZIP includes SDK 0.2.4 and also works on Node 26.15.1+ on 26.x. The signed CLI release includes a different package, `@primitivesystems/sdk`.

For a new app, run this from the app root with permission.

```sh
npm install --ignore-scripts --save-prod --save-exact @primitivesystemsdev/sdk@0.2.5
```

From the app root, using the app's Node version, check which SDK the helper loads and that it can read a run snapshot. The npm SDK 0.2.0 lacks `runs.snapshot`, which the helper needs to verify the result. This stays offline and needs no key. Stop unless you see `Ready to check receipts`.

```sh
(
  cd examples/bring-a-job &&
  node --input-type=module -e '
    import { readFileSync } from "node:fs";
    const entry = import.meta.resolve("@primitivesystemsdev/sdk");
    const { name, version } = JSON.parse(readFileSync(new URL("package.json", entry), "utf8"));
    const [major, minor, patch] = process.versions.node.split(".").map(Number);
    const newAppNode = (major === 24 && minor >= 24) ||
      (major === 26 && (minor > 15 || (minor === 15 && patch >= 1)));
    const supported = newAppNode && (version === "0.2.5" || version === "0.2.4" ||
      (version === "0.2.3" && major === 24));
    if (name !== "@primitivesystemsdev/sdk" || !supported) {
      throw Error("Unsupported SDK " + version + " on Node " + process.versions.node + " at " + entry);
    }
    const { Jobs } = await import(entry);
    const jobs = new Jobs({ baseUrl: "https://primitivesystems.dev" });
    if (typeof jobs.runs.snapshot !== "function") throw Error("Check the app SDK version");
    console.log("Ready to check receipts with SDK " + version);
  '
)
```

If the check fails or shows a different version than expected, look for a nested install beside the helper. It can override the app dependency. If you copied the rehearsal’s `node_modules` by mistake, move that copy outside the app and repeat the check.

### Deploy and save the review

New to Primitive? [Sign up](https://primitivesystems.dev/signup), verify your email and [create a project](https://primitivesystems.dev/docs). Choose **development**. Check workspace credit and code deployment access before uploading.

Already have a matching validation and offline preview for this stage? Skip to saving the local answer.

Otherwise, stay in the shell with your original `scratch` and `stage`. Use CLI 0.2.0 on Node 24.24+ on 24.x even if your app runs Node 26. Read `job` in the successful local comparison and `timeoutSeconds` in the matching `jobs/<job>.json`. Run only the build block in the linked guide. Leave the staged files unchanged.

- For [the named report](report.test.mjs), replace `jobs/measure.ts` with `jobs/latency-audit.ts` in both `validate` and `deploy --dry-run`. For another job, use its own entry file in both places.
- At 30 seconds, use the [30-second build](../first-worker-package/README.md#check-a-30-second-job-locally). Leave out `--timeout-seconds`.
- At 31 to 120 seconds, use the [longer build](../first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds). Match the manifest in `--check-preview`. For 60 seconds, replace `--timeout-seconds 120` with `--timeout-seconds 60`. Set `--max-credit-micro-usd` to your own limit.

Stop if either preview fails or the checker reports a mismatch.

**Started with the [November CSV](../bring-a-job/CSV.md#save-one-local-answer)?** Stay in the Next.js app root after checking the SDK. The worker and `sample.json` are still in the private `balance-trial` folder. In the [Save the answer](../bring-a-job/TERMINAL.md#save-the-answer) setup block, replace `app=$(pwd -P)` with `app="${scratch:?}"` and use `local_id=balances-26`. Keep `trial=''`. Leave the queue outside your app.

For every Next.js trial, [save the local answer](../bring-a-job/TERMINAL.md#save-the-answer) with `trial=''`, your original `local_id`, `input_file` and your credit limit. Keep the exact input bytes, even for a list. Check the job, timeout, estimate and destination. Deploy **only with upload and activation approval**. Follow [Review one run](../bring-a-job/TERMINAL.md#review-one-run) through the receipt and hash checks, then return here. Never submit from the terminal alongside this app.

Apply [schema.sql](schema.sql) once in a private staging database. Use your existing `pg` pool on the primary. Give both roles SELECT on `report_trials`, the operator INSERT and the app UPDATE on the `receipt` column only. Commit each statement before returning. Never wrap an action in a transaction.

Save this as `prepare.mjs` at the app root. Adapt the pool import. Keep it out of Server Actions. Run `prepare` once as the trusted operator. In that shell, set `TEST_OWNER_ID` to the stable internal owner ID of one authorized test account. Keep `local_id` set to the original request ID. This stores the exact input, local answer and review in your database without calling Primitive. Pass the original `result.json` bytes to `parseSavedAnswer` so a restored file with repeated fields stops the check.

```js
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pool } from "./server/db.mjs";
import { checkOriginal, parseSavedAnswer, prepareReport, recoverReview } from "./examples/next-hosted-report/report.mjs";

const [mode, dir, input, owner, id] = process.argv.slice(2);
if (process.argv.length !== 7 || !["prepare", "recover", "check"].includes(mode)) {
  throw Error("Choose prepare, recover or check and supply the records, input, owner and request ID.");
}
const query = pool.query.bind(pool);
const read = name => JSON.parse(readFileSync(join(dir, name + ".json")));
try {
  const sample = {
    owner, id, workspaceId: process.env.JOBS_WORKSPACE_ID, projectId: process.env.JOBS_PROJECT_ID,
    originalBytes: readFileSync(input), savedResult: parseSavedAnswer(readFileSync(join(dir, "result.json"))),
    comparison: read("comparison"), preview: read("preview"), deployed: read("deployed"),
  };
  if (mode === "check") {
    const { status, verifiedCostMicroUsd } = await checkOriginal(
      query, sample, process.env.TEST_REVIEW_SHA256, process.env.JOBS_READ_KEY
    );
    console.log(JSON.stringify({ status, verifiedCostMicroUsd }));
    if (status !== "matched") process.exitCode = 1;
  } else {
    const operation = mode === "recover" ? recoverReview : prepareReport;
    console.log(await operation(query, sample));
  }
} catch {
  throw Error("Check the original files and database. Do not prepare another request.");
} finally {
  await pool.end();
}
```

```sh
node prepare.mjs prepare "${records:?}" "${input_file:?}" "${TEST_OWNER_ID:?}" "${local_id:?}"
```

Keep the review private. Retain its `reviewSha256`, owner, request ID, workspace and project in the separate approval record. Verify the owner and request ID you passed in, both hashes, project, version, bundle and reservation. With the saved `usage-usd-1` rate, add 60 seconds to the timeout and multiply by 100 micro-USD. A 30-second job reserves 9,000 micro-USD (0.9 US cents) and a 120-second job reserves 18,000 (1.8 US cents). Check the exact `maxCreditMicroUsd` before granting approval. The active version and price can change after checks. Stop if you need a hard guarantee.

### Recover a review before approval

Use this **only if nobody has tried to approve**. A `prepared` row can still exist while an approval is in progress. If unsure, [check the report](#check-after-a-lost-approval-reply) instead.

As the trusted operator, use the script above with the original database, records, input, workspace, project, owner and request ID. A SELECT-only connection to the primary is enough.

```sh
node prepare.mjs recover "${records:?}" "${input_file:?}" "${TEST_OWNER_ID:?}" "${local_id:?}"
```

This reads the saved row and checks the original bytes, answer and terms. It returns the same review and digest without writing, generating another key, calling Primitive or approving a run. It does not refresh the estimate. Verify the terms again. If recovery fails, stop and check the original records. Never prepare a replacement to recover a review.

### Show the terms before approval

Use this only for the test operator, before anyone tries to approve. If a click
or reply is uncertain, [check the original report](#check-after-a-lost-approval-reply).
A prepared row can still have an approval in progress.

In a private staging copy of your app, put [Review.jsx](Review.jsx) beside
[report.mjs](report.mjs). Call the helper from an existing protected, uncached
Server Component on the Node.js runtime. It checks the original row against the operator’s records.
It never submits, requests a fresh price or shows the input or answer.

[No shared disk?](#review-without-a-shared-disk) Replace the file loader below.
Use the operator’s original owner, request ID, workspace and project.
Supply them only from trusted server configuration. Use a SELECT-only
pool on the primary. Adapt the imports and implement `authorizeReview(id)` first.
On each call, check the current signed-in test operator, membership and permission
to review that request. Return the stable owner ID only if no approval was
attempted. Return `null` if unsure. Check again after the database read.
Never use a URL parameter or environment value as proof of identity.

```jsx
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pool } from "@/server/db.mjs";
import { authorizeReview } from "@/server/access.mjs";
import { parseSavedAnswer } from "@/examples/next-hosted-report/report.mjs";
import { reviewTerms } from "@/examples/next-hosted-report/Review.jsx";

export default async function OperatorReview() {
  const { TEST_OWNER_ID: owner, REVIEW_ID: id, REVIEW_RECORDS: dir, REVIEW_INPUT: input } = process.env;
  return reviewTerms({
    owner, id, authorize: authorizeReview, query: pool.query.bind(pool),
    loadSample() {
      const read = name => JSON.parse(readFileSync(join(dir, name + ".json"), "utf8"));
      return {
        workspaceId: process.env.JOBS_WORKSPACE_ID, projectId: process.env.JOBS_PROJECT_ID,
        originalBytes: readFileSync(input), savedResult: parseSavedAnswer(readFileSync(join(dir, "result.json"))),
        comparison: read("comparison"), preview: read("preview"), deployed: read("deployed"),
      };
    },
  });
}
```

Set `REVIEW_ID` to `local_id`. For the file loader, set `REVIEW_RECORDS` to the absolute `records`
directory and `REVIEW_INPUT` to the absolute `input_file` path. Keep the files
outside the served tree. Keep the view out of client components and logs.
Remove it on sign-out or account change. If recovery or authorization fails,
stop. The [terminal command](#recover-a-review-before-approval) remains available
to an authorized operator without a web view.

#### Review without a shared disk

Keep the input and answer on the operator’s machine and in the prepared row.
On the app server, set `TEST_OWNER_ID`, `REVIEW_ID`, `JOBS_WORKSPACE_ID` and
`JOBS_PROJECT_ID` for that request. Pin `TEST_REVIEW_SHA256` from the operator’s
separately retained preparation output. Never take it from the row or browser.

After checking for secrets, put only the original `comparison.json`,
`preview.json` and `deployed.json` from the private records folder in the
three server-only settings below, each as JSON text. Keep the session checks.
Remove the file imports, paths and `parseSavedAnswer`. Replace `loadSample`
with this property inside `reviewTerms`.

```js
loadHandoff() {
  return {
    workspaceId: process.env.JOBS_WORKSPACE_ID, projectId: process.env.JOBS_PROJECT_ID,
    reviewSha256: process.env.TEST_REVIEW_SHA256,
    comparison: JSON.parse(process.env.REVIEW_COMPARISON),
    preview: JSON.parse(process.env.REVIEW_PREVIEW),
    deployed: JSON.parse(process.env.REVIEW_DEPLOYED),
  };
},
```

This view reads the stored input and answer and checks the same deployment
and exact prepared receipt. It needs no Primitive key and grants no approval.
It refuses the optional spend panel, a second loader or a changed review.
If the preparation digest is missing, [recover it on the operator’s machine](#recover-a-review-before-approval)
only if nobody tried to approve. Otherwise check the original request.

## Wire the two actions

Use the Node.js runtime. In `app/actions.js`, adapt the imports and implement `authorizeReport(id, action)` on your server. Check the current session, membership and permission for this request every time. Restrict approval to the test operator. Return `null` on denial or `{ owner, apiKey }` from server records. Under **Key permissions** in the same development project, choose **Read and run** for the `approve` key and **Read only** for the `check` key. Keep the keys, records, database and helper out of client code and logs.

```js
"use server";

import { pool } from "../server/db.mjs";
import { authorizeReport } from "../server/access.mjs";
import { reportActions } from "../examples/next-hosted-report/report.mjs";

const actions = reportActions(pool.query.bind(pool), authorizeReport);

export async function approve(id, reviewSha256) {
  return actions.approve(id, reviewSha256);
}

export async function check(id) {
  return actions.check(id);
}
```

[Show the reviewed terms](#show-the-terms-before-approval) to the operator. Only on an explicit **spend credit** click, call `approve(id, reviewSha256)` with that exact digest. Whether you see `accepted`, `check`, `blocked`, a timeout or no reply, call only `check(id)` afterward. Keep the page private and uncached.

- If approval returned `blocked` or `check`, keep the row. Check the original input and saved answer against the review. The action checks both again when claiming the request. Never approve again to check.
- `pending` means check again later. Only `matched` returns the saved answer, after comparing the hosted result and checking evidence.
- `unknown` means the app claimed the request but lacks a confirmed receipt. Keep the row, reconcile in Runs and never resend or infer a match from timing.
- `missing`, `prepared` or `unverified` means check access and the original records. If the database answer changed after acceptance, even if it still parses to the same value, leave the row intact and [check the original answer](#check-the-original-answer-after-submission). Stop on `failed` or `different`.

If a run was accepted with an older SDK, keep the row. [Check the app SDK](#check-the-app-sdk-before-signing-up), rebuild and restart the app with a version that passes, then call only `check(id)` with the original ID.

Never delete a claim to retry. This example tests one known input. It doesn’t establish that other inputs will finish within the reviewed timeout.

### Optional spend button for the test operator

Use this only with the original file-based review. For a request nobody has tried to approve, copy [Approval.jsx](Approval.jsx) and [Trial.jsx](Trial.jsx) beside `app/actions.js`. In the protected `OperatorReview` component, import `Approval` and both actions.

```jsx
import Approval from "@/app/Approval.jsx";
import { approve, check } from "@/app/actions.js";
```

Set `viewKey` to a nonempty, non-secret string that changes when the account or permissions change. Add this property to the existing `reviewTerms({ ... })` call. Keep the server checks and remove the panel when access changes.

```jsx
approval: { Panel: Approval, viewKey, approveAction: approve, checkAction: check },
```

The button uses the request ID, digest and estimated hold from that recovered review. Verify the terms before checking the box. Clicking **Spend credit** closes approval immediately, even if no reply arrives. **Check report** reads the original request. A history restore closes the panel. A fresh page can lose the local lock. After a reload, timeout or any doubt, [use the check-only view](#check-after-a-lost-approval-reply). Never offer approval again to recover a result.

### Check after a lost approval reply

A paid run may already have started. Reopen the original report under the same account. Show **Check report** without a spend button. Each click calls `check(id)` once. The panel never submits or polls.

Copy [Trial.jsx](Trial.jsx) beside `app/actions.js`. Use it in your private report view with the original request ID and your app’s live access state.

```jsx
"use client";

import { check } from "./actions";
import Trial from "./Trial";

export function SavedReport({ requestId, canRead, viewKey }) {
  if (canRead !== true) return null;
  return <Trial id={requestId} viewKey={viewKey} checkAction={check} />;
}
```

Set `canRead` only while the current user can read this request. Clear it on sign-out and while permissions are loading. Change `viewKey` on sign-in, account switches and membership changes, even when the request ID stays the same. Use a non-secret string such as your UI’s access revision.

These changes clear the old answer and discard late replies. So does hiding the panel with React Activity. It returns clean and waits for a click. This only controls what the page shows. The Server Action must check permission on every call.

After 30 seconds without a reply, the panel lets you check again. The first check isn't canceled. Its reply can still appear until you click again, hide the panel or change the view. Next.js may queue the new check behind the stalled one. If it also stalls, reload the page and check the same request. Server work may continue after a reload, but `check` never submits a job.

Keep session tokens, API keys, reviews and receipts off this page.

### Download an inline CSV

Does your function return a CSV string? The panel shows JSON with quotes and escaped newlines. To get the original UTF-8 bytes, use the same approved request. The [checkout test](report.test.mjs) saves the [November extract](../bring-a-job/CSV.md) with `save-text.mjs`, drops the simulated approval reply and checks all 61,049 bytes. The JSON answer is 63,762 bytes. For answers over 65,536 JSON bytes, stay on the [file path](../first-export/COMPARE.md).

After any approval attempt, use only the original ID. For a new trial with your own function and small synthetic snapshot, [save and compare locally](../bring-a-job/CSV.md#save-one-local-answer), then [prepare once](#prepare-your-report-once) in the app. Skip terminal submission.

In an unused `app/api/reports/[id]/csv/route.js`, adapt these server imports. Use a SELECT-only connection and the current checkout’s [report.mjs](report.mjs).

```js
import { pool } from "@/server/db.mjs";
import { authorizeCsv } from "@/server/access.mjs";
import { reportActions } from "@/examples/next-hosted-report/report.mjs";

export async function GET(_request, { params }) {
  const { id } = await params;
  return reportActions(pool.query.bind(pool), authorizeCsv).downloadCsv(id);
}
```

Implement `authorizeCsv(id, action)` to return `null` unless `action === "csv"` and the current session may download this entire export. The helper checks access again after the SDK read. Return `{ owner, apiKey, csvReviewSha256 }` with a **read-only** key and the `reviewSha256` recorded at approval for this CSV. Never take those values from the caller.

For a known CSV on a root-mounted app, opt in on the [check-only view](#check-after-a-lost-approval-reply). Keep its `canRead` guard and use the updated [Trial.jsx](Trial.jsx).

```jsx
return <Trial id={requestId} viewKey={viewKey} checkAction={check} offerCsv />;
```

After **Check report** matches a string, **Download report.csv** links to the GET route. It reads the request again only when clicked. The check still returns the entire answer to the browser.

A match downloads `report.csv`. HTTP 404 or 409 returns only a status. For `pending`, check the same URL later. Otherwise [check the original records](#wire-the-two-actions). Never approve again to get the file.

### Check the original answer after submission

**No longer have the local files?** If the app kept the accepted request, [check the saved app record](#check-the-saved-app-record) with the separately retained approval. Never prepare a replacement to check a charge.

A trusted operator can check the settled charge and compare the original private `result.json` with the **already accepted** run. This also works if the database answer changed. Keep the row intact. Use the current checkout’s [report.mjs](report.mjs), [hosted.mjs](../bring-a-job/hosted.mjs) and the updated `prepare.mjs` above. Never expose this command as a Server Action or accept a file from the browser.

Confirm the owner's current access and your permission to check this request. Use a SELECT-only connection to the same primary, the original records, input, owner, request ID and project settings. Set `TEST_REVIEW_SHA256` to the exact digest recorded at approval. Inject a **Read only** development key as `JOBS_READ_KEY` through your secret manager. Keep tracing off.

```sh
node prepare.mjs check "${records:?}" "${input_file:?}" "${TEST_OWNER_ID:?}" "${local_id:?}"
```

Clear the key immediately with `unset JOBS_READ_KEY`. Only `matched` exits zero and confirms the original local answer. On `matched` or `different`, compare `verifiedCostMicroUsd` with your reviewed `maxCreditMicroUsd`. An absent amount means the charge is unverified. The command leaves the app row unchanged and the Server Action keeps billing details private. For `pending`, check later. Otherwise stop and investigate the original records and Runs. Never approve again to recover a result.

### Check the saved app record

Use this from a private operator task when the staging files are gone. Keep it out of Server Actions. Use a SELECT-only pool on the same primary and the current [report.mjs](report.mjs).

Implement `authorizeCharge(id)` on the server. Each time, check the operator's current permission to see this charge and the separate approval record for this owner and request. Return `null` on doubt. Otherwise supply `{ owner, workspaceId, projectId, reviewSha256, apiKey }` using the identities and digest kept at approval and a **Read only** key. Never derive approval from the app row or a caller's digest.

```js
import { checkRecorded } from "./examples/next-hosted-report/report.mjs";

const { status, verifiedCostMicroUsd } = await checkRecorded(
  pool.query.bind(pool), authorizeCharge, originalRequestId
);
```

The helper checks the row's input and answer against that approval, reads the accepted run and verifies its evidence. It checks access again before returning. Only `matched` confirms the answer. Both `matched` and `different` can show the settled cost for this run. Don't treat the estimated hold as the charge or a missing amount as zero. For `pending`, check later. On any doubt, keep the records and reconcile in Runs. Don't resubmit.
