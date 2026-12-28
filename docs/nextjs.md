# Move a slow Next.js export out of the request

Save the request, return a receipt and let a worker finish the report. Keep the owner check in your app.

**Already sent a request?** Check it before any setup. Never start a second run to find out what happened.

| You used | Check the original |
| --- | --- |
| PostgreSQL query for a billing statement | [Check the saved count from another device](../examples/next-postgres/bills/README.md#check-from-another-tab-or-device) with `checkBills(id)`. Keep the same cutoff, owner, query and worker. |
| Support ticket report | [Use GET for the original report ID](../examples/next-postgres/backlog/README.md#check-the-request). Keep the same account, cutoff and worker. |
| Monthly PostgreSQL route | As the same user, [confirm the original ID and month](../examples/next-postgres/README.md#check-an-existing-report-in-your-app). Keep the original route, whether it uses `/reports` or `/api/reports`. |
| Hosted Server Action | Call only [`check(id)`](../examples/next-hosted-report/README.md#wire-the-two-actions) with its request ID. |
| Hosted terminal trial | [Inspect the original records folder](../examples/first-worker-package/README.md#recover-a-saved-run-id-after-a-lost-reply) for its run ID. |
| Next.js sales example (`sales-1`) | From the original starter root, run `node sales/read-total.mjs`. Keep the original queue, helper and input. |
| Local `first-job/` or named worker | In the original project, [run `confirm`](../examples/first-worker-package/README.md#did-my-request-save) with that worker's own folder, ID and exact input file. For a worker named `report`, that could be `node first-job-report/worker.mjs confirm report-1 < sample.json`. Another folder has a different queue. |
| Two-month local check | [Confirm `november`](../examples/bring-a-job/ORDERS.md#check-the-original) in its original folder. |
| `submitDemo` below | Look up its saved run ID. If you have none, [follow the lost-response rules](#submit-and-recover). |

## Choose where to start

**Does a slow Server Action import a helper?** [Time just the calculation](#time-the-calculation-in-your-app) before choosing a queue. If the calculation is fast, measure the query and the rest of the request.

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

Download the [Next.js PostgreSQL client demo](https://github.com/primitivesystemsdev/examples/releases/tag/next-offline-c1dea2ef). Verify the ZIP against the published SHA-256, extract it outside your app and keep `node_modules/`. From `next-offline/` with Node 24.24+ on 24.x, run

```sh
unset NEXT_REPORT_TEST_SOCKET
node --test examples/next-postgres/client.test.mjs
```

Expect five checks with simulated requests and SQL. A customer asks for November’s orders. The reply disappears after the app saves the job. A new client finds the original request, even if the worker has yet to pick it up.

**Using `apps/web`?** Run setup in the Next.js app, even when npm installs the CLI at the workspace root. If your pages live in `src/app/`, keep them there. Creating a second `app/` directory at the root can hide your existing pages.

[Generate the PostgreSQL worker and three inactive templates](../examples/next-postgres/README.md#add-one-app-router-route). Review the route and your access checks. [Load both demo accounts and recover one report](../examples/next-postgres/README.md#lose-the-reply-on-purpose) in a disposable database. Your app and worker can run on different machines if both reach the same primary.

Keep a live query well under five minutes. For a [15-minute report](../examples/next-postgres/README.md#run-a-15-minute-report-from-nextjs), use a separate queue over a month frozen for every account. With Drizzle, [save the approval and job together](../examples/drizzle-report/README.md#connect-your-app).

### Run a self-contained TypeScript calculation

Download the [Server Action rehearsal](https://github.com/primitivesystemsdev/examples/releases/tag/next-rehearsal-da4f39ba). Check the published SHA-256 and extract it outside your app. Keep `node_modules/`. From `next-rehearsal/` with Node 24.24+ on 24.x or 26.15.1+ on 26.x, run

```sh
unset NEXT_REPORT_TEST_SOCKET
node examples/next-hosted-report/report.test.mjs --rehearse
```

Expect eight passing tests. Two approvals make one submission to a local stub. A new Server Action instance checks the saved request and sees `pending`, then `matched`. Check the result for São Paulo. Two of the 20 requests were over budget.

[Try the Server Actions](../examples/next-hosted-report/README.md#rehearse-a-lost-reply) when the job can run on a small, non-sensitive snapshot with no database, secrets or network access. Your app still needs durable storage for the receipt. Use the [current Server Action helper](../examples/next-hosted-report/report.mjs) for your own job. The ZIP is a fixed rehearsal. Before a paid development run, [check your own calculation](#check-a-calculation-you-already-have).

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

In a separate checkout of the [Next.js starter](https://github.com/primitivesystemsdev/nextjs-background-jobs#try-the-worker-offline), review `first-export.mjs`. From that starter’s root with Node 24.20+ on the 24.x line, try the offline exercise.

```sh
node first-export.mjs
```

Two worker threads take turns computing the same export. Expect one saved CSV, 4,107 verified bytes and a denied read for another owner. The threads exit with the app. To test HTTP recovery across restarts with the SDK, continue below in the examples repository.

## Try the private CSV app locally

For a standalone App Router project, [download only the Next.js example with Create Next App](../nextjs/README.md#create-a-local-app). The guide installs locked dependencies and verifies the signed SDK and CLI. In `private-csv`, run `npm run validate` before `npm run dev`. The local worker should report `report` in offline preview mode. To test a lost response, run `npm run build && npm test` before starting the app. Expect one write, two process restarts and a verified 4,107-byte CSV.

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
