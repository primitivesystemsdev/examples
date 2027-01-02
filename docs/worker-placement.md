# Choose where a background worker runs

What has to survive a closed tab or a stopped server? [Compare the options for your app](#where-will-the-worker-run). If you have a queue, [check that it finishes a job without a retry](#will-the-job-finish-if-the-customer-never-retries) before adding another.

[First worker guide](first-worker.md) · [Check a saved request](first-worker.md#did-my-request-save) · [Find a framework example](worker-apps.md#pick-an-app)

## Where should a 90-second report run?

If a save is uncertain, [check the original](first-worker.md#did-my-request-save) and stop. Stay inline if work fits under load and can stop safely. For CPU work that can stop with the app, [test a worker thread](#would-a-worker-thread-be-enough).

**One JavaScript or CommonJS function and no host yet?** [Prove the real export locally](javascript-job.md) with a tiny input and a known answer. First-worker 0.103.0 needs a named export from a `.js` or `.cjs` file that Node's `import` can see. Get permission first, because the module runs with your privileges. The trial doesn't install a worker. Then choose where the report belongs.

- **Existing queue or PostgreSQL.** Keep a queue that meets the deadline. Otherwise, save the request in PostgreSQL and [run a separate worker](../queue-bridge/postgres/README.md) that can reach it, even from another host.
- **One machine with a persistent disk.** Use SQLite if the app and worker can write to the same private directory. Never share the SQLite file across hosts.
- **Hosted job.** You can't upload the script as-is. The [hosted comparison](worker-hosting.md#try-your-90-second-report-on-primitive) takes one standalone `.ts` or `.mts` file with no runtime imports, network, database or file access. Port the function and check the known answer again first.

**Standalone TypeScript?** Suppose you have PostgreSQL and no queue or persistent local disk. Can the app read everything up front? [Change the answers in your browser](https://primitivesystemsdev.github.io/examples/where/#stateless) or try these [seven facts](../examples/first-worker-package/README.md#where-should-a-90-second-report-run) for a small job. Keep code and records private. Resolve unknowns before choosing a host.

With [Node and npm](first-worker.md#try-the-report-in-your-app) and download approval, run this local check. With gh-first-worker v1.9.0+ installed, replace the `npx` line with `gh first-worker where`. Read `path` and `nextCheck`.

```sh
printf '%s' '{"existingQueueMeetsDeadline":false,"mayRunInRequest":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"standalone_typescript","jobSize":"small","data":"non_sensitive"}' |
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.93.0 --where
```

- **Small, non-sensitive snapshot.** Expect `compare_hosted`. [Run a worker against PostgreSQL](../queue-bridge/postgres/README.md) or [compare the saved answer with a Primitive job](worker-hosting.md#try-your-90-second-report-on-primitive) locally. A hosted job runs without network access. Allow 120 seconds here. Reports well under 30 seconds can [use the default](worker-hosting.md#take-the-finished-calculation-to-a-serverless-app). Stop before uploading.
- **Live queries.** Set `calculation` to `"other"` and rerun. Expect `database_queue`. [Preview a query](first-worker.md#preview-a-live-query) before connecting to a shared primary. Keep this example well under five minutes.
- **Persistent local disk.** Set `sharedPrivateDisk` to `true` if both processes can write to one private directory on the same machine. Expect `local_worker`. [Check pickup](#will-the-job-finish-if-the-customer-never-retries).

**Following the 0.82.0 printed example?** Keep the original worker, input and `demo-1`. [Check that ID](first-worker.md#did-my-request-save) after any save attempt. Skip `serve`. Follow the printed **No persistent host?** steps only after success. Use `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.82.0` for `primitive-first-worker`. Verify all five files and review all three job files before approving a local comparison. After a 120-second `"matchesSavedResult":true` without [`hostedTrialIssue`](worker-hosting.md#if-a-match-shows-hostedtrialissue), keep `scratch`, `stage` and `sample.json` in this shell. Set `local_id=demo-1` to [check the price](worker-hosting.md#compare-one-hosted-answer).

**Approval saved but no report?** Check the original draft before writing anything. Follow the recovery steps for [node-postgres](../examples/approve-report/README.md#check-the-original), [Drizzle with postgres.js](../examples/drizzle-report/README.md#check-the-original) or [Prisma 8 and Next.js](../examples/prisma-report/README.md#use-two-nextjs-server-actions). For new requests, save the approval and job in one transaction.

<details>
<summary>PostgreSQL examples and framework guides</summary>

- [Count overdue bills](../examples/postgres-report/README.md). For the same ID, each owner sees only their count. Try the [Docker download](https://github.com/primitivesystemsdev/examples/releases/tag/overdue-bills-c057225c), [checkout](../examples/postgres-report/compose/README.md) or [Linux run](https://github.com/primitivesystemsdev/examples/actions/runs/52218363142).
- **Next.js 16.** [Plan the route](../examples/first-worker-package/README.md#add-a-background-worker-to-nextjs) with `--plan-next-report`. Stop on refusal or an existing worker. Only with approval, use `--init --postgres --nextjs --fit-app` for three inactive templates in `postgres-worker/nextjs/`. Keep printed paths and imports. [Manual placement](../examples/next-postgres/README.md#manual-template-placement) applies to unfitted templates.
- **Other Node apps.** Queue orders for two synthetic accounts with [npm](../examples/first-worker-package/README.md#start-a-postgresql-worker), [ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/postgres-worker-5127c4ed) or [shadcn](shadcn.md#add-a-postgresql-worker). For a final month, use [fixed rows](../examples/postgres-worker/README.md#when-the-report-takes-more-than-five-minutes) in a separate queue.
- [Preview checks for a small TypeScript function](../examples/first-worker-package/README.md#check-an-existing-typescript-function) with Worker Planner 1.10.0 or OpenCode in First Worker 0.87.0. Use non-sensitive inputs. Keep code and samples private.
- Try a [local stock forecast](../examples/first-worker-package/README.md#forecast-stock-for-a-serverless-app) or [lost reply](../examples/tanstack-hosted-report/README.md#what-if-the-approval-reply-never-comes-back). Paid comparisons in [TanStack Start](../examples/tanstack-hosted-report/README.md) or [Next.js](../examples/next-hosted-report/README.md) require separate approvals for deployment and spending.
- [Simulate an 8,000-row import](../examples/nhost-batch/README.md) with four workers before adding the Nhost and Next.js account pages.
- **Existing Nuxt 4 app.** [Add the local module](../examples/first-worker-package/nuxt/README.md) to save a CSV request from a Nitro route. Nuxt and the worker need the same persistent disk.
- **New SvelteKit app.** [Add the report page with `sv create`](../examples/own-function/sv/README.md#start-a-new-app-with-a-report-page). Choose **My own report** in the community menu, then prepare the worker beside the app.

[Look up the worker in VS Code or Cursor](mcp-clients.md#find-the-csv-worker-in-vs-code-or-cursor) or [choose a guide for another coding agent](plugins.md).

[Start a worker before the request](worker-start.md#start-a-worker-before-the-first-request) · [Try a forecast](worker-after-restart.md)

</details>

<details>
<summary>Scheduled jobs, hosted trials and older starters</summary>

- [Sample report](worker-function.md#start-a-report-inside-your-app-without-cloning) · [Invoice](worker-start.md#start-without-a-function) · [Python](worker-start.md#try-a-python-worker)
- [Restart Fastify](https://github.com/primitivesystemsdev/examples/releases/tag/approved-build-ee2c25ce) · [PGlite payment](https://github.com/primitivesystemsdev/examples/releases/tag/saved-bills-8430bb14) · [TanStack Start](../examples/tanstack-postgres/add-on/README.md)
- [node-cron](#did-my-node-cron-task-save-the-request) · [Node-RED](../node-red/README.md#which-export-needs-attention-after-a-restart) · [Older CSV worker](worker-csv.md#save-a-csv-from-an-older-starter)
- [Recover a trial](hosted-export.md#keep-the-csv-or-recover-a-lost-reply) · [Read its records](../examples/bring-a-job/TERMINAL.md#read-the-original-records) · [Verify a download](hosted-export.md#check-a-browser-download-after-expiry)
- With approval, [export 200 synthetic rows](hosted-export.md#run-one-hosted-export-in-your-browser) in one free hosted job on shared capacity.

</details>

<details>
<summary>Crash tests, CSVs and result pages</summary>

- [Try a 100,000-row CSV](worker-start.md#try-a-worker-without-cloning-this-repository) with npm or run the [crash test in your browser](https://primitivesystemsdev.github.io/examples/retry/). [Reusing the ID](../examples/first-worker-package/README.md#test-a-crash-without-creating-a-project) leaves one record. Changing it leaves two.
- [Finish just November](worker-csv.md#keep-a-worker-you-can-edit) · [React download](https://github.com/primitivesystemsdev/vite-react-csv-worker) · [Node server-sent events](../examples/invoice-http/EVENTS.md) · [FastAPI polling, SSE and WebSockets](../python/forecast_events/README.md)

From the checkout root, run the [invoice example](../examples/invoice-job/README.md).

```sh
node examples/invoice-job/first-report.mjs
```

Both owners request `november`. Bob recovers 7 cents, Alice gets 250 and changed input gets HTTP 409. The demo deletes its temporary queues.

</details>

## Where will the worker run?

[Keep your existing queue](https://primitivesystemsdev.github.io/examples/where/#queue) if it meets the deadline. Otherwise, can the calculation stop when the customer closes the tab?

- **Yes.** If the code and data are safe to share, [run a stock forecast in a Next.js Web Worker](https://primitive-stockroom.vercel.app/) or [open the template](https://github.com/primitivesystemsdev/nextjs-web-worker). The 5,000 trials run off the browser’s main thread. Closing the tab stops the worker. With browser storage enabled, you can reopen the sample and run it again from the beginning.
- **No, and both processes share a machine with persistent storage.** Both need write access to the same private directory. [Start a Node CSV worker with npm](worker-csv.md#keep-a-worker-you-can-edit), [test pickup in the checkout](#will-the-job-finish-if-the-customer-never-retries) or download the forecast and [follow the handoff](https://github.com/primitivesystemsdev/nextjs-web-worker/blob/d20eaa2fff662dc99d7b9a5b12764626544741b4/WORKER.md) to queue the same input in SQLite.
- **No, and the app only has temporary storage.** A local queue can disappear between requests. [Save the request and its owner in PostgreSQL](plugins.md#can-a-forecast-finish-after-the-tab-closes). A hosted Primitive job runs a separately deployed TypeScript bundle without network access. [Check the limits and cost](#choose-where-the-job-runs) before approving a run.

| What you have | First test |
| --- | --- |
| An approved monthly PDF from PostgreSQL | Lost the reply? GET the original account and revision URL. For a new report, [try one host with private disk](../examples/statement-pdf/postgres/README.md#try-it-without-a-database-server) or [share only PostgreSQL](../examples/statement-pdf/shared/README.md#try-a-lost-reply). [Load your approved rows](../examples/statement-pdf/shared/billing.md) before starting a job. |
| A busy period and a deadline | [Compare worker counts](how-many-background-workers.md) before running more jobs in parallel |
| Node.js without npm | [Download one report worker](../examples/own-function/quick-report.md), stop the caller and read the result in another terminal. |
| A blank folder and Node.js | [Generate a TypeScript worker](worker-start.md#start-without-a-function) and [test its HTTP handler](worker-start.md#recover-a-lost-http-reply) or [save a request from the CLI](worker-start.md#save-an-invoice-request). |
| Intent can’t find the worker in `apps/web` | [Try a forecast in an npm or pnpm workspace](../examples/workspace-forecast/README.md). Declare the worker in the app, even if npm hoists it. [Download the sample workspace](https://github.com/primitivesystemsdev/examples/releases/tag/workspace-forecast-5fd8d520) to start in a separate folder. If the POST may have saved, use [the original GET](../examples/workspace-forecast/README.md#read-the-original-request) first. |
| TanStack Intent lists only the forecast | For live orders, use the version in the [fresh trial](../examples/first-worker-package/README.md#try-the-packaged-guide-with-tanstack-intent). Before starting, replace `primitive-local-forecast` in both `intent.skills` and `load` with `primitive-nextjs-postgres` for Next.js App Router or `primitive-tanstack-postgres` for TanStack Start. Keep the package prefix. |
| A Next.js app and PostgreSQL on separate hosts | [Return 202, close the tab and check November’s report](../examples/next-postgres/README.md) |
| A TanStack Start app with PostgreSQL | [Generate a server route and browser client](../examples/tanstack-postgres/README.md#add-one-server-route), then [recover after a reload](../examples/tanstack-postgres/README.md#lose-the-reply-on-purpose) |
| A FastAPI app on Railway with PostgreSQL | [Stage a separate Python worker](../python/postgres_reports/readings/RAILWAY.md) to build CSVs and remove expired files. |
| A Node app on Railway with PostgreSQL | [Run one report per cron job](../examples/postgres-service/RAILWAY.md#run-one-report-per-railway-cron-job) or [keep a second service running](../examples/postgres-service/RAILWAY.md) for faster pickup |
| A Node app on Fly.io with PostgreSQL | [Run the worker from the web image](../examples/postgres-service/fly/README.md). Only the web process needs an HTTP port. |
| A Node app on Render with a PostgreSQL endpoint that passes TLS verification | [Confirm the pending job before starting a paid worker](../examples/postgres-service/RENDER.md#verify-the-pending-request-before-paying-for-a-worker). This pool can't use Render's internal Postgres URL. |
| A Node app on one machine with persistent disk | [Save a TypeScript request](worker-function.md#move-a-typescript-function-out-of-the-request), stop the caller and start the worker. On a VPS, keep one worker running with [systemd](../examples/own-function/systemd/README.md) or [PM2](../examples/own-function/pm2/README.md). |
| A new React app with Vite | [Finish a CSV after closing the tab](https://github.com/primitivesystemsdev/vite-react-csv-worker). In an existing app, [add just the button and route](../examples/vite-export/README.md#start-fresh). |
| A new SvelteKit app | [Add the report page with `sv create`](../examples/own-function/sv/README.md#start-a-new-app-with-a-report-page), save a report and stop Vite before finishing it |
| A new Expo Web app | [Close the tab before the worker starts](#finish-a-csv-after-closing-an-expo-web-tab) and reopen the same export |
| Nuxt 4 | [Finish a CSV export after Nuxt stops](../examples/first-worker-package/nuxt/README.md#try-one-export-locally). Without a shared disk, [practice recovering a lost receipt offline](../nuxt/README.md#recover-a-csv-receipt-without-a-shared-disk) before you [choose where the job runs](#choose-where-the-job-runs). |
| Epic Stack | [Check a forecast after a lost reply](../worker-pilot/stock/README.md#test-a-lost-reply) or [stop the app and finish the job from a separate process](https://github.com/primitivesystemsdev/epic-stack-with-primitive/blob/1f20cf6b0897892623cc7aa2791b94a9e1c6dd5f/README.md#try-it-locally). |
| A Hono app on Node with persistent disk | [Return 202 for a forecast and read it in another process](../examples/hono-forecast/README.md) |
| Existing web app on Render | [Save one invoice on a private service](../examples/invoice-job/render/README.md). Use a paid disk and a second request to check the result after a restart. |
| Docker Compose on one machine | [Put the queue on its own volume](../examples/invoice-job/compose/README.md). Replace the worker with a job pending and [read the saved invoice over HTTP](../examples/invoice-job/compose/HTTP.md). |
| A web app on one self-hosted Openship server | [Add a worker role to the same image](../examples/openship-worker/README.md). Keep the report on a shared volume across restarts. |
| A Genkit tool that needs time after approval | [Try one forecast on your machine](../examples/genkit-approved-forecast/README.md). If you lost the reply, [check the original job](../examples/genkit-approved-forecast/README.md#check-the-original-job) before doing anything else. |
| NiceGUI on one machine | [Save an invoice match](../python/nicegui_invoice/README.md), stop the server and run the worker. Reopen the page and download the original answer. |
| Python and SQLite | [Run a forecast without installing packages](worker-start.md#try-a-python-worker). Check that a second pickup skips the saved result. |
| Django with django-import-export | [Process a saved CSV in a management command](../python/django_csv_import/README.md). Verify the same request after a worker stops before commit. |
| Django Tasks with a private disk | [See why `enqueue()` can still block the request](../python/django_invoice/request.md). Run the test from [`django-invoice-request.zip`](https://github.com/primitivesystemsdev/examples/releases/tag/django-invoice-19f7f7f7). [Add the backend beside `manage.py`](../python/django_invoice/README.md#connect-an-existing-development-project) to submit a task after commit. |
| A FastAPI app on one machine | [Run your own Python function](../python/first_worker/README.md#run-your-own-function) or [try a forecast](../python/first_worker/README.md#start-from-one-verified-wheel). Stop FastAPI after the 202 and read the result at the same URL after restart. |
| A FastAPI app with sign-in and more than one owner | [Add the authenticated report router](../python/first_worker/README.md#add-a-worker-to-an-existing-fastapi-app) with [GitHub CLI](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#install) or a wheel. Replace its sample policy with your own owner and approval checks. Two customers can use the same ID and get different results. In a fresh project, extension v1.6.1 can add a worker that [waits for new requests](https://github.com/primitivesystemsdev/gh-fastapi-worker/blob/19a2dcc2516bd5aa5dd9660cc4bb528f311860c2/README.md#wait-for-a-new-request). Verified versions 1.0.0 and 1.1.0 still work for setup and the demo. |
| An Angular SSR app with Express on one machine | [Save a stock forecast and check the result after a restart](../examples/angular-forecast/README.md). Clear the previous result on sign-out. |
| AWS Lambda behind API Gateway with no worker yet | A forecast could outlast the HTTP API’s 30 seconds. [Try it without AWS](../examples/lambda-forecast/README.md#try-it-without-aws) or [ask the planner](../examples/first-worker-package/README.md#rehearse-a-lambda-forecast). A fresh process recovers 379 stockouts in 1,000 simulated years after a lost reply. Already clicked Start in your app? Only GET the original report as the same user. |
| A Netlify app with a calculation that can outlast a Background Function | [Measure a faster local forecast](../examples/netlify-forecast/local/README.md) or [try a lost reply](../examples/netlify-forecast/README.md) before you deploy. Check the original request with GET after a timeout. |
| A serverless route and a long, self-contained TypeScript calculation | [Try a stock forecast](../examples/first-worker-package/README.md#forecast-stock-for-a-serverless-app) or finish your own calculation locally. Then [stage and compare a standalone job](worker-hosting.md#take-the-finished-calculation-to-a-serverless-app). [Check the hosted limits](#choose-where-the-job-runs). With approval, [run a free export](hosted-export.md#try-the-export-without-cloning-the-repo) and verify the file after a retry. |
| A job that has to query a live database or call an API while it runs | [Choose a networked runtime](compare.md). Time the reads separately before moving the calculation. |

By default the SQLite queue sits beside the generated code. If you choose `--separate-state`, mount the same persistent local volume at `first-job/state/` for both the app and the worker. Run `prepare-state` once for a new queue, never to recover a request. Keep existing queues with their original workers. An older worker can silently open a different database beside its code. [Follow the volume steps](../examples/first-worker-package/README.md#keep-the-queue-on-a-docker-volume) before saving anything.

For Node.js, check `node --version` in both the app and worker. [On Node 26, upgrade to 26.15.1 or a later 26.x patch before accepting JSON](https://nodejs.org/en/blog/vulnerability/december-2026-json-parse-vulnerability). Restart both processes. Keep your generated files, queue and request IDs in place. Reinstalling the CLI does not update a running app.

Did you start with first-worker 0.6.x? Finish those requests on patched Node 24 with the original files. Keep that queue for old IDs. To start new work on Node 26, use a fresh directory or a new queue name with 0.7.0 or later. The SDK walkthroughs still use Node 24.

### Finish a CSV after closing an Expo Web tab

Try this single-user demo on a private Mac or Linux machine with npm and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Expo Router and a separate Node worker share a local SQLite file. There’s no sign-in.

```sh
npx create-expo@5.1.11 reports --template https://github.com/primitivesystemsdev/examples/tree/747aa45b41d2d3a2ec4c4b16ee7560b9ec71df84/expo &&
  cd reports &&
  npm ls --depth=0 --include=dev &&
  npm run web
```

If npm lists missing packages, keep the generated folder. [Finish installing there](../expo/README.md#run-on-expo-web) before starting the app.

1. Use the local web URL and skip the Expo Go QR code. Leave Expo running.
2. In a second terminal in `reports`, run `npm run setup:worker` once.
3. Choose **Check saved request**, then **Save request**. If the reply goes missing, choose **Check saved request** again.
4. Once you see **Saved**, close the tab. Run `npm run work:november` in the second terminal. Reopen the page to see 100,000 rows.

Download the CSV and [verify the local file](../expo/README.md#run-on-expo-web). Ready to replace the sample? [Check your own calculation offline](../expo/README.md#check-your-own-report-offline) without changing the queue. Without a shared disk, [try a separate 200-row hosted export](hosted-export.md#try-the-export-without-cloning-the-repo) only with approval.

## Would a worker thread be enough?

From the examples repository root, use [the same CSV calculation](../examples/first-export/preview.mjs) twice. The first run stays on the main thread. The second starts a worker thread, waits for it to load and sends back the whole CSV. Neither run saves a request or calls a service.

```sh
node examples/first-export/preview.mjs 100000
node --test examples/first-export/preview.test.mjs
```

First compare `rows`, `bytes` and `sha256`. Both runs should produce 100,000 data rows and 2,377,880 bytes with the same digest.

Then compare `timerWaitMs`. This is how long the main thread took to answer a 1 ms timer scheduled just before the calculation. A shorter wait can matter to another customer using the app, even if the file takes longer to build. The timer can fire before the CSV comes back. Check `startupMs` and `roundTripMs` as well to see what starting a thread and returning the file cost. Repeat the test under typical load.

If keeping the app responsive is enough, a thread may solve the problem. If you already promised the customer a file, [stop the app after it accepts the request](../examples/first-export/stop-after-save.mjs).

```sh
node examples/first-export/stop-after-save.mjs
```

The app hands one request to a thread and saves another in SQLite. The thread confirms it still has its request. Then the app exits on purpose with code 42 before either export starts. A fresh process can only find the saved request. It finishes that export and checks every byte. The demo uses its own temporary directory and removes it when it finishes.

Already using a pool? [Try the same packing report with and without a saved request](../examples/piscina-report/README.md). Two Piscina threads can check 3,628,800 parcel orders. With the request saved in SQLite, you can close the terminal before the calculation starts and pick it up later on the same machine.

## Will the job finish if the customer never retries?

**Already sent a request or lost the reply?** Skip setup and submission. Keep the original worker, database and account. For a query, [confirm the same ID and input](../examples/postgres-report/README.md#check-the-request). For the monthly orders sample, [confirm the ID and month](../examples/postgres-worker/route.md).

**Must a PDF still match an approved statement?** Save the account, revision and ordered pages before returning `202`. [Try an app and worker that share only PostgreSQL](../examples/statement-pdf/shared/README.md) or [use a private disk on one host](../examples/statement-pdf/postgres/README.md). Check the original link after a correction. Revoking access to one page should block the whole file.

**New slow query on a shared PostgreSQL primary?** [Try the overdue bills worker without a query file](first-worker.md#preview-a-live-query) or [run your query in a separate process](../examples/postgres-report/README.md#use-your-own-tables).

**Trying the sample orders?** If the app and worker can reach the same database, [create a month-end report with npm](../examples/first-worker-package/README.md#start-a-postgresql-worker). The two route tests run before you install the driver. Then [try the report in a disposable database](../examples/postgres-worker/README.md). Stop the app before running the worker. Look for two exceptions in November’s five orders.

Pause the worker, submit an export and close the client after the server accepts it. A new worker should find the pending job on its own. Repeating the request first can recreate a missing job and make the test pass.

Without a checkout, [queue two CSV exports and recover one by ID and month](worker-csv.md#keep-a-worker-you-can-edit). To test automatic pickup from the root of this checkout, try the [SQLite worker](../examples/first-export/worker.mjs) with Node 24.24+ on 24.x. It needs no packages or network access.

```sh
node --test examples/verify-pickup.test.mjs
```

Expect four passing tests. Each command runs in a separate process against a temporary SQLite database. The [first check](../examples/verify-pickup.mjs) reads the saved bytes before retrying. The three controls prove the check catches a lost request, a wrong file and extra work queued by a retry.

To test your own worker, adapt the [four functions](../examples/verify-pickup.test.mjs) in a disposable test project. Use a fresh store, synthetic input and a known result digest. Let the submitting process exit before pickup. Give the worker the store location and leave it to discover the job ID. For an HTTP API, save the original status URL and read it before repeating the POST.

This checks the final file and number of saved results. Two processes could still repeat the calculation. Test external effects such as sending email separately.

For a first NestJS controller, [save a stock report and check it after the app exits](../examples/nest-report/README.md). The GET checks the same plan and revision without queuing a second job.

You can also [finish one approved invoice from a standalone command](../examples/invoice-nest/README.md). It checks the original request, runs just that ID and closes the app even if the calculation fails.

Using Croner? [Recover both 1 a.m. reports after a worker restart](../examples/hourly-reports/README.md). Each report has its own UTC end time, even when the same hour appears twice on the clock.

### Did my node-cron task save the request?

SQLite can save a request before `execute()` rejects. `executeTimeout` limits the caller's wait. Use a stable ID per account and reporting period. Give each queue one worker because `noOverlap` covers only one task in one process.

**Following [node-cron #654](https://github.com/node-cron/node-cron/pull/654)?** The pinned example has no `npm run handoff`. Its `npm test` removes the temporary queue. If you kept a worker, check it on the original disk.

The manual demo asks you to repeat `request` after reopening the terminal. That can **create** a missing job. And `status october` can find a job for different input. To check the original request without submitting anything, stop the scheduler and worker first. Use your trusted local queue and the exact file you sent, including its final newline.

Review [check-original.mjs](../examples/invoice-node-cron/check-original.mjs) and save the raw file to Downloads. It needs Node 24.24+ on 24.x or 26.15.1+ on 26.x and no packages. Use just the command for your example.

For the manual 0.8.1 demo, run this in the original `billing-demo/invoice-worker` folder.

```sh
node "$HOME/Downloads/check-original.mjs" october './report.mts#buildReport' sample.json
```

For the 0.9.0 function in the linked guide, run this from your app. Use your saved ID, original function and input file.

```sh
node "$HOME/Downloads/check-original.mjs" report-1 './src/report.ts#buildReport' sample.json
```

The check opens `first-job/requests.sqlite` read-only. It matches the ID, input bytes, job definition and entry file without importing your code. It can't check dependencies or tell whether another process is still running. Keep the files unchanged. For your own function, replace `october` below with your saved ID.

- For `pending`, review the function and its imports before running `node first-job/worker.mjs work-next --id october`. These versions have no time limit. Check the same ID again after pickup.
- For `succeeded`, skip pickup. Add `--result` before the ID in the same check command. This reads the total only if the original input, job and result digest still match. The old worker’s `result` command takes only an ID.
- On any error, stop. Check the original files and queue. Neither version supports `confirm`. Don't retry `request` as a check.

For the completed October demo, expect `{"count":3,"total":250}`.

```sh
node "$HOME/Downloads/check-original.mjs" --result october './report.mts#buildReport' sample.json
```

**Did `serve` stop after 30 seconds?** Pause scheduled pickups. On macOS or Linux with a worker generated by 0.21.0 or later, [follow steps 1–4 for one saved request](worker-function.md#run-a-15-minute-calculation). Start at step 1 with the original worker, ID and unchanged input. For a 90-second report, use `--timeout-ms 120000` in step 3. Run that step only for an approved `pending` request with no other worker active.

**Starting fresh?** [Recover two invoices after both calls reject](../examples/invoice-node-cron/README.md). Complete the setup in the current example before running `npm run handoff`. The optional scheduled pickup allows five seconds for a small sum.

## See what happens when the worker stops

[Rewind to the crash](https://primitivesystemsdev.github.io/examples/retry/) and run both retries in your browser. Download one CSV and check its hash. To count the actual SQLite records, run the check below.

With Node 24.24+ on the 24.x line, run this from the examples checkout. It needs no packages, network or account.

```sh
node examples/check.mjs
```

The [worker](../examples/worker-crash.mjs) commits a CSV to SQLite and exits with code 42 before acknowledging the write. The retry exits with code 0. [The check](../examples/check.mjs) repeats the experiment with a different request ID on retry.

| Request ID on retry | Saved records | Rows per CSV |
| --- | ---: | ---: |
| Same | 1 | 100,000 |
| Changed | 2 | 100,000 |

Both experiments print the same file hash. Counting records catches the duplicate. This is a local crash after commit. The next step tests the web request.

## Choose where the job runs

Use a worker you already operate if it meets the delivery deadline. Keep jobs that need network access, a live database or native binaries on a [runtime that supports them](compare.md).

A [Primitive Systems job](https://primitivesystems.dev/docs) can run a bounded TypeScript calculation after your web process stops. Read the source data in the app. Send at most 256 KiB of non-sensitive JSON, use pure JavaScript dependencies and allow for a [one-hour limit per attempt](https://primitivesystems.dev/limits). Verify authorization again when someone requests the result.

Using Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11 in Bash or Zsh, check the original JSON bytes before a parser can round this synthetic ID.

```sh
printf '%s' '{"orderId":9007199254740993}' | npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --check-input
```

Expect exit 1. If your schema accepts string IDs, quote the digits and try again. Exit 0 reports byte counts. From a checkout, pipe the same input to `node examples/first-worker.mjs --check-input`. This command uses the [job input checker](check-job-input.md) and also flags integers outside JavaScript's safe range, even if they round-trip. It accepts one synthetic value on stdin and never saves or submits it.

[Check the earliest delivery deadline](plugins.md#can-one-worker-finish-in-time) before choosing a worker. If you lost a submission reply, look up the saved request first. Repeat the same target, input and key only when starting the job late would still be safe.

To see a real hosted run without deploying a job, review the [optional `--run-free-sample` command and its cleanup steps](hosted-export.md#try-the-export-without-cloning-the-repo). It sends fixed synthetic data and uses shared trial capacity. Get approval before running it. For your own report, [compare the same TypeScript calculation and check its estimate](worker-hosting.md#try-your-90-second-report-on-primitive).

---

[First worker guide](first-worker.md) · [Check a saved request](first-worker.md#did-my-request-save)
