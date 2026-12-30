# Run a 45-second TypeScript report from TanStack Start

**Already clicked approve or unsure?** Open the original report as the same user and [check the saved request](#check-after-a-lost-reply). Skip setup and approval. If you submitted from a terminal, [check those records](../bring-a-job/TERMINAL.md#read-the-original-records) instead.

Your web request times out after ten seconds. Your stock forecast takes 45. If you can send a small snapshot of demand and inventory, Primitive can run the calculation after the request ends. Start keeps the session and stores the receipt in PostgreSQL. You don't need a second process polling your database.

If the calculation needs live orders, API calls or native tools, [run your own worker](../tanstack-postgres/README.md). Keep a queue that already meets your deadline.

## Try the calculation locally

Use a trusted, deterministic TypeScript function with small, non-sensitive JSON. No account or upload needed for this step.

- **No function yet?** [Run the stock forecast](../first-worker-package/README.md#forecast-stock-for-a-serverless-app). The sample counts 623 stockouts in 10,000 simulated months. It runs quickly. Keep `forecast-worker/` for the [optional development comparison](#prepare-one-development-comparison).
- **Have a report?** [Save and finish one request](../first-worker-package/README.md#create-the-worker) with the version in the linked commands. The `--try-function` preview removes its temporary queue. Use the saved ID (`report-1` in the example) and unchanged `sample.json`.
  For a 45-second report, [stage and compare the saved request](../first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds) with the same 120-second limit throughout. For work under 30 seconds, [use the shorter example](../first-worker-package/README.md#take-a-finished-calculation-to-a-serverless-app).

Look for `"matchesSavedResult":true` in the comparison. Stop on an error or `hostedTrialIssue`, even on exit 0. This trial accepts a non-null inline answer up to 64 KiB without a file reference. Keep the worker, original input bytes, request ID and comparison.

## What if the approval reply never comes back?

Try it with a sample report before connecting your app. Use macOS or Linux. Pick one path.

**Without npm on Node 24.24+ (24.x).** Download [`start-offline-222ee508.zip`](https://github.com/primitivesystemsdev/examples/releases/tag/start-offline-222ee508) and verify the SHA-256 below. Extract it outside your app, keep `node_modules` in place and review `START.md` and the script. From the extracted `start-offline/` folder run

```sh
node examples/tanstack-hosted-report/rehearse.mjs
```

ZIP SHA-256 `053e2c5c554b96010eb17e4ac171188363012593220ffbb7519ca28781729dcf`

This ZIP contains only the lost-reply exercise. For the [changed-answer exercise](#what-if-the-saved-answer-changes-before-approval), use the source below.

**From source.** Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. In a fresh examples checkout, review [the rehearsal](rehearse.mjs). From the repository root, install the SDK for the helper only, then run the exercise. If you already have SDK 0.2.3 in the checkout on Node 24, you can skip the install.

```sh
npm install --prefix examples/bring-a-job --workspaces=false --ignore-scripts --no-save --package-lock=false @primitivesystemsdev/sdk@0.2.4 &&
node examples/tanstack-hosted-report/rehearse.mjs
```

The forecast runs locally. The handler records one simulated submission and the reply gets dropped. A new process opens the database read-only. Another user sees no report. The original owner checks `report-1` and sees `pending`, then `matched`, with 623 stockouts and a total shortfall of 9,774 units.

The exercise uses temporary SQLite, a simulated session and simulated service replies. It needs no key or credit. To check a real approval, [open the original request](#check-after-a-lost-reply).

### What if the saved answer changes before approval?

What if you reviewed 623 stockouts but the stored answer now says 624? After the source setup above, try approving that changed answer with the original review. This creates a separate temporary database.

```sh
node examples/tanstack-hosted-report/rehearse.mjs --changed-answer
```

Expect exit 0 and this last line.

```text
Approval returned blocked. No SDK requests. Receipt and original input unchanged.
```

The Start handler receives the simulated approval but stops before contacting Primitive. If the changed answer reaches the SDK, check that you copied the matching [receipt operations](../next-hosted-report/report.mjs).

In a real app, a blocked approval alone cannot rule out an earlier submission. Keep the row and [check the original request](#check-after-a-lost-reply). Don't reset it or approve again.

## Add the Start route

Use a TanStack Start React app with **Node 24.24+ on 24.x or 26.15.1+ on 26.x**, file routing under `src/routes`, and an unused `/api/report-trials` path at the site root. The example uses React 19 and TanStack Start 1.170.1. Use your existing server-side `pg` pool on the primary.

A new app needs SDK 0.2.4. An app already working on Node 24 with 0.2.3 can keep it. Keep root package installs in the examples checkout and the deployment CLI on Node 24.24+ on 24.x. The source rehearsal above installs only under `examples/bring-a-job`.

Copy only the files below into the app, by name. Leave every `node_modules` folder behind, since a copied rehearsal SDK can override the app's. Check for conflicts first. Keep the relative paths, including the shared files under `next-hosted-report`. They don't import Next.js.

| Source | Destination from the app root |
| --- | --- |
| [Server route](api.report-trials.ts) | `src/routes/api.report-trials.ts` |
| [Access adapter](report-trials.server.ts) | `src/lib/report-trials.server.ts` |
| [Handler](trials.server.mjs), [types](trials.server.d.mts) and [test](trials.server.test.mjs) | `examples/tanstack-hosted-report/` |
| [Panel](TrialPanel.jsx) and [types](TrialPanel.d.ts) | `examples/tanstack-hosted-report/` |
| [Receipt operations](../next-hosted-report/report.mjs) and [result view](../next-hosted-report/Trial.jsx) | `examples/next-hosted-report/` |
| [Hosted comparison](../bring-a-job/hosted.mjs) | `examples/bring-a-job/hosted.mjs` |
| [Input checker](../check-job-input.mjs) | `examples/check-job-input.mjs` |

[Install and check the app SDK](../next-hosted-report/README.md#check-the-app-sdk-before-signing-up) at `@primitivesystemsdev/sdk@0.2.4`. If you're keeping 0.2.3 on Node 24, run only the check. It shows whether the helper loads a supported SDK. From the app root, test the route's request checks without keys, a database or a hosted call.

```sh
node --test examples/tanstack-hosted-report/trials.server.test.mjs
```

Expect two passing tests. Now adapt the database and permission imports in `src/lib/report-trials.server.ts`.

- `./db.server` exports `pool`. Commit every statement before returning. Never wrap approval in a transaction that could roll back after a paid submission.
- `./permissions.server` exports `authorizedReportOwner(request)`. Recheck the session, membership and report permission on every call, including repeated calls during one request. Return the same stable, account-and-user-specific owner key used at preparation, or `null`. Never accept it from the browser.

Set `REPORT_ORIGIN` on the server to your exact public origin, for example `https://orders.example`, without a trailing slash. Keep the route same-origin. It accepts a JSON POST of at most 512 bytes. A check sends only `{"action":"check","id":"report-1"}`. The route reads the saved row for that owner and ID. It never takes a job, input or destination from the client.

## Prepare one development comparison

Skip this section if you only want the offline test. The hosted path uploads code and can spend workspace credit. Get separate permission to deploy the code and to run the job. For this trial use a development project, one attempt and a 30–120 second timeout.

**Using the npm forecast?** Its saved ID is `demo-1` and the stage is inside `forecast-worker/`. If you may have uploaded, [check that deployment](../bring-a-job/TERMINAL.md#check-an-interrupted-upload) and stop. Already built both offline previews? [Reuse them](../bring-a-job/TERMINAL.md#reuse-the-npm-forecast) and skip the first build below.

For a **first forecast build**, use Bash or Zsh in the original parent directory after the local match. This reads the saved answer without running the forecast again.

```sh
unset scratch stage
cd ./forecast-worker &&
  test -s review/comparison.json &&
  node first-job/worker.mjs result-checked demo-1 < sample.json &&
  scratch=$(pwd -P) &&
  stage="$scratch/review"
```

Stop on error or if the sample differs from `{"trials":10000,"stockouts":623,"totalShortfall":9774}`. In that shell, run the [30-second local build](../first-worker-package/README.md#check-a-30-second-job-locally) once.

For either forecast path, stay in `forecast-worker/` for step 1. In [Save the answer](../bring-a-job/TERMINAL.md#save-the-answer), set `local_id=demo-1` and `trial=''` to skip the terminal helper.

1. Follow [Deploy and save the review](../next-hosted-report/README.md#deploy-and-save-the-review) through the CLI 0.2.0 preview and deployment receipt checks. Use Node 24.24+ on 24.x for the CLI. Stop before submitting. Keep the same records and do not also run the job from the terminal.
2. In a private staging database apply [schema.sql](../next-hosted-report/schema.sql) once, then [approval.sql](approval.sql) once as administrator. Use separate roles. The app needs `SELECT` and `UPDATE (receipt)` only on `report_trials`. Give the preparation role `SELECT` and `INSERT (owner_id, request_id, original, answer, receipt)` only. Reserve changes to `spend_review_sha256` for the administrator.
3. Return to the Start app root in the same shell. Keep the absolute `records` and `input_file` paths and `local_id`. Use the [operator script](../next-hosted-report/README.md#deploy-and-save-the-review) from that same section with the preparation role. Set `TEST_OWNER_ID` to the test operator's internal owner key. Prepare once using the original ID and input. Keep the review private. If the output was lost **before any approval attempt**, [recover the original review](../next-hosted-report/README.md#recover-a-review-before-approval). Never prepare a second row to recover a reply.
4. In that development project create a **Read only** key for `REPORT_TRIAL_READ_KEY`. Leave `REPORT_TRIAL_RUN_KEY` unset for checks alone. Only the approving server needs a separate **Read and run** key for it. Keep both in server secrets, out of client bundles and logs.

## Check after a lost reply

On a private, uncached page, restore the original ID from the signed-in user's server record. For example, from a route directly under `src/routes/` render this view.

```tsx
import TrialPanel from "../../examples/tanstack-hosted-report/TrialPanel.jsx"

export function SavedReport({ id, viewKey }: { id: string, viewKey: string | null }) {
  return <TrialPanel id={id} viewKey={viewKey} />
}
```

Use a non-secret `viewKey` that changes with the signed-in view. Set it to `null` while access is uncertain or the user is signed out. Never pass a session token. Clear any cached view on account changes.

Choose **Check report**. This reads the existing request. Only a verified match shows the saved answer.

| Result | Next step |
| --- | --- |
| Pending | Check the same request later. |
| Claimed without a confirmed receipt | Keep the row. Reconcile in Runs. Never resend. |
| No claim recorded, unavailable or unverified | Check the original ID, access and records. An approval could still be in flight. |
| Failed or different | Stop and inspect the original run. |

## Approve once

Only offer this on the first, private operator view, before any attempt. Verify the saved input and answer hashes, project, version, bundle, timeout and credit estimate. At the saved `usage-usd-1` rate, the 120-second job reserves 180 seconds, or USD 0.018. Rates and the active version may change after the checks. Stop if you need a guaranteed ceiling.

1. Have the administrator use the commented grant in [approval.sql](approval.sql) with the exact operator, ID and review digest. Expect one updated row. A grant alone starts nothing.
2. [Load the saved terms](#show-the-first-review) for the signed-in operator. Stop if they are unavailable.
3. Review the terms, tick the box and choose **Approve one paid run**. The server checks permission again. PostgreSQL consumes the grant as the request is claimed, before submission. The administrator can withdraw an unused grant. Withdrawal after a committed claim cannot cancel a run.
4. After any attempt, timeout or refresh, render the [check-only view](#check-after-a-lost-reply). A check also closes approval in the current panel. Never infer permission to retry from the state of a button.

### Show the first review

Only before any possible approval, set `REVIEW_ID` to the original `local_id` and `TEST_REVIEW_SHA256` to the `reviewSha256` you recorded at preparation. Use private server settings. Keep the original files with the operator. Never take the ID or digest from the browser.

On the first private, uncached operator view call `const offer = await loadFirstReview(request)` from protected server code using the current request and [your access adapter](report-trials.server.ts). It checks the operator and grant, compares the saved plan, input and answer to the review, then checks access again. It makes no Primitive call and leaves the grant intact.

If `offer` is null, stop and check access, the grant and the original records. Otherwise pass only the returned ID and terms to the panel with your [current view key](#check-after-a-lost-reply).

```tsx
<TrialPanel id={offer.id} viewKey={viewKey} review={offer.review} />
```

Keep the owner, receipt and keys on the server. Don’t cache the offer. A grant can still exist while an approval is in progress. After a refresh or any uncertainty, skip the loader and [check the original report](#check-after-a-lost-reply).
