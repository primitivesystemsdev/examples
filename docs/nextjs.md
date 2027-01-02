# Move a slow Next.js export out of the request

Save the request, return a receipt and let a worker finish the report. Keep the owner check in your app.

**Already sent a request?** Check it before any setup. Never start a second run to find out what happened.

| You used | Check the original |
| --- | --- |
| Approved PDF for an account | [Check the original revision](../examples/statement-pdf/hosted.md#check-a-statement-from-the-account-page). A pending 202 has no file. |
| PostgreSQL query for a billing statement | [Check the saved count from another device](../examples/next-postgres/bills/README.md#check-from-another-tab-or-device) with `checkBills(id)`. Keep the same cutoff, owner, query and worker. |
| Support ticket report | [Use GET for the original report ID](../examples/next-postgres/backlog/README.md#check-the-request). Keep the same account, cutoff and worker. |
| Monthly PostgreSQL route | As the same user, [confirm the original ID and month](../examples/next-postgres/README.md#check-an-existing-report-in-your-app). Keep the original route, whether it uses `/reports` or `/api/reports`. |
| Vercel Workflow returned `still_pending` | [Call `checkSaved(owner, request)`](../workflow-devkit/README.md#the-workflow-finished-did-the-job) with the session owner and original request ID. Check `outcome` even on HTTP 200. |
| Hosted Server Action | Call only [`check(id)`](../examples/next-hosted-report/README.md#wire-the-two-actions) with its request ID. |
| Hosted terminal trial | [Inspect the original records folder](../examples/first-worker-package/README.md#recover-a-saved-run-id-after-a-lost-reply) for its run ID. |
| Local CSV app | Reopen your `/?request=…` link in the original checkout and browser session. [Find a request without the link](#try-the-private-csv-app-locally). |
| Next.js sales example (`sales-1`) | From the original starter root, run `node sales/read-total.mjs`. Keep the original queue, helper and input. |
| Local `first-job/` or named worker | In the original project, [run `confirm`](../examples/first-worker-package/README.md#did-my-request-save) with that worker's own folder, ID and exact input file. For a worker named `report`, that could be `node first-job-report/worker.mjs confirm report-1 < sample.json`. Another folder has a different queue. |
| Two-month local check | [Confirm `november`](../examples/bring-a-job/ORDERS.md#check-the-original) in its original folder. |
| `submitDemo` below | Look up its saved run ID. If you have none, [follow the lost-response rules](#submit-and-recover). |

## Choose where to start

- **Just logging a request?** Use [`after()` from `next/server`](../examples/next-postgres/after/README.md) if a missed log line is fine and the work fits the route’s time limit. No extra dependency needed.
- **Starting a new Next.js app?** [Try a private CSV export with Create Next App](#create-a-new-app-with-request-links). Close the tab and come back to the same request. The worker runs locally with SQLite.
- **Need the report after a restart?** [Save the request in PostgreSQL before returning 202](../examples/next-postgres/README.md). A separate worker can read the live orders even if `after()` never runs. [Stop the app just after 202](https://primitivesystemsdev.github.io/examples/after/) in the browser simulation or [run it offline](../worker-pilot/after/README.md).
- **Already using Vercel Workflow?** Keep the calculation in a step if it fits. For a bounded TypeScript calculation that needs a separate worker, [try the late report example](inventory.md#what-if-vercel-workflow-finishes-before-the-report). After three polls the workflow can finish while the job is still running. The test runs the Workflow SDK with simulated job replies and no paid execution.

**Does the PDF have to match what the customer approved?** Keep that revision
when rows change. With [the local SQLite demo](https://github.com/primitivesystemsdev/examples/releases/tag/statement-local-ccc7c658),
lose the POST reply, find the same job and open its 50-page PDF.
For a hosted worker, [try the PostgreSQL route and download button](https://github.com/primitivesystemsdev/examples/releases/tag/statement-button-cfba2bea)
with a simulated job, or [add just the React button](../examples/statement-pdf/next/DOWNLOAD.md)
if the app already has the GET route.

**Does a slow Server Action import a helper?** [Time just the calculation](#time-the-calculation-in-your-app) before choosing a queue. If the calculation is fast, measure the query and the rest of the request.

**Importing a CSV in batches?** [Try the progress route](../examples/csv-import-worker/stream/next/README.md#try-the-handler-first) before adding a button. After a lost reply the route still shows 500 invoices. Repeating the approval leaves it at 500. Invoice 501 needs a separate approval.

**Need your own SQL?** Try a [Route Handler for unanswered support tickets](../examples/next-postgres/backlog/README.md) or [count overdue bills from a Server Action](../examples/next-postgres/bills/README.md). The browser sends only the report or statement ID. The app supplies the approved cutoff and owner. A separate worker runs your query on the same PostgreSQL primary.

First decide when the report should read its orders. Suppose November has orders of 1,050 and 200 cents when a manager approves the report, and a 300-cent November order is added before a worker picks it up. This small simulation prints `{"snapshot":1250,"live":1550}`.

```sh
node -e 'const live = [1050, 200], snapshot = [...live], sum = rows => rows.reduce((a, b) => a + b)
live.push(300); console.log(JSON.stringify({ snapshot: sum(snapshot), live: sum(live) }))'
```

- **Keep the 1,250 cents that were approved.** Save the order rows and date range together at approval. Saving only the dates doesn't freeze the rows. Try the [two-month local check](../examples/bring-a-job/ORDERS.md) with its fixed synthetic orders. It needs no HTTP route or hosted run. Expect `{"cents":1250,"previousCents":1000,"changeCents":250}`.
- **Include the late order and report 1,550 cents.** Save the request and month, then let the [PostgreSQL worker](#read-live-postgresql-rows) read the orders at pickup. A retry can see newer rows. The sample worker flags orders to review, so adapt its query for monthly totals.

### Time the calculation in your app

Leave authentication and queries in Next.js. In the [Next.js sales starter](https://github.com/primitivesystemsdev/nextjs-background-jobs/tree/aae66c29719ebacef3db8a59ad6ff060b3c0bd4d), `buildReport` imports the page’s subtotal helper. Run from the project root with Node 24.24+ on 24.x and npm 11. Allow npm to fetch the CLI. No account or Next.js install is needed.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.61.2 --try-function './sales/report.ts#buildReport' < sales/sample.json
```

Expect `"mode":"review"`. The digest covers the entry file only. Review `sales/report.ts`, `sales/subtotal.mjs` and the synthetic input. The next command runs that code with your permissions and prints the result. Continue only after you approve it.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.61.2 --try-function './sales/report.ts#buildReport' --run-trusted --timing --timeout-ms 120000 < sales/sample.json
```

Expect `"totalCents":97059` across 200 batches. `calculationMs` measures one call after imports load, including waits. Keep short work inline if it fits under load and can stop on disconnect. To [try your own pure function](../examples/first-worker-package/README.md#try-your-function-before-choosing-a-queue), substitute its path, export name and synthetic JSON file in both commands. Use relative imports with extensions. Node won’t resolve `@/` aliases.

The trial normally removes its queue. If the app and worker share a private persistent disk, [show the saved total in Next.js](https://github.com/primitivesystemsdev/nextjs-background-jobs/blob/aae66c29719ebacef3db8a59ad6ff060b3c0bd4d/sales/README.md#show-the-saved-total-in-nextjs). Keep the helper with the app. The single-file comparison below can’t load it.

### Read live PostgreSQL rows

For an offline preview, download the [Next.js PostgreSQL client demo](https://github.com/primitivesystemsdev/examples/releases/tag/next-offline-c1dea2ef). Verify the ZIP against the published SHA-256, extract it outside your app and keep `node_modules/`. From `next-offline/` with Node 24.24+ on 24.x, run

```sh
unset NEXT_REPORT_TEST_SOCKET
node --test examples/next-postgres/client.test.mjs
```

Expect five checks with simulated requests and SQL. A customer asks for November’s orders. The reply disappears after the app saves the job. A new client finds the original request, even if the worker has yet to pick it up.

**Already have `postgres-worker/`?** Keep it and skip setup. [Check a saved request](../examples/next-postgres/README.md#check-an-existing-report-in-your-app) with its original ID, month and owner. For a pending report, [show a live update with server-sent events](../examples/next-postgres/watch/README.md). The event tells the page when to check again. Only the signed-in confirmation returns a result. [Try switching accounts just before confirmation](../examples/next-postgres/watch/README.md#try-a-lost-reply-offline) with five sample orders and no database.

For a new monthly sample worker, choose the Next.js 16 TypeScript package that serves the signed-in page with the report button, even if npm hoists the CLI. A separate API package can also return a valid plan. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x.

[Choose one route check](../examples/next-postgres/README.md#add-one-app-router-route). With permission to download the CLI, use npm 11 for the JSON plan. If you use Aider and already have this checkout beside your app, the local `/run` example starts at the Git root and prints a short decision. Keep private paths and output out of chat.

Both checks read names only. Stop on error or `REFUSED_*` (exit 2). An existing worker can return exit 0. Keep it and skip setup. In the JSON plan, `PLAN_REPORTS` suggests `/reports`. `PLAN_API_REPORTS` keeps your existing reports page and suggests `/api/reports`. Review configuration, middleware and rewrites yourself.

**Using Supabase Auth?** After fitting the templates and testing the handler, [seed local orders for the signed-in test user](../examples/next-postgres/README.md#supabase-auth) in place of the CLI’s database setup. The worker reads the orders for that UUID.

With permission to create files, run the linked guide’s `--fit-app` command in the same package. It checks the layout again and creates only `postgres-worker/`.

Stop on error or if the destinations differ from the plan. For `src/app/reports/page.tsx` or [one grouped page](../examples/next-postgres/README.md#keep-a-grouped-reports-page) like `src/app/(team)/reports/page.tsx`, expect the route template to point to `src/app/api/reports/[[...path]]/route.ts`. Keep the existing page. The three templates stay inactive. Leave the imports and `reportPath` as generated.

Review the files, then run `node --test postgres-worker/server/route.test.mjs` from the same package. Expect two passing tests with simulated storage. [Connect report access](../examples/next-postgres/README.md#connect-report-access) before copying files. For the standard `demo-alice` setup, [load both demo accounts and recover one report](../examples/next-postgres/README.md#lose-the-reply-on-purpose) in a disposable database. Your app and worker can run on different machines if both reach the same primary.

**Using earlier templates?** First Worker 0.70.0 with `--init --postgres --nextjs` leaves path edits to you. Skip setup and follow [manual placement](../examples/next-postgres/README.md#manual-template-placement) to keep an existing reports page. If you use `src/app/`, never create another `app/` at the root.

Keep a live query well under five minutes. For a [15-minute report](../examples/next-postgres/README.md#run-a-15-minute-report-from-nextjs), use a separate queue over a month frozen for every account. With Drizzle, [save the approval and job together](../examples/drizzle-report/README.md#connect-your-app).

### Run a self-contained TypeScript calculation

Download the [Server Action rehearsal ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/next-rehearsal-8e45f58f). Check its SHA-256 against `7d49ebf49a4204bd8e5624524045388e5f5ab07340b62ffc3630956163ddf2f6` before extracting it into an empty private folder outside your app. Keep the included `node_modules/`. From `next-rehearsal/` with Node 24.24+ on 24.x or 26.15.1+ on 26.x, run

```sh
unset NEXT_REPORT_TEST_SOCKET
node examples/next-hosted-report/report.test.mjs --rehearse
```

Expect **12 passing tests**. The rehearsal runs offline without an account or payment. It checks that the app can [read a prepared review](../examples/next-hosted-report/README.md#review-without-a-shared-disk) without a shared disk. A different preparation fails the operator’s digest check.

**Lost the approval reply?** Two approval attempts send one request to a local stub. After the browser loses the reply, a new action checks `report-1` and sees `pending`, then `matched`. Two of the 20 São Paulo requests were over budget.

In your app, [check the original request](../examples/next-hosted-report/README.md#check-after-a-lost-approval-reply) without approving again. If the run receipt is missing, stop at `unknown` and investigate.

Compare the simulated hold of 1.8 US cents with the settled cost of 0.6 cents. Incomplete evidence returns `unverified` without an amount.

The [nine-test ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/next-rehearsal-d89b4eea) includes the cost check. Its SHA-256 is `370f3cd7530d4ee10ac0e1325091aa412cc6e35cf49321f4841087040ceb4e45`. The [earlier eight-test ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/next-rehearsal-da4f39ba) covers the lost reply without this cost check. Its SHA-256 is `d147e5146d24cc6b54a3b9a445da343409d682b9e341f64c7a1548827907a20f`.

[Try the Server Actions](../examples/next-hosted-report/README.md#rehearse-a-lost-reply) for a small, non-sensitive snapshot that needs no database, secrets or network during calculation. Your app still needs durable receipt storage. For a paid development trial, [check your own calculation](#check-a-calculation-you-already-have) and use the [current server helper](../examples/next-hosted-report/report.mjs). Get separate approval to upload the code and to [send the reviewed input and spend credit](../examples/next-hosted-report/README.md#show-the-terms-before-approval).

### Not sure which fits?

Use npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x in an empty folder outside the kit. npm may download the CLI. The check runs offline and doesn't inspect your project.

```sh
printf '%s' '{"existingQueueMeetsDeadline":false,"mayRunInRequest":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"standalone_typescript","jobSize":"small","data":"non_sensitive"}' |
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.49.0 --where
```

Expect `"path":"compare_hosted"` for this standalone sample. If your function needs a helper at runtime, use `"calculation":"other"`. With the other answers unchanged, expect `"path":"database_queue"`. [Change any answer](../examples/first-worker-package/README.md#where-should-a-90-second-report-run) that doesn't fit.

- **New to workers?** [Run the offline exercise](#try-a-first-worker-without-npm).
- **Shared private, persistent disk?** Keep a [server-local worker](../examples/first-worker-package/README.md#leave-the-worker-running).
- **No function yet?** [Try a stock forecast](../examples/first-worker-package/README.md#forecast-stock-for-a-serverless-app) locally.
- **Need a file?** [Try the private CSV app](#try-the-private-csv-app-locally), then [check its hosted cost](#check-cost-before-deployment).
- **Using a coding agent?** [Preview the export guide](https://primitivesystemsdev.github.io/examples/skills/#first-nextjs-export).

### Check a calculation you already have

Use a named export from one `.ts` file with no imports or I/O, and a small synthetic JSON object ([batches work too](../examples/bring-a-job/README.md#check-the-bundle)). The built-in CSV example won't work here.

1. [Check the imports](../examples/first-worker-package/README.md#can-this-function-run-on-its-own), [create a worker](../examples/first-worker-package/README.md#create-the-worker) and finish one request. Or use a succeeded request in `first-job/` from a worker you trust, with its source and input bytes unchanged.
2. [Stage and compare](../examples/first-worker-package/README.md#take-a-finished-calculation-to-a-serverless-app) using the default 30 seconds or a [longer limit](../examples/first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds) up to 120 seconds. Keep the same staged name, timeout and input throughout. Review the files before comparing. The comparison runs them with your permissions. Continue only on `"matchesSavedResult":true`.
3. Build with Node 24.24+ on 24.x and the verified CLI 0.2.0. For one attempt at the saved `usage-usd-1` rate a 30-second timeout reserves 90 seconds ($0.009). At 120 seconds it reserves 180 ($0.018). Read the exact reservation in the preview before approving. The estimate sets no spending cap.
4. Log in to the CLI and [check the development project with a dry run](../examples/first-worker-package/README.md#check-which-project-would-receive-the-job). Stop before any upload. Deploying the code and spending credit need separate approvals.

A match covers one input on your machine. Hosted behavior and access need separate checks. Before deploying, tighten the input schema and test valid and invalid inputs. Then [prepare the Server Actions](../examples/next-hosted-report/README.md#prepare-your-report-once) with one PostgreSQL receipt row, or put your job's name, input, timeout and attempt limit in the examples below.

## Try a first worker without npm

In a checkout of the [Next.js starter](https://github.com/primitivesystemsdev/nextjs-background-jobs/tree/674159f5e684f1f6e3ff0c368f1cbd6646ac0f83), review `first-export.mjs` and run it from the starter root with Node 24.24+ on 24.x. The check needs no app dependencies.

```sh
node first-export.mjs
```

Two worker threads take turns computing the same export. Expect one saved CSV, 4,107 verified bytes and a denied read for another owner. The threads exit with the app. To test HTTP recovery across restarts in this checkout, skip the download below.

## Try the private CSV app locally

**Looking for a CSV you already requested?** Stay with the original checkout, queue and browser session. A fresh copy can serve the same address with an empty queue. **Generate CSV** starts a new request.

- **Monthly sales** — Reopen your `/?request=…` link. Without it, check **Recent exports**, then **Older exports** if available. If the lookup fails, **Check this request again** repeats only the read.
- **November report** — In this repository’s `private-csv` app, check **Recent requests**. It shows the latest ten and has no request links.

If you downloaded `private-csv` and haven’t set it up yet, [follow its own setup](../nextjs/README.md#create-a-local-app). The guide runs `npm run validate` and `npm run build && npm test` before `npm run dev`. Expect one write, two process restarts and a verified 4,107-byte CSV.

### Create a new app with request links

Use Node 24.24+ on 24.x and npm 11 on macOS or Linux. Start outside npm workspaces where `receipt-app` doesn’t exist. Create Next App downloads the pinned starter without installing app dependencies. Skip the download if you already have this revision. For a [previous request](#try-the-private-csv-app-locally), stay in the original app.

```sh
test ! -e ./receipt-app && test ! -L ./receipt-app &&
npx --yes --ignore-scripts create-next-app@16.5.3 receipt-app \
  --example https://github.com/primitivesystemsdev/nextjs-background-jobs/tree/674159f5e684f1f6e3ff0c368f1cbd6646ac0f83 \
  --use-npm --skip-install --disable-git --yes &&
cd ./receipt-app
```

From the starter root (`receipt-app` above), review `setup.mjs` and [check the verifier digest and publisher fingerprint](https://github.com/primitivesystemsdev/nextjs-background-jobs/blob/674159f5e684f1f6e3ff0c368f1cbd6646ac0f83/README.md#run-locally) against an independent trusted source.

Run `node setup.mjs` to install locked dependencies, verify the signed SDK and CLI, build the app and test recovery. Setup starts the app and worker on loopback. Look for `Verified SDK and CLI 0.2.0`, `"workerWrites":1`, `"lostResponseRecovered":true` and `"bytes":4107`.

Open [the app](http://127.0.0.1:4470), choose **December 2026** and click **Generate CSV** once. Save the `/?request=…` link in the address bar. The link appears before the server confirms receipt. Reopen it in the same browser session, even after ten newer exports. Under **Export request**, check **2026-12** and choose **Verify and download** when ready. Stop with Ctrl+C.

## Start with the failing request

If the CSV generation alone exceeds the request deadline, move that computation behind a durable submission. Return HTTP 202 and a request ID while the job runs. Store the owner and exact input in Postgres so a new app instance can serve the next request.

- [Reproduce an interrupted submission](../saas-starter/README.md) with the Next.js SaaS Starter, signed sessions and Postgres.
- [Keep the result private after a deploy](private-downloads.md), even if a team member loses access during the download.
- [Compare a 20-minute TypeScript computation](typescript-cloud-run-jobs.md) with a container job. Its 30-minute timeout is separate from the two-minute example below.

## Check cost before deployment

The report in this repository has a 120-second timeout and up to three attempts. On an authorized prepaid project, use a server credential with read scope to confirm the target with `GET /v1/me`. Send this JSON to `POST /v1/estimates` on https://primitivesystems.dev.

```json
{"timeoutSeconds":120,"maxAttempts":3}
```

The maximum reservation is (120 + 60) × 3 = 540 seconds, or $0.054. A single launch billed for 60 seconds would consume $0.006 and release $0.048. The estimate spends nothing. Compare both availableSeconds and remainingProjectSeconds from `GET /v1/usage` to reservedSeconds. Recheck [pricing](https://primitivesystems.dev/pricing) and obtain approval before a chargeable run.

## Submit and recover

[Deploy the report](https://primitivesystems.dev/docs/cli) to a development project with explicit permission. In your own Next.js app, install the [signed SDK](https://primitivesystems.dev/docs/install). Keep a separate read and run key on the server. This helper assumes you already authenticated the owner, checked that the input is synthetic and stored one stable request ID with that owner and payload.

```ts
import { Jobs } from "@primitivesystems/sdk"

export async function submitDemo(requestId: string) {
  const apiKey = process.env.JOBS_API_KEY
  if (!apiKey) throw new Error("Missing server credential")
  if (!requestId) throw new Error("Missing saved request ID")
  const jobs = new Jobs({ baseUrl: "https://primitivesystems.dev", apiKey, retries: 0 })
  const run = await jobs.runs.create("report", {
    input: { accountId: "demo", month: "2026-11" },
    idempotencyKey: requestId
  })
  return run.id
}
```

Persist the attempt before sending and enforce the same limit on redelivery. Save the run ID against the authenticated owner before returning HTTP 202. If the response is lost, [reuse the same key and input](https://primitivesystems.dev/guides/idempotency) only when starting the first run now would still be acceptable. Otherwise [keep the request unresolved](https://github.com/primitivesystemsdev/typescript-sdk#what-can-i-do-after-a-lost-response). A replay is a separate run.

## Check the result

Stop your development web server after acceptance. Restart it and retrieve the original run through the same signed-in account. Verify the file length and digest against the local test. Try a different signed-in account and confirm the app denies access. Protect the status route as well as [the download](https://primitivesystems.dev/guides/private-downloads).

For the full example with a local owner session, progress updates and an intentionally slow worker, see [the 30-minute walkthrough](https://primitivesystems.dev/examples/nextjs-csv).
