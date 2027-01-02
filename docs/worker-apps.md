# Add a worker to a web app

[Pick a framework](#pick-an-app), [start a Node project](#start-a-new-nodejs-project-on-github) or [add a worker with shadcn](#add-a-local-worker-to-an-existing-app-with-shadcn). In a new trial, close the caller after saving and check the same request after the worker finishes.

Already saved a request? Keep the original app and queue. [Check the report](first-worker.md#did-my-request-save) or [find the saved export](#finish-the-saved-export) before running anything else.

## Start a new Node.js project on GitHub

Open the [Node background worker template](https://github.com/primitivesystemsdev/node-background-worker) and choose **Use this template → Create a new repository**. Clone your copy. These steps were checked on [`525a9a06`](https://github.com/primitivesystemsdev/node-background-worker/tree/525a9a060545210f167651e5d3e15d797a813588) with Node 24.24+ on 24.x and SQLite. There are no dependencies to install.

Use Bash or Zsh on macOS or Linux. From the project root, run `node --test first-export/worker.test.mjs`. Request November once. If you already tried, even if the reply was lost, skip to the next block in the original checkout.

```sh
node first-export/app.mjs request november 2026-11
```

Close the terminal. Return to the same project root with no other worker running. `work-checked` checks the saved month before pickup or replay. If the file already exists, this block only verifies it.

On an older checkout, run `node first-export/worker.mjs --help` first. If it omits `work-checked`, [follow the older copy instructions](https://github.com/primitivesystemsdev/node-background-worker#recover-an-export-after-a-lost-reply) instead.

```sh
(
  if [ ! -e first-export/november.csv ] && [ ! -L first-export/november.csv ]; then
    node first-export/app.mjs status november 2026-11 || exit 1
    node first-export/app.mjs work-checked november 2026-11 || exit 1
    node first-export/app.mjs save november 2026-11 november.csv || exit 1
  fi
  node first-export/app.mjs save --check november 2026-11 november.csv
)
```

Open `first-export/november.csv` only after you see `verified`, 100,000 rows and 2,377,880 bytes. On any error, keep the queue and file intact and [check the original request](https://github.com/primitivesystemsdev/node-background-worker#what-happens-if-a-reply-goes-missing).

For a replay in VS Code, use **Tasks: Run Task → Worker: Run November and check replay**. It targets November by ID and leaves other requests alone.

## Add a local worker to an existing app with shadcn

If your host has only temporary disk, [test the approval and status routes offline](https://github.com/primitivesystemsdev/typescript-sdk/blob/c22b05664f05a2ffd958d964f638c59f6b566eea/skills/serverless-worker-routes/SKILL.md#3-run-the-fixture). Simulate two approvals and a lost reply before you connect a service.

For a Next.js 16 App Router project with sign-in and PostgreSQL, [preview the 18 files shadcn would add](https://github.com/primitivesystemsdev/typescript-sdk/blob/c22b05664f05a2ffd958d964f638c59f6b566eea/examples/forecast/next.md#add-the-example). The owner can review the price, approve once and reopen the same forecast by ID.

- If you approved a stock forecast in AI SDK Chat, [check the saved decision](shadcn.md#recover-an-ai-sdk-chat-decision) before setting up another worker.
- For a team using shadcn MCP, [compare the eight items](shadcn.md#search-github-without-changing-the-project) or [preview a PostgreSQL worker](shadcn.md#search-before-installing). The direct installs below work without adding a registry.
- For a Node HTTP handler and a background job, [install the report worker](../examples/own-function/README.md#install-the-report-in-an-existing-app). Run the sample from your app root and check the 64-byte download. If your app already has a reports endpoint, [bind the next calculation to a separate path](../examples/own-function/INSTALL.md#add-a-second-job-without-replacing-the-first).
- For a CSV export and a 100,000-row retry check, follow the steps below.

**Already installed?** Skip setup. If you may have sent a request, return to the original app root with the same database. Run only the check for that request. Stop on any error or if you’re unsure which request you sent.

- **TypeScript report demo** — Run `node report-worker/report-demo.mjs confirm` with the original `report-worker/sample.json` bytes. The temporary `check-approved.mjs` test leaves no request here. For your own app, [check the handler you used](../examples/own-function/README.md#install-the-report-in-an-existing-app).
- **CSV demo** — After `first-export/demo.mjs`, including `--request-only`, run `node first-export/app.mjs status demo-november 2026-11`. If it’s still pending and you’re ready to run the export, use `node first-export/demo.mjs --finish`.
- **CSV requested with `app.mjs`** — [Check the saved export](#finish-the-saved-export) with your original ID and month. The example uses `weekly`.

For a fresh install, review the [registry item](https://github.com/primitivesystemsdev/node-background-worker/blob/525a9a060545210f167651e5d3e15d797a813588/registry.json), [demo](https://github.com/primitivesystemsdev/node-background-worker/blob/525a9a060545210f167651e5d3e15d797a813588/first-export/demo.mjs) and [app helper](https://github.com/primitivesystemsdev/node-background-worker/blob/525a9a060545210f167651e5d3e15d797a813588/first-export/app.mjs). From an npm app root with shadcn configured and `tsconfig.json` or `jsconfig.json`, use Bash or Zsh with Node 24.24+ on 24.x and npm 11.

```sh
test ! -e first-export.sqlite && test ! -L first-export.sqlite &&
mkdir -m 700 first-export &&
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add primitivesystemsdev/node-background-worker/first-export#525a9a060545210f167651e5d3e15d797a813588 --yes &&
node first-export/demo.mjs
```

Keep both checks. If the app already has a database or a directory with those names, stop and inspect it. Shadcn copies seven files without adding dependencies, app scripts or a nested package. The demo checks a 100,000-row CSV offline. Keep `first-export/first-export.sqlite` private.

For a restart, replace the last line with `node first-export/demo.mjs --request-only`. After `pending`, run `node first-export/demo.mjs --finish` from a new terminal in the app root. Expect `succeeded` and 2,377,880 bytes. A retry returns the same receipt.

For a new request, use a fresh ID in the app root. Skip this step if you may already have requested the export.

```sh
node first-export/app.mjs request weekly 2026-11
```

### Finish the saved export

After closing the terminal or losing a reply, return to the same app root. Use the original ID and month throughout. Stop on any error.

```sh
node first-export/app.mjs status weekly 2026-11
```

**Older install?** If `node first-export/worker.mjs --help` omits `work-checked` (including `7c1dfe0b`), skip the block below. For a matching `pending` request with no active worker, use `node first-export/app.mjs work weekly`. After success, use `node first-export/app.mjs save weekly 2026-11 weekly.csv` only for a new file. For an existing file, compare its byte count and SHA-256 with the saved receipt.

With the current install and no other worker running, finish or replay just this request. On macOS or Linux with local hard link support, this saves a new file or checks the existing one.

```sh
(
  if [ ! -e first-export/weekly.csv ] && [ ! -L first-export/weekly.csv ]; then
    node first-export/app.mjs work-checked weekly 2026-11 || exit 1
    node first-export/app.mjs save weekly 2026-11 weekly.csv || exit 1
  fi
  node first-export/app.mjs save --check weekly 2026-11 weekly.csv
)
```

Expect `verified`, 100,000 rows and 2,377,880 bytes for `first-export/weekly.csv`. Keep any mismatched file intact.

If the status looks wrong, check for a second database. Running `worker.mjs` directly from the app root can create an unignored `first-export.sqlite` there. The helper stops if it sees that file.

In a trusted local Node.js or Next.js app, import `requestCsv` and `csvStatus` from [the helper](https://github.com/primitivesystemsdev/node-background-worker/blob/525a9a060545210f167651e5d3e15d797a813588/first-export/app.mjs). Return HTTP 202 for a pending receipt. Keep the worker in a separate process on the same persistent disk. For multiple users, [check who owns the request before serving it](https://github.com/primitivesystemsdev/nextjs-background-jobs).

## What if the request is a file upload or a webhook?

Pick an ID that survives the next attempt. Keep it separate from the check that a caller can see the result.

- **An Excel workbook** can change under the same filename. [Reconcile orders and deliveries](../examples/workbook-receipts/README.md) from the saved bytes in a separate process. Use trusted files up to 180 KiB. Keep the original bytes for retries.
- **A CSV import into SQLite** needs a separate receipt for the database write. [Stop after validation](../examples/csv-import-worker/README.md) or [resume a large file after 500 records](../examples/csv-import-worker/stream/README.md). A worker can finish while the app still has rows to save.
- **A CSV upload** can arrive with a different filename or multipart boundary. The [Fastify route](../examples/fastify-report/README.md#upload-a-csv-from-a-form) hashes the file bytes and scopes the job to the signed-in owner. Try a second upload with a new filename. You should get the same report.
- **A paid order webhook** can lose the acknowledgement after the save. [Check one delivery ID against the original body](../examples/paid-order-retry/README.md#inspect-your-own-delivery) without printing the order or resubmitting it.
- **A completed GitHub Actions job** already has a delivery ID. The [webhook receiver](../examples/workflow-job-report/README.md) saves the step timings and exits. Drop its reply, run the worker and read the slowest step before redelivering the event.

The upload and webhook examples use a local queue. To pick up their later requests automatically while a terminal stays open, run the [foreground worker](../examples/own-function/README.md#keep-a-worker-running-in-a-terminal) beside the generated directory.

## Queue a report from a React Router action

[Create a React Router 8 app](../examples/react-router-worker/README.md) that suggests text colors for a palette. A single contrast check fits a normal request. Finding the nearest replacement across many pairs takes more work.

With the sample palette, queue a report and bookmark its URL. Stop the dev server, run `npm run work` once and restart the app. The bookmark should show 22 proposed changes. Submit the same palette from the original browser. With no other work waiting, the next worker should return `idle`.

Using Epic Stack? [Pick a stock level](https://primitivesystemsdev.github.io/examples/stock/) and try the local worker with the downloaded calculation. In the [full app](https://github.com/primitivesystemsdev/epic-stack-with-primitive/blob/1f20cf6b0897892623cc7aa2791b94a9e1c6dd5f/README.md#try-it-locally), stop the dev server after saving the request. Finish the job in another process and sign back in to see the result.

## Run a monthly export in Solid 2

[Review the template in our fork](https://github.com/primitivesystemsdev/templates/tree/34c78357d8407b1ba05752ef53b03aeabf210e5d/solid-v2/with-background-job). You can use this revision while [the upstream proposal](https://github.com/solidjs/templates/pull/375) is under review. Use Node 24.24+ on 24.x and pnpm 10.14.0 in a directory where you can create a new app.

```sh
mkdir monthly-report && cd monthly-report &&
pnpm dlx degit@3.10.1 'primitivesystemsdev/templates/solid-v2/with-background-job#34c78357d8407b1ba05752ef53b03aeabf210e5d' . &&
pnpm install --frozen-lockfile --ignore-scripts &&
pnpm setup:worker &&
pnpm dev
```

1. Open the local URL. Choose November 2026, click **Save or check** and close the tab while the export is pending.
2. In another terminal in `monthly-report`, run `pnpm worker`. It saves the file in SQLite and exits. Run it again to see `idle`.
3. Reopen the app in the same browser session. Pick November again and click **Save or check**. **Download CSV** returns 100,000 rows plus a header, 2,377,880 bytes in all.

Both processes need the same writable directory. The example uses synthetic data and a temporary browser cookie. In a shared app, use the signed-in account and report version to identify the request. Check access again when serving the file.

## Run the worker from Nx Console

If the export finished but Nx still says `pending`, check whether the status target is cached. The database changes even when every source file stays the same.

[Install the four Nx targets](https://github.com/primitivesystemsdev/node-background-worker/blob/6f9cca447b60e1b676f5c4e626ceb58ef790f10a/nx/README.md) from a trusted workspace root. Check for an existing project, directory or SQLite queue before installing. Run `csv-request`, `csv-status`, `csv-finish` and `csv-status` in that order. The last status changes to `succeeded`. [Each target runs with caching off](https://github.com/primitivesystemsdev/node-background-worker/blob/6f9cca447b60e1b676f5c4e626ceb58ef790f10a/nx/first-export.json) so the result reflects the local SQLite file.

## Pick an app

- **Next.js** — [Run the private CSV app](nextjs.md#try-the-private-csv-app-locally). Recover the receipt after a restart and check that another owner cannot download the file.
- **Chat SDK for Slack** — [Check a staffing report after the bot restarts](../examples/chat-sdk-worker/README.md). The person who requested it can check from a different channel using the plan name.
- **Slack Bolt for Python** — [Run a slash command after the bot stops](../python/slack_stock/README.md). Ask for progress with a fresh command from the same workspace and user.
- **Streamlit** — [Queue a forecast and stop the app](../python/README.md#can-a-streamlit-forecast-finish-after-the-tab-closes). A new tab can read the answer after a separate worker finishes.
- **marimo** — [Run a saved forecast after closing the notebook](../python/marimo_stock/README.md). Reopening it or moving a slider doesn't approve another calculation.
- **Social cards** — [Render wide and square WebPs with Takumi](../examples/event-cards/README.md). Save one event, close the terminal and finish both images from the same input.
- **Node.js PDF reports** — [Queue a 50-page statement in Next.js](../examples/statement-pdf/next/README.md#try-one-statement). On one persistent host, return 202 and use the same URL to download the file after a restart.
- **Python PDF reports** — [Generate a PDF with ReportLab after FastAPI stops](../python/forecast_pdf/README.md). Recover the same bytes even if the worker exits before confirming the save.
- **FastAPI** — [Run a local worker in a second terminal](../python/first_worker/README.md#try-it-from-github-with-uv). Stop FastAPI before the calculation starts and reopen the same status URL after it finishes. [Compare an in-process callback](../python/first_worker/README.md#can-fastapi-backgroundtasks-pick-up-the-job) that runs after HTTP 202. [Lose the reply and reopen SQLite](../python/README.md#reproduce-the-lost-reply-offline). Run `python3 -B python/test_forecasts.py` on Python 3.11+ with SQLite. Two identical requests produce one accepted operation. [Poll after HTTP 202](../python/README.md#how-do-i-poll-after-fastapi-returns-202) without submitting again.
- **Hono** — [Start a capacity report](../hono/README.md#try-it-locally). At 70 requests a minute the simulation reports 1,036 overloaded days and a peak backlog of 281.
- **SvelteKit** — [Submit a saved plan from a form](../sveltekit/README.md). See how a second tab gets a conflict and the original tab can still recover its plan.

These exercises simulate the hosted service. The Node apps download dependencies during setup. The Python command uses the standard library.

Building a Solara dashboard? [Reopen a forecast after a server restart](../python/README.md#how-can-a-solara-app-resume-a-forecast-after-a-restart). The offline demo loses the first reply, recovers the saved request and checks a simulated result without starting a second forecast.

If you maintain an internal developer portal, [offer the CSV exercise in Backstage](../examples/backstage/README.md). Let a teammate choose whether the worker should stop before or after saving the file.

---

[First worker guide](first-worker.md) · [Check a saved request](first-worker.md#did-my-request-save)
