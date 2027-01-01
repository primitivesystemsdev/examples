# Find a background worker with shadcn MCP

**Importing invoices?** [Choose a CSV worker or check an interrupted import](#choose-a-csv-importer). Preview duplicates before the first batch commits.

**Lost an AI SDK Chat decision?** [Read the original request](#recover-an-ai-sdk-chat-decision) before approving or installing anything.

**Next.js App Router?** [Download an approved PDF](#download-an-approved-pdf-in-nextjs) or [try a lost report reply offline](#try-a-nextjs-report-offline).

**No shared disk?** If the app and worker can reach the same database, [add a PostgreSQL worker](#add-a-postgresql-worker). It reads orders after the caller exits.

**Does the job need only a few numbers?** [Compare two stock levels](#try-a-standalone-calculation) without a server. Use it to check the calculation before you choose a host.

**One machine with a persistent disk?** If your app already stores the approved input, [serve the report with `report-route.mjs`](../examples/own-function/INSTALL.md#serve-an-approved-report). If it must save input sent by the caller, [use the `requests.mts` handler](../examples/own-function/INSTALL.md#connect-your-app). The `report-worker` install includes both.

To try the report outside an app, [download the worker and its sample](../examples/own-function/quick-report.md). The ZIP uses the same file layout. Keep its sample queue separate from your app.

[Search the examples on GitHub](#search-github-without-changing-the-project) before you change project settings. For repeat use, [save the 1.11.3 alias](#save-a-project-alias) in a new project. Leave older aliases in place.

After a lost POST reply, use only GET with `report-route.mjs`, which checks the input snapshot stored on your server. With `requests.mts`, the browser supplies the input, so [confirm the exact original bytes](../examples/own-function/README.md#lost-the-save-reply). For the installed sample, [run `confirm`](#try-the-report-in-three-processes). You can also use [two worker routes in one app](../examples/own-function/INSTALL.md#add-a-second-job-without-replacing-the-first) and [continuous pickup](../examples/own-function/README.md#keep-a-worker-running-in-a-terminal).

## Search GitHub without changing the project

The [1.13.0 catalog](https://github.com/primitivesystemsdev/examples/blob/a26f276ba9239197689f3a6b6f1d30034fb39c66/registry.json) has nine items, as did [1.12.0](https://github.com/primitivesystemsdev/examples/blob/cf63d4a139d15895d8a35e34f308f1b4d8656eb6/registry.json). [1.11.4](https://github.com/primitivesystemsdev/examples/blob/bf01b1077551f52795b2e6cd3db666198fd28cf6/registry.json) and [1.11.3](https://github.com/primitivesystemsdev/examples/releases/tag/registry-v1.11.3) have eight. [1.11.2](https://github.com/primitivesystemsdev/examples/blob/8e703787adc4f7f779ce81e8996b6c73303bca0c/registry.json) has seven, as did [1.11.1](https://github.com/primitivesystemsdev/examples/releases/tag/registry-v1.11.1) and [1.11.0](https://github.com/primitivesystemsdev/examples/releases/tag/registry-v1.11.0). [Registry 1.10.0](https://github.com/primitivesystemsdev/examples/blob/bacbe6a5a5e4d922fc292d5cbf894988e3cdfc9e/registry.json) has six. For the five in 1.8.0, use `b40deea550e1a89578207dec676d445874524dd3` in place of the commit below.

Already using the [shadcn MCP server](https://ui.shadcn.com/docs/mcp)? Ask it to look in the [GitHub registry](https://ui.shadcn.com/docs/registry/github) directly. This also works before you add a project alias.

> Find “background worker” with `search_items_in_registries`. Set `registries` to `["primitivesystemsdev/examples#a26f276ba9239197689f3a6b6f1d30034fb39c66"]`. Look up `ai-sdk-chat-route` separately. Use `view_items_in_registries` with the full names and commit to compare file counts and dependencies. Stop before installing anything.

For the same search from a terminal, review [shadcn 4.24.1](https://www.npmjs.com/package/shadcn/v/4.24.1) first. You can start in an empty folder with Node 24.24+ on 24.x and npm 11. npm can download the CLI. This search needs no `components.json` and installs no examples.

```sh
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 search 'primitivesystemsdev/examples#a26f276ba9239197689f3a6b6f1d30034fb39c66' -q 'background worker'
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 view 'primitivesystemsdev/examples/ai-sdk-chat-route#a26f276ba9239197689f3a6b6f1d30034fb39c66'
```

Already have a receipt for a Next.js report? Search for `Next.js report` in that registry. [Check the saved answer and charge](#check-a-fixed-report-after-the-tab-closes) with `next-report-recovery`. Skip the worker installers.

| Item | What you get | Try it |
| --- | --- | --- |
| `next-statement-download` | 8 files under `next-statement-download/`. Add a React button to an existing statement GET route. | [Check a PDF](#download-an-approved-pdf-in-nextjs) |
| `next-report-recovery` | 7 files under `next-report-recovery/`. Check the result and simulated cost offline after a separate SDK install. | [Try a lost reply](#check-a-fixed-report-after-the-tab-closes) |
| `csv-import-worker` | 11 files under `csv-import-worker/`. Validate three invoices and check their SQLite receipt after a restart. | [Try three invoices](#import-three-invoices) |
| `csv-batch-worker` | 15 files under `csv-batch-worker/`, plus `csv-parse@7.0.3`. Preview the whole file and retry one approved batch after a lost reply. | [Find a duplicate](#choose-a-csv-importer) |
| `postgres-worker` | 17 files under `postgres-worker/`, plus `pg` and its types. Run a report in another process, on a schedule or with a polling worker. | [Preview the files](#add-a-postgresql-worker) |
| `forecast-job` | 5 files under `forecast-job/` and `jobs/`, plus the Primitive SDK. Compare two reserves with the same simulated orders. | [Check a forecast](#try-a-standalone-calculation) |
| `report-worker` | 16 files under `report-worker/`. Save a request, close the terminal and finish the calculation in a second process. | [Install the worker](../examples/own-function/README.md#install-the-report-in-an-existing-app) |
| `ai-sdk-chat` | 8 files under `inventory-chat/`. Review an AI SDK 7 tool request before starting a stock forecast. | [Check the panel](https://github.com/primitivesystemsdev/examples/blob/5b8f932d59ef3b677dc0ce80eba417338d32afb4/examples/ai-sdk-chat/README.md) |
| `ai-sdk-chat-route` | 4 optional files under `inventory-chat/route/`. Requires the matching panel. | [Reopen the saved decision](#recover-an-ai-sdk-chat-decision) |

The MCP summary gives you the counts. To inspect the file paths, targets and contents before installing the report, run this in the same terminal.

```sh
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 view 'primitivesystemsdev/examples/report-worker#cf0499f7c2e067898f875935002293c8a769c9b1'
```

In a fresh project, an MCP search without a registry can miss these items. Pass the repository again for a one-off lookup. The [project alias](#save-a-project-alias) below uses 1.11.3. `registry add` expects a namespace or a namespace paired with a URL.

## Download an approved PDF in Next.js

Already have an authenticated `GET /api/statements/[account]/[revision]/pdf`? **Check statement** reads that revision once. A `202` means check again later. **Save PDF** appears only after a `200` response passes the file checks. The button never starts a job.

Need the server side? [Read an existing hosted receipt](../examples/statement-pdf/hosted.md#read-a-saved-render-from-postgresql) or [set up a route and worker on one persistent host](../examples/statement-pdf/next/README.md). After a lost reply, keep the original account, revision and receipt. Never resubmit to check.

> Use `search_items_in_registries` with `{"registries":["primitivesystemsdev/examples#a26f276ba9239197689f3a6b6f1d30034fb39c66"],"query":"Next.js PDF download"}`. Preview `{"items":["primitivesystemsdev/examples/next-statement-download#a26f276ba9239197689f3a6b6f1d30034fb39c66"]}` with `view_items_in_registries`. Stop before installing.

From a TypeScript Next.js app configured for shadcn with React 19, Node 24.24+ on 24.x and npm 11, use the 1.13.0 URL. Leave the 1.11.3 alias in place. npm may download the CLI.

```sh
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 search 'primitivesystemsdev/examples#a26f276ba9239197689f3a6b6f1d30034fb39c66' -q 'Next.js PDF download' &&
item='https://primitivesystemsdev.github.io/examples/r/1.13.0/next-statement-download.json' &&
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 view "$item" &&
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add "$item" --dry-run
```

Expect eight new files in `next-statement-download/` and no dependency changes. Stop on errors or conflicts. After approval, reserve a fresh folder and install in the same shell on macOS or Linux.

```sh
mkdir -m 700 next-statement-download &&
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add "$item" &&
(cd next-statement-download && node --test status.test.mjs pickup-button.test.mjs)
```

Expect 16 passing tests with simulated HTTP and browser controls. If Back or Forward restores the page from the browser cache, the button drops the private PDF link and ignores any outstanding reply. Choose **Check statement** again to recheck access to the same revision.

Already on 1.12.0? Keep its eight files together and expect 15 tests. Use a separate app to try the new Back behavior.

[Connect your account page](https://github.com/primitivesystemsdev/examples/blob/a26f276ba9239197689f3a6b6f1d30034fb39c66/examples/statement-pdf/next/DOWNLOAD.md#connect-your-account-page). Use a fresh nonsecret `sessionKey` per sign-in. Clear the control immediately on logout, expiry or account change. The server must recheck access to every page before delivery.

## Recover an AI SDK Chat decision

**Already chose Run simulation or Decline?** Skip setup. In 1.11.3, **Check saved request** reloads the [original GET page](https://github.com/primitivesystemsdev/examples/blob/5b8f932d59ef3b677dc0ce80eba417338d32afb4/examples/ai-sdk-chat/route/README.md#reload-the-panel-after-a-lost-reply). Use the same SQLite file. Never replay the POST. Stop if access, message ID or input changed. For `queued`, [finish just this action](https://github.com/primitivesystemsdev/examples/blob/5b8f932d59ef3b677dc0ce80eba417338d32afb4/examples/ai-sdk-chat/route/README.md#finish-just-this-action). A declined action stays closed.

In the CLI demo, run [`node inventory-chat/demo.mjs read`](https://github.com/primitivesystemsdev/examples/blob/5b8f932d59ef3b677dc0ce80eba417338d32afb4/examples/ai-sdk-chat/README.md#return-to-a-saved-request-or-lost-reply) from the original app root. Don't recreate a missing database.

For a fresh install use Bash or Zsh, `shasum`, Node 24.24+ on 24.x and npm 11 in an AI SDK 7 React app with `"tsx": true` in `components.json`. Check the [required packages](https://github.com/primitivesystemsdev/examples/blob/5b8f932d59ef3b677dc0ce80eba417338d32afb4/examples/ai-sdk-chat/README.md#add-it-to-an-existing-app) first. Neither item declares package dependencies or mounts a route. The route imports `../inventory.ts` from the panel. It won’t install the panel for you.

Save [ai-sdk-chat.json](https://github.com/primitivesystemsdev/examples/releases/download/registry-v1.11.3/ai-sdk-chat.json) and [ai-sdk-chat-route.json](https://github.com/primitivesystemsdev/examples/releases/download/registry-v1.11.3/ai-sdk-chat-route.json) to Downloads. From the app root, check both files and preview the targets. npm can download shadcn.

```sh
panel="$HOME/Downloads/ai-sdk-chat.json"
route="$HOME/Downloads/ai-sdk-chat-route.json"
printf '%s  %s\n' 'd8afb55861a553c9d7bfd1f226657925d9f069dc8ff4ff96279b7e141ae20e4e' "$panel" 'ab5027874fb218ade6badd3fa5af3d559b95970082e16ba620cd036c4caeae06' "$route" | shasum -a 256 -c - &&
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add "$panel" --dry-run &&
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add "$route" --dry-run
```

Expect two `OK` lines, eight panel files and four route files. Stop on any error, overwrite or dependency change. After review, install the panel once in a fresh folder.

```sh
mkdir -m 700 inventory-chat &&
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add "$panel"
```

Check all eight files against the [catalog](https://github.com/primitivesystemsdev/examples/blob/5b8f932d59ef3b677dc0ce80eba417338d32afb4/registry.json), including `.gitignore`. Only with the matching 1.11.3 panel in place, add the optional route.

```sh
mkdir -m 700 inventory-chat/route &&
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add "$route"
```

Check for `README.md`, `handler.ts`, `check.mjs` and `loopback.mjs` under `inventory-chat/route/`. Review the files, then run the offline tests from the app root.

```sh
node --test inventory-chat/check.mjs inventory-chat/route/check.mjs
```

Expect 11 passes. A scripted chat loses the reply, reads `queued`, then reads `done` after a separate worker finishes. [Connect your app](https://github.com/primitivesystemsdev/examples/blob/5b8f932d59ef3b677dc0ce80eba417338d32afb4/examples/ai-sdk-chat/route/README.md#connect-your-app) with your own session checks and persistent storage.

## Choose a CSV importer

**Lost a reply?** Skip setup. Check [`csv-import-worker`](#check-which-csv-was-saved) or [`csv-batch-worker`](#check-a-batched-import) in the original project with its upload and databases.

Starting without a frontend? [Try a batch import in an empty folder](csv-batch-worker.md). If GitHub can’t load the source files, [use the saved item](csv-batch-worker.md#if-the-pinned-github-source-fails-to-load).

Use one operator on a private, persistent local disk with hard links. Pick one importer.

- `csv-import-worker` applies all invoices together. Use up to 2,000 unquoted rows and 128 KiB with the header `invoice_id,amount_cents`.
- `csv-batch-worker` accepts quoted fields and multiline notes, up to 100,000 invoices and 64 MiB. It commits up to 500 invoices at a time.

Ask shadcn MCP without sharing the file.

> Search for `invoice import` with `search_items_in_registries` and `registries` set to `["primitivesystemsdev/examples#a26f276ba9239197689f3a6b6f1d30034fb39c66"]`. Pass both full names and their commit to `view_items_in_registries`. Compare dependencies and file counts. Stop before installing.

From a shadcn TypeScript app root on macOS or Linux, use npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. npm may download the CLI. For the smaller item, replace the first line with `worker=csv-import-worker`.

```sh
worker=csv-batch-worker
item="https://primitivesystemsdev.github.io/examples/r/1.13.0/$worker.json"
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 view "$item" &&
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add "$item" --dry-run
```

Expect 15 files including `stream/approval.mjs`, plus one dependency (`csv-parse@7.0.3`). The smaller item adds 11 files and no packages. Stop on any overwrite warning, even with exit code 0. After approval, install in the same shell.

```sh
mkdir -m 700 "$worker" &&
npm_config_save_exact=true npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add "$item"
```

Review the files and lockfile. [Try three invoices](https://github.com/primitivesystemsdev/examples/blob/a26f276ba9239197689f3a6b6f1d30034fb39c66/examples/csv-import-worker/INSTALL.md#try-three-invoices) with the small worker. After validation, `apply-checked` refuses a different CSV even if the total matches. Lost the reply? [Check the receipt](#check-which-csv-was-saved) with the original file before doing anything else.

For a new 1.13.0 batch worker, try two failures with synthetic invoices. Each run uses a temporary folder and removes it afterwards.

```sh
node csv-batch-worker/stream/try.mjs
```

Record 5,001 repeats record 1. Preview catches the duplicate before creating a billing database. Now try a file with no repeated IDs.

```sh
node csv-batch-worker/stream/try.mjs --existing-billing
```

Ordinary preview passes. Record 5,001 matches an invoice in the demo billing database. `--check-billing` catches it before the first batch. The original invoice is still the only one in billing.

With permission, [stage and verify a new file](https://github.com/primitivesystemsdev/examples/blob/a26f276ba9239197689f3a6b6f1d30034fb39c66/examples/csv-import-worker/stream/INSTALL.md#stage-a-new-file) from inside `csv-batch-worker/`. Follow the guide through ordinary preview. Only before the first batch, if this folder’s `billing.sqlite` already holds invoices, run the extra check with your saved upload ID in place of `april`.

```sh
node stream/import.mjs preview april --check-billing
```

Require `"billingChecked":true` and the expected row count. Stop on a conflict and check existing receipts. Preview reserves no IDs. If you already started work, reconcile progress with billing first. Even `pending` can mean the first batch committed.

On 1.12.0 or earlier, follow the installed `csv-batch-worker/README.md` without either new flag.

### Check a batched import

Stop other importers. From the folder containing the original `csv-batch-worker/`, use your saved ID and unchanged file. With 1.10.0 through 1.13.0, review the proposed range without importing anything.

```sh
node csv-batch-worker/stream/approval.mjs review april "$HOME/Downloads/April invoices.csv"
```

Stop on an error, `imported` or an unexpected row count. If you lost a reply, retry only the range you approved using the instructions in your installed `csv-batch-worker/README.md`. A new range needs separate approval.

**Still on [1.9.0](https://github.com/primitivesystemsdev/examples/releases/tag/registry-v1.9.0)?** Keep the original 14 files and check the saved request in place.

```sh
node csv-batch-worker/stage.mjs april "$HOME/Downloads/April invoices.csv" --verify &&
node csv-batch-worker/stream/import.mjs check april
```

Require `matches`. Stop on any error or `imported`. For `pending` or `partial`, switch to `csv-batch-worker/` and [preview the saved file with 1.9.0](https://github.com/primitivesystemsdev/examples/blob/registry-v1.9.0/examples/csv-import-worker/stream/INSTALL.md#verify-the-file). This version has no `stream/approval.mjs`. Repeating `work --once` can start the next batch. Check progress and get approval before each batch.

## Try a Next.js report offline

**Already started a report?** Skip setup. If you submitted from the terminal, [read the original records](../examples/bring-a-job/TERMINAL.md#read-the-original-records). For a [hosted report](../examples/next-hosted-report/README.md#check-after-a-lost-approval-reply), use **Check report** with the original account and request ID. Never approve again to check. In the [November example](../examples/next-postgres/README.md), leave the box unchecked and choose **Check report** as the same user. Keep the original ID and month.

### Check a fixed report after the tab closes

If submission is uncertain, keep the original request and reconcile it in Runs. Never resubmit to check. This rehearsal starts with a saved receipt for an accepted run. Try the read side of the Next.js Server Action with a synthetic receipt, in-memory SQLite and simulated HTTP responses. This adds no page or worker.

> Use `view_items_in_registries` with `{"items":["primitivesystemsdev/examples/next-report-recovery#a26f276ba9239197689f3a6b6f1d30034fb39c66"]}`. Check the file count and dependencies. Stop before installing.

Use a TypeScript app configured for shadcn on macOS or Linux with Node 24.24+ on 24.x and npm 11. For a fresh install, use the 1.13.0 URL from the app root. Leave the [1.11.3 alias](#save-a-project-alias) unchanged.

```sh
item='https://primitivesystemsdev.github.io/examples/r/1.13.0/next-report-recovery.json'
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 view "$item" &&
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add "$item" --dry-run
```

Expect seven new files under `next-report-recovery/` and no dependency changes. Stop on any conflict or error. After approval, reserve a fresh folder and install in the same shell.

```sh
mkdir -m 700 next-report-recovery &&
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add "$item"
```

Already installed [1.11.4](https://primitivesystemsdev.github.io/examples/r/1.11.4/next-report-recovery.json), [1.11.3](https://primitivesystemsdev.github.io/examples/r/1.11.3/next-report-recovery.json) or the [1.11.2 item](https://primitivesystemsdev.github.io/examples/r/1.11.2/next-report-recovery.json)? Keep its files together and use a separate app for 1.13.0.

For the new install, after review and approval, follow the [one-time SDK setup](https://github.com/primitivesystemsdev/examples/blob/a26f276ba9239197689f3a6b6f1d30034fb39c66/examples/next-hosted-report/REHEARSE.md#one-time-sdk-setup) in `next-report-recovery/README.md`. It downloads `@primitivesystemsdev/sdk@0.2.4` separately inside the rehearsal folder. Then run offline from the app root.

```sh
env -i PATH="$PATH" node --no-global-search-paths next-report-recovery/bring-a-job/recover-report.mjs
```

Expect `missing` for a different owner, then `pending` and `matched` for the original owner. The sales total is 750 cents. The simulated operator check shows a $0.009000 approved hold and a $0.006000 settled cost. No job is submitted or money charged.

Only a trusted operator should [check the saved charge](https://github.com/primitivesystemsdev/examples/blob/a26f276ba9239197689f3a6b6f1d30034fb39c66/examples/next-hosted-report/README.md#check-the-saved-app-record) with `checkRecorded`, the separate approval record and a SELECT-only connection to the primary. Recheck access every time. Keep billing details out of the browser. For `pending`, check later. An absent cost does not mean zero.

For a fixed, non-sensitive snapshot, [prepare a hosted report once](../examples/next-hosted-report/README.md#prepare-your-report-once). This separate path can cost money. Use a private durable database and [check the session and access on every action](../examples/next-hosted-report/README.md#wire-the-two-actions). Keep the review read-only by default. Only for a new trial nobody has tried to approve, the [optional spend button](../examples/next-hosted-report/README.md#optional-spend-button-for-the-test-operator) lets the test operator approve the exact input and cost. Never enable it to recover a result.

### Try the November report with simulated PostgreSQL

For a new trial, [download `next-offline-c1dea2ef.zip`](https://github.com/primitivesystemsdev/examples/releases/tag/next-offline-c1dea2ef). Check the SHA-256 on the release page, extract it outside your app and keep `node_modules/` in place. From `next-offline/` on macOS or Linux, use Bash or Zsh with Node 24.24+ on 24.x.

```sh
unset NEXT_REPORT_TEST_SOCKET
node --test examples/next-postgres/client.test.mjs
```

Expect five passes, including a lost save reply and a fresh client checking the same request. PostgreSQL and browser requests are simulated. For a report with fixed input, `START.md` also has a Server Action test.

For live orders, choose **one** installer. Both create `postgres-worker/`. Keep an existing worker in place.

- [Add the shadcn item](#add-a-postgresql-worker) to poll continuously or pick up one report per run. In shadcn MCP, search the pinned registry for `Next.js PostgreSQL`. With an older alias, try `PostgreSQL`. The item adds `pg` and its types. [Connect your own Next.js route](../examples/next-postgres/README.md#add-one-app-router-route) and skip the worker download.
- For [inactive Next.js templates](../examples/first-worker-package/README.md#add-a-background-worker-to-nextjs), run `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.41.0 --init --postgres --nextjs` from a Next.js 16 TypeScript project with a root `app/` and an unused `/reports` subtree. Review the route, client and panel in `postgres-worker/nextjs/` before copying. You supply the database dependencies and access checks.

## Add a PostgreSQL worker

Use a TypeScript app with shadcn configured, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Check that `postgres-worker/` is unused. From the app root, inspect the [pinned source](https://github.com/primitivesystemsdev/examples/tree/8e703787adc4f7f779ce81e8996b6c73303bca0c/examples/postgres-worker) and preview the changes.

```sh
item="primitivesystemsdev/examples/postgres-worker#8e703787adc4f7f779ce81e8996b6c73303bca0c"
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 view "$item" &&
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add "$item" --dry-run
```

Look for 17 new files in `postgres-worker/`, `pg@8.23.1` and `@types/pg@8.23.1`. To install, run the last command again without `--dry-run`. Review the diff. Installing the files leaves the database alone. Check the handler offline from the app root. Expect two passes.

```sh
node --test postgres-worker/server/route.test.mjs
```

For a report that needs several pages, [check whether the month is final](../examples/postgres-worker/README.md#when-the-report-takes-more-than-five-minutes) before starting a worker. Use a separate queue for fixed rows. If refunds can still arrive, use the single query below and keep it well under five minutes.

Open `postgres-worker/server/README.md`. [Start the November report](../examples/postgres-worker/README.md#set-up-the-local-database) in a fresh PostgreSQL 17 database. To watch a second process pick it up, open [`postgres-worker/server/SERVICE.md`](../examples/postgres-service/SERVICE.md#check-pickup-with-sample-orders) **before** running `node demo.mjs work`. The service needs a dedicated pool exported from `pool.mjs`. Then [connect a Next.js route](../examples/next-postgres/README.md) or [use the Fetch handler](../examples/postgres-worker/route.md). To try it outside an app, [download the ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/postgres-worker-5127c4ed).

### Run a scheduled report

Want the process to exit after one pass? Use the 1.8.0 shadcn item in a fresh project. Older copies can reject or ignore `--once`. Leave existing workers and queues in place.

Follow [the sample setup](https://github.com/primitivesystemsdev/examples/blob/b40deea550e1a89578207dec676d445874524dd3/examples/postgres-service/SERVICE.md#check-pickup-with-sample-orders) through `pending`. In terminal B, run this from the app root **instead of** starting the polling service.

```sh
node postgres-worker/server/service.mjs --once
```

The worker tries to claim **any eligible report** and closes its pool. `succeeded` means one report finished. `idle` means none was available. Neither identifies your request. Check the original November sample in terminal A with `node demo.mjs confirm` before running another pass, including after an error or a lost reply. [Read the exit codes](https://github.com/primitivesystemsdev/examples/blob/b40deea550e1a89578207dec676d445874524dd3/examples/postgres-service/SERVICE.md#pick-up-at-most-one-report).

## Try a standalone calculation

A warehouse gets ten units each morning. Would another 50 units in reserve prevent a shortage? This [TypeScript job](../examples/netlify-forecast/jobs/stock-year.ts) takes a seed, a reserve and a number of years. It can run without your database.

Use an ESM project with shadcn configured, TypeScript targeting ES2020 or later, npm 11 and Node 24.24+ on 24.x. Check that `forecast-job/`, `jobs/stock-year.ts` and `jobs/stock-year.json` are unused. In Bash or Zsh, preview from the project root.

```sh
item="primitivesystemsdev/examples/forecast-job#c03c268bd3a5752741dfc4d8d0b0381165287833"
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 view "$item" &&
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add "$item" --dry-run
```

Expect five files and `@primitivesystemsdev/sdk@0.2.5`. Check the SDK version in your app and lockfile first. The preview can show `+` even when the install would replace an existing version. If the version or range differs, use a fresh project or get approval for the change.

To install with an exact npm dependency, run this in the same shell.

```sh
npm_config_save_exact=true npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add "$item"
```

Review the files and lockfile, then run the local check from the project root.

```sh
node forecast-job/check.mjs
```

Starting each year with 100 units, the warehouse ran short in 379 of 1,000 years. With 150 units it ran short in 199. The check runs locally without an account. For a larger workload, [time it first](../examples/netlify-forecast/README.md#measure-your-calculation-first). The [installed guide](../examples/netlify-forecast/forecast-job/README.md#optional-preview) explains how to inspect a deployment plan offline.

**Could a larger forecast outlast an API Gateway request?** The handler is separate from the five registry files. From an examples checkout, [try the Lambda handler without AWS](../examples/lambda-forecast/README.md#try-it-without-aws). After a lost 202, the owner recovers the same 379 stockouts with GET. If Lambda never received the run ID, stop at `409 unknown` and reconcile the original run before doing anything else.

### Save the same forecast and read it later

Already requested `reserve-100`? Skip to `confirm` below. For a new trial, use the job above or the 1.11.3 alias version. First Worker's `--init --forecast` runs a different simulation. The `--from` option needs a function.

On private, persistent local disk, check that `stock-run.mjs`, `stock-input.json` and `first-job-stock/` are unused. Save this as `stock-run.mjs` at the project root.

```js
import job from "./jobs/stock-year.ts";
export function calculate(input) {
  return job.run(job.input.parse(input), { signal: AbortSignal.timeout(5000) });
}
```

Review the adapter and its imports before running them. npm may download First Worker.

```sh
(set -C; umask 077; printf '%s\n' '{"seed":41,"reserve":100,"years":1000}' > stock-input.json) &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.91.0 --init --from './stock-run.mjs#calculate' --name stock &&
node first-job-stock/worker.mjs check-module &&
node first-job-stock/worker.mjs request reserve-100 < stock-input.json
```

Reopen the project in a new terminal. Confirm the original input after a lost request or worker reply. Keep the queue, input, adapter, job and SDK unchanged. The worker pins only the adapter’s contents.

```sh
node first-job-stock/worker.mjs confirm reserve-100 < stock-input.json
```

Stop on errors or `conflict`, even if the command exited successfully. Run this only if the status is `pending` and no worker is running.

```sh
node first-job-stock/worker.mjs work-checked reserve-100 < stock-input.json
```

Once the status is `succeeded`, read the saved answer. Expect `"stockouts":379`.

```sh
node first-job-stock/worker.mjs result-checked reserve-100 < stock-input.json
```

<a id="let-this-project-search-both-examples"></a>

## Save a project alias

Review the [catalog](https://github.com/primitivesystemsdev/examples/blob/5b8f932d59ef3b677dc0ce80eba417338d32afb4/registry.json) and [1.11.3 release](https://github.com/primitivesystemsdev/examples/releases/tag/registry-v1.11.3). `@primitive-systems` is a [custom alias](https://ui.shadcn.com/docs/registry/namespace) in your project's `components.json`. It isn't a shadcn directory listing. Searches can reach several registries, including GitHub. Use public search terms.

With permission, open the TypeScript app root that contains `components.json` and `tsconfig.json`. Check that `@primitive-systems` is free. If it’s taken, keep it. For a one-off trial, use the [direct report URL](#check-a-fixed-report-after-the-tab-closes) or [search GitHub](#search-github-without-changing-the-project). Skip `registry add`. Use Bash or Zsh with Node 24.24+ on 24.x and npm 11. npm can download the CLI.

```sh
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 registry add '@primitive-systems=https://primitivesystemsdev.github.io/examples/r/1.11.3/{name}.json'
```

Check the diff. You should see the new entry under `registries` and keep your existing settings. Restart shadcn MCP to pick up the change.

Keep a [1.11.2 alias](https://github.com/primitivesystemsdev/examples/releases/tag/registry-v1.11.2) for its original seven items. The [1.8.0 alias](https://github.com/primitivesystemsdev/examples/releases/tag/registry-v1.8.0) has five items and 1.10.0 has six. Keep existing files and queues together. Never reinstall to check a saved request. Since 1.5.3 the report worker stops if it finds SQLite sidecar files without `requests.sqlite`.

**Restoring a saved report?** If `requests.sqlite` is missing, stop. An empty folder can still look like a new queue. Keep all SQLite files together and restore the complete original queue before starting the app or worker.

Since 1.5.1, the PostgreSQL worker rejects string amounts before saving a report. If you changed the sample column to `bigint[]`, review existing totals against your orders. The Node driver can return those payments as strings.

## Search before installing

A report takes 90 seconds and needs live orders from PostgreSQL. In a fresh shadcn MCP session, try this after saving the alias.

> Search `@primitive-systems` with the query `Next.js PostgreSQL`. Use `view_items_in_registries` on the match. How many files and which packages would it add? Stop before installing.

Expect `@primitive-systems/postgres-worker`, 17 files, `pg@8.23.1` and `@types/pg@8.23.1`. If a longer search comes up empty, try just the database name. Searching for “background worker that can run a 90-second report using live orders in PostgreSQL” returned no matches in shadcn 4.24.1.

MCP shows the count. To see each target path, preview the change from the app root.

```sh
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add @primitive-systems/postgres-worker --dry-run
```

In a fresh app, expect 17 new files under `postgres-worker/`. Check that the preview left the project unchanged.

Search the 1.11.3 alias from your app root. View the optional chat route by name.

```sh
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 search @primitive-systems -q 'background worker'
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 view @primitive-systems/ai-sdk-chat-route
```

- `@primitive-systems/next-report-recovery` [checks a saved report offline](#check-a-fixed-report-after-the-tab-closes) with simulated replies.
- `@primitive-systems/csv-batch-worker` [previews an invoice batch](#choose-a-csv-importer) before approval.
- `@primitive-systems/csv-import-worker` [checks a local batch](#import-three-invoices) after a lost reply.
- `@primitive-systems/postgres-worker` supplies the [database worker](#add-a-postgresql-worker).
- `@primitive-systems/forecast-job` in the 1.11.3 catalog uses SDK 0.2.3. It can downgrade an app on 0.2.5. For that app, use the [direct GitHub install](#try-a-standalone-calculation).
- `@primitive-systems/report-worker` saves a request in SQLite, runs the report after the caller exits and serves a verified download to its owner.
- `@primitive-systems/ai-sdk-chat` adds an approval panel to an AI SDK 7 React app. Keep the [earlier panel instructions](https://github.com/primitivesystemsdev/examples/blob/effc2716f480e8f03c55218e3835d82728a47afd/examples/ai-sdk-chat/README.md) for older projects.
- `@primitive-systems/ai-sdk-chat-route` [reopens the saved decision](#recover-an-ai-sdk-chat-decision) with the matching 1.11.3 panel.

If the client can't see the registry, check that it opened the folder with the edited `components.json`. Try the CLI search there before changing any more settings.

## Import three invoices

Lost a reply? In the original `csv-import-worker/` folder, keep the CSV, queue and billing database together. [Check the file and receipt](#check-which-csv-was-saved) before setup. Leave any existing installation in place.

For a fresh example with the [project alias](#save-a-project-alias), try this in shadcn MCP.

> Use `get_project_registries` to check for `@primitive-systems`. Search for `CSV import` with `search_items_in_registries` and `registries` set to `["@primitive-systems"]`. Inspect `@primitive-systems/csv-import-worker` with `view_items_in_registries`. Stop before installing.

In the app root, preview the files. Expect 11 new files in `csv-import-worker/` and no package additions.

```sh
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add @primitive-systems/csv-import-worker --dry-run
```

Only after review and approval, install on one private persistent disk. Stop if the folder exists or any step fails.

```sh
mkdir -m 700 csv-import-worker &&
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add @primitive-systems/csv-import-worker --yes
```

Follow the installed `csv-import-worker/README.md` to validate the sample, apply the three rows and check the receipt.

### Check which CSV was saved

Use the original `csv-import-worker/` folder with the saved CSV and databases. Stop if you cannot identify them. For 1.7.0 through 1.11.3, check the file and job definition in one command.

```sh
node app.mjs check apr < invoices.csv
```

Only `imported` confirms the invoices were written. Stop on any error. This check never submits or applies a batch.

**Already using 1.6.0?** Keep the [original installation](https://github.com/primitivesystemsdev/examples/blob/6e62c2b792273feb4fac84870e7d6d317c5182f6/examples/csv-import-worker/INSTALL.md). Its `status apr` checks only the batch ID, so a replaced file can still show `imported`. Use this check in Bash or Zsh instead.

```sh
node --input-type=module <<'JS'
import { isUtf8 } from "node:buffer";
import { readFileSync } from "node:fs";
import { readJobStatusChecked } from "./first-job/client.mjs";
import { readImport } from "./app.mjs";

const csv = readFileSync("invoices.csv");
if (csv.length > 128 * 1024 || !isUtf8(csv)) throw new Error("Check the original CSV.");
const input = Buffer.from(JSON.stringify(csv.toString("utf8")));
const saved = await readJobStatusChecked("apr", input);
if (saved.ok) {
  console.log(JSON.stringify(await readImport("apr")));
} else {
  console.error("Cannot confirm this file for apr. Stop and check the original upload.");
  process.exitCode = 1;
}
JS
```

This checks the saved bytes, including line endings, and the job definition before reading the app receipt. It never saves or applies a batch. Only `imported` confirms the invoices were written. Stop on any error.

## Try the report in three processes

Since 1.11.1, `requests.mts` checks the original JSON with the selected worker’s parser. A duplicate `region` or a `budgetMs` of `1.0000000000000001` returns `400 invalid_report` before the app validator runs. Keep older queues with their original files.

Review the [16 source files](https://github.com/primitivesystemsdev/examples/blob/cf0499f7c2e067898f875935002293c8a769c9b1/registry.json) and [instructions](https://github.com/primitivesystemsdev/examples/blob/cf0499f7c2e067898f875935002293c8a769c9b1/examples/own-function/INSTALL.md) before installing. Use the command below with an alias for 1.11.1 through 1.11.3. If yours points elsewhere, leave it in place and use the [pinned GitHub install](../examples/own-function/README.md#install-the-report-in-an-existing-app) for new work. Never reinstall to recover a saved report.

```sh
mkdir -m 700 report-worker &&
npx --workspaces=false --ignore-scripts --yes shadcn@4.24.1 add @primitive-systems/report-worker --yes
```

If setup stops, inspect the directory before continuing. Review `report-worker/README.md` and the installed code. Before editing it, run the [approved-report check](../examples/own-function/README.md#install-the-report-in-an-existing-app) from the app root. It uses a private temporary directory and leaves your installed queues closed.

```sh
node report-worker/check-approved.mjs
```

Run the sample one command at a time. You can close the terminal after the first command and finish in another one from the same app root.

```sh
node report-worker/report-demo.mjs request
```

If you missed the reply, **skip `request`**. In 1.2.0 through 1.11.3, check the original queue with the same `sample.json` bytes.

```sh
node report-worker/report-demo.mjs confirm
```

This only reads the saved job. If the check fails, stop and check the original app, database and input. Releases 1.0.0 and 1.1.0 lack the sample's `confirm` command. If you lose a reply on either version, keep the original queue and stop before submitting again.

If the report is pending, run the worker once. Skip this step if it's finished.

```sh
node report-worker/report-demo.mjs work
```

Once it's finished, download the result.

```sh
node report-worker/report-demo.mjs download
```

Expect a 64-byte JSON report with a p95 of 260 ms. The sample calls the handler in process. It starts no server and needs no account. The worker needs the same private local disk as the app. Keep the generated SQLite file out of source control.

To stop including this registry in searches, remove just its entry from `components.json`. The installed files and saved requests stay on disk.
