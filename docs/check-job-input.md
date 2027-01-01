# Will the CLI send the same job input I wrote?

Check the **original UTF-8 file** before using `primitivectl run`. With the [signed 0.2.0 client](https://primitivesystems.dev/docs/install), duplicate fields can disappear, numbers can change, and an invalid UTF-8 sequence can turn into a replacement character. Once a parser has changed the input, the server cannot reconstruct it.

Use Node 24.24+ on 24.x for this walkthrough. Run [the local check](../examples/check-job-input.mjs) from the repository root. It needs no install, account or network.

```sh
printf '%s\n' '{"orderId":9007199254740993}' | node examples/check-job-input.mjs
```

Expect exit 1 and a `number` error. An unquoted ID like this can become `9007199254740992`. If the job expects a string, preserve the original digits in quotes.

```sh
printf '%s\n' '{"orderId":"9007199254740993"}' | node examples/check-job-input.mjs
```

Expect exit 0 and byte counts. Keys, input values, source snippets and filenames stay out of the summary. The optional location uses one-based lines and Unicode code points. An error without a location applies to the file as a whole.

## Recover a rejected function sample

`--try-function` stopped with “Use --check-input to diagnose it.” Before formatting or parsing the file, check the original synthetic `sample.json`. Run it from the app package with npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. `npx` may download the CLI.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.62.0 --check-input < sample.json
```

The check reads stdin, prints byte counts or a diagnostic and leaves your app alone. Try a file with two values for the same field.

```sh
printf '%s\n' '{"minutes":12,"minutes":15}' |
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.62.0 --check-input
```

Expect exit 1 and a `duplicate` error at line 1, column 15. Check with the data owner before choosing either value. Fix the source, export `sample.json` again and repeat the first check.

After exit 0 and `"ok":true`, return to the review.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.62.0 --try-function './src/report.ts#buildReport' < sample.json
```

Look for `"mode":"review"`. This command reads the entry without running your code.

Passing the [JSON checks](#what-the-check-covers) doesn’t tell you whether the values are right or whether `buildReport`, its imports and its input type will work together.

Already using the GitHub extension? From [v1.28.1](https://github.com/primitivesystemsdev/gh-first-worker/releases/tag/v1.28.1) you can check the same file with `gh first-worker --check-input < sample.json`.

## Choose a worker in OpenCode

**Lambda forecast timed out?** [Check the original report first](#plan-a-lambda-forecast). The save may have succeeded.

**FastAPI or NiceGUI?** [Check a saved request first](#plan-a-fastapi-csv-or-nicegui-invoice-match) if a reply went missing.

**Already requested a Next.js report or lost the reply?** Skip setup. [Check the saved request](../examples/next-postgres/README.md#check-an-existing-report-in-your-app) with the original account, user, ID and month. In the November demo, leave the box unchecked and choose **Check report**. Don’t submit again.

**New Next.js 16 monthly orders report?** If your app and worker can share a PostgreSQL primary, [ask for a route plan](#plan-a-nextjs-report) after checking the plugin version below.

**Might have submitted a hosted job?** Skip setup. [Check the original attempt](#check-a-hosted-attempt).

**New report too slow for a serverless request?** For a small, self-contained TypeScript calculation with non-sensitive data, [compare a synthetic forecast locally](#try-a-stock-forecast). For live PostgreSQL reads, [preview a database worker](#preview-a-postgresql-worker).

If your queue already finishes the report on time, keep it. Still choosing? The optional First Worker plugin for OpenCode V2 offers `primitive_choose_worker`. It uses seven answers to suggest where the job could run. It reads no files or session data. The separate input checker needs read permission for one sample file. Neither tool starts jobs or needs Primitive credentials. OpenCode and your model provider may see the conversation. Use labels and synthetic data.

**Already using [OpenDock](https://www.opendock.net/market)?** Run `/market background worker` in the OpenCode V2 terminal. Select `@primitivesystemsdev/first-worker` and press Enter once. If missing, refresh with `Ctrl+R` or try `/market @primitivesystemsdev/first-worker`.

Skip the first action, **Install for all projects**. Choose **Show the OpenDock page** to see the [listing URL](https://www.opendock.net/plugins/primitivesystemsdev--first-worker), dismiss it and choose **Back**. The menu and listing leave the version open. You can use `primitive_choose_worker` below without the listing’s `npx --offline` step. OpenCode keeps its own plugin cache.

**Using [OpenDock 0.2.1](https://github.com/qunqin24/opendock/blob/688d0dc561a205da4e2cb32efa32f7e29f02fe84/packages/opencode-plugin/src/index.ts#L183-L212)?** After reviewing the package below, you can use `opendock_install` with `{"name":"@primitivesystemsdev/first-worker@0.92.2","scope":"project"}` instead of editing the file. Check the exact version and project scope in the permission request. Decline if either differs. In 0.2.0 this tool drops the version, so use the file instead.

Check `plugins` in `.opencode/opencode.jsonc` or `.opencode/opencode.json` before reloading. If you installed globally, check those filenames under `$XDG_CONFIG_HOME/opencode` (default `~/.config/opencode`). Replace a bare name in place. Keep just one entry.

**Already added First Worker from [Pansy](https://hub.pansyai.dev/plugins/@primitivesystemsdev/first-worker)?** OpenCode V2 still reads the card’s `plugin` entry. It leaves the version open. Check which version loaded before you continue. To pin a version, replace the existing entry and keep just one copy.

For a new setup, review [First Worker 0.92.2 on npm](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.92.2?activeTab=code), including `opencode/job-input/index.js`. In a trusted project, add one entry to `plugins` in the [OpenCode configuration](https://opencode.ai/docs/plugins/). Use only one source for this plugin. Keep unrelated settings. Here’s a new `opencode.json`.

```json
{
  "plugins": ["@primitivesystemsdev/first-worker@0.92.2"]
}
```

OpenCode downloads the plugin. Already using [0.36.0](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.36.0) or [0.41.0](https://github.com/primitivesystemsdev/examples/blob/7820b2d868faf5baa49410dbc975b976ac34a2cf/opencode/job-input/index.js)? Keep it for the original seven-answer prompt and input check. If you pinned 0.79.0, 0.81.0 or 0.92.1, you can keep that too. Skip any example its schema doesn’t list.

**Check the loaded plugin.** Reopen the project in OpenCode, then run `opencode plugin list` from that directory. With the pin above, look for `primitive-job-input` and `0.92.2`. An early check can show `No plugins found`. If the list stays empty, shows dashes or reports another version, stop and check for duplicate sources.

Updating your app’s lockfile leaves the OpenCode pin unchanged. To use the version installed in your app, [resolve its directory](#check-a-sample-in-opencode) and replace the entry.

For Lambda, skip to the [forecast prompt](#plan-a-lambda-forecast). For Python, skip to the [FastAPI or NiceGUI prompts](#plan-a-fastapi-csv-or-nicegui-invoice-match). Otherwise try this synthetic report.

```text
My report takes 90 seconds. The request times out after 10.
Call primitive_choose_worker once with the following facts.
{
  "mayRunInRequest": false,
  "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false,
  "sharedPrivateDisk": true,
  "calculation": "other",
  "jobSize": "unknown",
  "data": "sensitive"
}
Show me the returned JSON, then stop. Don't read files, run commands or start a job.
```

Expect `local_worker`, a reason, a check to try and a guide. That choice assumes the app and worker can both write to the same private, persistent directory on one machine. [Try it with a sample](#run-the-checked-sample-as-a-first-background-job).

Change just one answer at a time in the original prompt.

| Change | Expected path | Why |
| --- | --- | --- |
| `existingQueueMeetsDeadline` to `true` | `existing_queue` | The current queue already finishes in time. |
| `sharedPrivateDisk` to `false` | `database_queue` | The app needs durable storage that the worker can reach. If both use PostgreSQL, [try the report with npm](../examples/first-worker-package/README.md#start-a-postgresql-worker) or [preview the worker files first](#preview-a-postgresql-worker). |

For a small, non-sensitive TypeScript calculation that needs no files or network, [try the stock forecast](#try-a-stock-forecast). For your own report, [check the seven answers](first-worker.md#where-should-a-90-second-report-run) first. If your 90-second job gets `compare_hosted`, [compare the saved answer with a 120-second limit](first-worker.md#try-your-90-second-report-on-primitive). The plugin grants no permission to upload or run code.

See [what each answer changes](../examples/worker-planner/README.md#choose-where-a-job-runs). To undo setup, remove only this plugin’s entry, reopen the project and check the list again. Keep any saved work.

### Plan a Lambda forecast

**Already clicked Start or unsure?** Skip setup. In the original app, sign in as the original owner and read the original report by ID. The [Lambda example](../examples/lambda-forecast/README.md#what-gets-saved) uses `GET /reports/{id}`. Stop there, whatever it returns. A 404 or `409 unknown` doesn’t make another POST safe. Keep the ID out of chat.

**New forecast?** This example fits a self-contained TypeScript calculation that can outlast the request. It needs non-sensitive data, a request of at most 256 KiB and a result of at most 64 KiB. The app and worker share no disk. For live queries, [preview a database worker](#preview-a-postgresql-worker) instead.

**Check the schema before asking.** Run `opencode plugin list` and note the loaded version or local path. Open `opencode/job-input/index.js` from that exact copy. For 0.92.2, you can use the [package code on npm](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.92.2?activeTab=code). Find `primitive_choose_worker` and check that `exampleNames`, the list behind `exampleFor`, includes `lambda_forecast`. If it’s missing, skip the prompt and read the [Lambda example](../examples/lambda-forecast/README.md#try-it-without-aws).

Send this prompt and the JSON below in one message.

```text
Call primitive_choose_worker once with this JSON. Show path and example.existingJob first, then the rest.
Stop. Don't read files, download anything or run commands.
```

```json
{
  "mayRunInRequest": false,
  "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false,
  "sharedPrivateDisk": false,
  "calculation": "standalone_typescript",
  "jobSize": "small",
  "data": "non_sensitive",
  "exampleFor": "lambda_forecast"
}
```

Expect `compare_hosted` and an `example` for testing a lost `202` offline with synthetic data. The trial needs no AWS account. Approve its download, install and tests before running anything. Hosting needs separate approval.

**Already have a queue that meets the deadline?** Change only `existingQueueMeetsDeadline` to `true`. Expect `existing_queue` with no `example`, even with `exampleFor` set. Keep that queue and skip the trial.

### Plan a FastAPI CSV or NiceGUI invoice match

**Already tried to save?** Skip setup. Keep IDs, data and credentials out of chat.

- For **FastAPI readings**, use `GET /exports/{key}` as the original owner on the original app and database. A 404 can mean lost access or a missing record. Don’t POST again to check.
- In the **NiceGUI sample**, reopen the same account with the original `matches.db` and choose **Check again**. Stop if the database or request is missing. Don’t initialize another queue.

For a new job, choose one synthetic prompt. Omit `includeExample`, even if false. If the loaded plugin lacks the `exampleFor` value, use the linked guide directly.

**FastAPI and PostgreSQL.** The CSV exceeds 64 KiB and needs to finish after the tab closes.

```text
Call primitive_choose_worker once. Show example.existingJob first, then the JSON. Stop. Don't read files or run commands.
{
  "mayRunInRequest": false, "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false, "sharedPrivateDisk": false,
  "calculation": "other", "jobSize": "large", "data": "sensitive",
  "exampleFor": "fastapi_csv"
}
```

Expect `database_queue`. The [service test](https://github.com/primitivesystemsdev/examples/blob/5271473f691507f1d05b9ce0a156b50e9afcb824/python/postgres_reports/readings/RAILWAY.md#check-pickup-locally) in `example.test` needs a disposable PostgreSQL database. Look for `test_build_expire_and_stop` to pass without a skip. It checks 1,001 rows and keeps the receipt after expiry.

Prefer Docker? [Try a separate Compose demo](https://github.com/primitivesystemsdev/examples/releases/tag/fastapi-csv-worker-c264b811) with temporary PostgreSQL. The API restarts before the worker picks up the request. If the save reply goes missing, [check for the original request](../python/postgres_reports/readings/compose/README.md) in the same project.

**NiceGUI and SQLite.** The app and worker share a private, persistent directory on one machine.

```text
Call primitive_choose_worker once. Show example.existingJob first, then the JSON. Stop. Don't read files or run commands.
{
  "mayRunInRequest": false, "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false, "sharedPrivateDisk": true,
  "calculation": "other", "jobSize": "small", "data": "non_sensitive",
  "exampleFor": "nicegui_invoice"
}
```

Expect `local_worker`. In the [invoice trial](https://github.com/primitivesystemsdev/examples/releases/tag/nicegui-invoice-69663cf1), North reopens a match of two invoices after a restart. South should initially see **No saved request** for the same ID. Keep the demo on loopback.

If `example` is absent, show `nextCheck` and stop. Get separate approval for downloads, setup and running a worker.

### Plan a Next.js report

**Save uncertain?** Stay in the original app and [check the saved request](../examples/next-postgres/README.md#check-an-existing-report-in-your-app). Skip planning and setup.

For a new report, try this synthetic prompt with the pinned plugin. Version 0.92.2 uses CLI 0.92.1 for both plans and `example.missing.setup`. The prompt also works with 0.74.0. Plugins 0.61.6 and 0.71.0 lack `exampleFor`.

```text
I need a monthly orders report in Next.js 16. Call primitive_choose_worker once.
{
  "mayRunInRequest": false, "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false, "sharedPrivateDisk": false,
  "calculation": "other", "jobSize": "unknown", "data": "sensitive",
  "exampleFor": "nextjs_monthly"
}
Show the returned JSON and stop. Don't read files, run commands or start a job.
```

For `database_queue`, choose one check in the trusted TypeScript App Router package serving the signed-in page. Two apps can both return valid plans. Ask before downloading or running the CLI. Use npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Both checks read names only and write no project files.

**JSON for the agent.** Prefer this check when the agent reads the result. Use `example.planJson.run`.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --plan-next-report --json
```

Check the exit code and one JSON object on stdout against `example.planJson`. Require `stop: true` and `setupAuthorized: false` even for a successful plan. Exit 0 can mean the worker already exists, so it never gives permission to install. Keep any existing worker. For a missing worker, show the paths and review checks. Stop in all cases, including refusals and mismatches. Never run `example.missing.setup` from this result. Any next step needs separate approval.

For example, an app with `app/(dashboard)/reports/page.tsx` and `app/(marketing)/feed.xml/route.ts` gets `PLAN_API_REPORTS`. The existing page keeps `/reports`. The plan puts the report API at `/api/reports` in `app/api/reports/[[...path]]/route.ts`, but creates nothing.

**Text plan.** To read the result yourself, use `example.plan`.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --plan-next-report
```

Stop on errors, `REFUSED_*` or unfamiliar output. If the Worker line says `found`, keep that worker and skip setup. For `missing` with `PLAN_REPORTS` (`/reports`) or `PLAN_API_REPORTS` (`/api/reports`), check rewrites, middleware and existing callers. Ask separately before running `example.missing.setup` once. Review the inactive templates and fitted paths before approving `example.missing.test`. It simulates storage. [Connect report access](../examples/next-postgres/README.md#connect-report-access) before use. Skip the standalone setups below.

**Older plugins.** Versions 0.74.0, 0.79.0 and 0.92.1 use CLI 0.73.0 for JSON and 0.71.0 for text. Versions 0.72.0 and 0.73.0 offer only the text plan. If you keep one of these, use the command it returns.

### Try a stock forecast

**Already tried saving the forecast as `demo-1`?** Leave the worker in place and don’t submit again. From the original folder containing `forecast-worker/`, run this read-only check.

```sh
node forecast-worker/first-job/worker.mjs confirm demo-1 < forecast-worker/sample.json
```

If pickup fails, use that same check. A hint like `node first-job/worker.mjs status demo-1` can show a different app’s result from here. If you saved through `route-demo.mjs` instead, read its separate `route-demo-1` request with `(cd ./forecast-worker && node route-demo.mjs read)`.

For a new forecast, use the [pinned plugin](#choose-a-worker-in-opencode). Forecasts require plugin 0.43.0 or later. Leave out `exampleFor` when using `includeExample`. Combining them returns an input error.

```text
My calculation exceeds a 10-second serverless request. For a synthetic stock forecast,
call primitive_choose_worker once and show the JSON. Stop without opening files,
running commands or starting a job.
{
  "mayRunInRequest": false, "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false, "sharedPrivateDisk": false,
  "calculation": "standalone_typescript", "jobSize": "small",
  "data": "non_sensitive", "includeExample": true
}
```

Expect `compare_hosted` with `example.compare`. The forecast still runs locally. If both processes can share persistent private disk on one machine, change only `sharedPrivateDisk` to `true`. Expect `local_worker` without the comparison.

With approval, run `example.setup` in an empty private folder on your development machine. The plugin returns instructions only. `npx` may download CLI 0.42.1. Review the generated files, then run `example.save` once and `example.confirm` from that same folder.

Read the status before continuing. Stop on any error or `conflict`, even with exit code 0.

- `pending` — If no worker is active, run `example.pending.run` once and confirm again.
- `succeeded` — Use `example.succeeded` to read the result. Expect 623 stockouts in 10,000 synthetic months.

Stop here for `local_worker`.

**No shared disk?** For `compare_hosted`, keep the original folder and the confirmed `demo-1` result. Skip setup and save. Ask before staging or running code.

1. Run `example.compare.stage` once. Skip it if `forecast-worker/review/` already exists.
2. [Check the forecast copy](../examples/first-worker-package/README.md#check-the-forecast-copy) from the same parent folder. Use just the first block there with its newer CLI. Require `Match. All 5 files` and review the three job files. Stop on any error.
3. If you trust the code, run `example.compare.check`. Expect `"matchesSavedResult":true`. This replays the copy locally. It can still match after you edit the original `forecast.ts`.

Nothing was uploaded. [Rehearse a lost reply offline](../examples/bring-a-job/README.md#rehearse-a-lost-reply-offline) with this forecast before choosing a host. Uploading code and spending credit each need separate approval.

### Check a hosted attempt

Never relaunch to check. Keep records and IDs out of chat. The trial tool returns instructions only. Plugin 0.61.6 uses CLI 0.61.5. With plugin 0.55.0 or 0.57.0, skip this prompt and use the links directly.

```text
Call primitive_trial_guide with {"step":"unsure"}. Show the reply and stop. Don't read files or run commands.
```

- [Preset CSV](hosted-export.md#keep-the-csv-or-recover-a-lost-reply) (`check_csv`) — Return to the original tab or check the original CLI receipt.
- [TypeScript terminal helper](../examples/bring-a-job/TERMINAL.md#read-the-original-records) (`inspect_terminal`) — Plugin 0.61.6 suggests a folder-only check. To match an approval, follow the linked `--expect-review` check with the digest from your original notes. Plugins 0.71.0 and 0.72.0 include that check. A saved run ID leaves the hosted result unverified.

**No prior attempt?** [Check the retry locally](hosted-export.md#try-the-export-without-cloning-the-repo) (`fresh_csv`). The separate hosted preset uses 200 synthetic rows and never runs your forecast. Get separate approval for one launch and for saving a file.

### Preview a PostgreSQL worker

**Already submitted or unsure?** Skip setup. Check access and confirm the original owner, ID and input against the original database. For a custom query, use `confirm(pool, { owner, id, input })` from the original `postgres-worker/server/queue.mjs`. Don’t submit again to recover a reply.

Still choosing a new worker? Use the same 90-second prompt, but replace its JSON with this. Only `sharedPrivateDisk` and `includeExample` change.

```json
{
  "includeExample": true,
  "mayRunInRequest": false,
  "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false,
  "sharedPrivateDisk": false,
  "calculation": "other",
  "jobSize": "unknown",
  "data": "sensitive"
}
```

Expect `database_queue` with an `example`. Leave out `includeExample` to get the decision alone. The plugin returns instructions. Ask before creating files, downloading a package or running commands.

Choose one path. The commands below use CLI 0.61.5, the version plugin 0.61.6 uses for PostgreSQL. For an older worker, [check for a mixed deployment](../examples/postgres-report/README.md#check-a-worker-after-an-interrupted-deploy) if the last update stopped partway through. Both setups create `postgres-worker/`, so start in a new, empty, private folder. Use npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x.

#### Check your own query

The prompt above also returns `example.customQuery` with plugin 0.57.0 or 0.61.6. This option appears only for `database_queue` when `calculation` is `other` and `jobSize` is `small` or `unknown`. Version 0.56.0 returns the older setup command. Versions 0.53.0 through 0.55.0 offer the monthly preview only. You can still run the following commands yourself.

Use this for a read-only query on live PostgreSQL 17 rows. A retry can see newer rows. Check the limits first. Allow up to 256 KiB of JSON input, 120 seconds per statement, 150 seconds per transaction and 64 KiB of plain JSON output.

Read `example.customQuery.recovery` first if available. For a fresh trial, save the first TypeScript block in [Try a query](../examples/postgres-report/README.md#try-a-query) as `bills.mts`. Review it. Keep your data and credentials out of the prompt. Run `example.customQuery.setup` from the same folder.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.61.5 --init --postgres --report './bills.mts#buildReport'
```

Stop on error. Review the copied module, `job.json` and SQL in `postgres-worker/server/`. The next command, `example.customQuery.check`, runs top-level code.

```sh
node postgres-worker/server/report.mjs
```

Expect `loaded` and the schema from `job.json`. Stop there. This check needs no database or driver. It saves no request. With separate approval, continue at the driver install under **Prepare a disposable database** in `postgres-worker/README.md`.

For your own tables, use a fresh folder and substitute your trusted, self-contained `.mts` file and named export at setup. Bind the job's owner in every `SELECT`. Authorize every call to [the generated queue](../examples/postgres-report/README.md#use-your-own-tables). A different module or export selects a different queue. Keep the original worker for pending jobs.

#### Test the monthly route

For the monthly sample only, read `example.before` and `example.recovery`. Run `example.setup` in its own folder.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.61.5 --init --postgres
```

Follow `example.review` and read the generated files. From the same folder, run `example.test`.

```sh
node --test postgres-worker/server/route.test.mjs
```

Expect two passing tests. They cover the route’s owner, method, path and body checks without a database driver, account or server. They don’t prove that your app’s access control works or that a job was saved. Read `example.checks` and `example.limits` before relying on the result, then `example.next`.

Testing with PostgreSQL is a separate decision. Only after you explicitly approve it, follow the [local PostgreSQL trial](../examples/postgres-service/LOCAL.md) with a disposable database. It starts in its own new folder and installs the driver.

## Check a sample in OpenCode

Need help adding the worker itself? [Give OpenCode a project skill](plugins.md#add-a-first-worker-in-opencode-v2) to save and recover a first job. You can skip the input plugin.

Before wiring a first worker into your app, try a synthetic request with a large order ID. The [plugin’s](../opencode/job-input/index.js) `primitive_check_job_input` tool reads one fixed file and passes the original bytes to the same checker. OpenCode supplies the host API. The check needs no separate dependencies. Test the tool locally from the examples root without starting OpenCode or a model.

```sh
node --test opencode/job-input/index.test.js
```

If the expected version of `primitive-job-input` is loaded, skip to the sample. To use a local copy on macOS or Linux, choose one source below. In a trusted project’s [`opencode.json`](https://opencode.ai/docs/plugins/), add it to `plugins` or replace the existing First Worker entry. Keep other settings.

**Installed package.** OpenCode’s npm source uses its own cache. From the app package, check the local copy without loading it. Replace `0.79.0` with the exact version you reviewed for this app in the lockfile. Repeat after upgrades. A workspace may resolve a different copy at its root.

```sh
node --no-global-search-paths -e '
  const pkg = "@primitivesystemsdev/first-worker"
  const { dirname, join } = require("node:path")
  const file = require.resolve(pkg + "/package.json")
  const { name, version } = JSON.parse(require("node:fs").readFileSync(file, "utf8"))
  const dir = dirname(file)
  if (name !== pkg || version !== process.argv[1] ||
      require.resolve(pkg + "/server") !== join(dir, "opencode/job-input/index.js")) {
    throw new Error("Stop and check the installed package, version and server entry")
  }
  console.error(name + "@" + version)
  console.log(JSON.stringify(dir))
' 0.79.0
```

Check the name, version and path against the install you reviewed. If they match, use only the quoted path as the plugin entry. Leave this machine-specific path out of commits.

**Examples checkout.** Review the plugin, checker and [worker chooser](../examples/worker-planner/placement.mjs). Keep the checkout together and use the actual absolute plugin path.

```json
{
  "plugins": ["/absolute/path/to/examples/opencode/job-input"]
}
```

Reopen the project and run `opencode plugin list` from its directory. For a local copy, check `primitive-job-input`, `local` and the exact directory in OpenCode 2.6.7. The ID alone can match an older copy. Stop on a mismatch.

To use a [pinned Git source](https://opencode.ai/docs/plugins/) instead of an absolute path, review the [root package](../package.json) and the files in its `files` list at the same commit. For the [reviewed example](https://github.com/primitivesystemsdev/examples/tree/a0e4069a3819079f9fa28e6d6d75e8b6c142ba21), use `github:primitivesystemsdev/examples#a0e4069a3819079f9fa28e6d6d75e8b6c142ba21` as the plugin entry. OpenCode downloads the package. Keep the repository root as the target. Selecting only `opencode/job-input` leaves out the shared checker and chooser.

If you use [Extension Manager](https://github.com/PixelQubed/opencode-extension-manager/blob/main/docs/sources.md#git-sources), the same repository and revision work as a custom Git source. Check the pinned commit in the install dialog. The examples package version does not identify the revision.

Save `{"orderId":9007199254740993}` as `primitive-input.example.json` in the OpenCode project directory. Open that directory in OpenCode and send this prompt.

```text
Call primitive_check_job_input once with no arguments. Show me its summary, then stop.
Do not run commands, install packages or edit files.
```

Expect `number` at line 1, column 12. If the job accepts string IDs, change the sample yourself to `{"orderId":"9007199254740993"}` and send the prompt again. Expect `ok: true` and byte counts.

The tool checks the session location and [read permission](https://opencode.ai/docs/permissions/) before opening the file. It rejects links and never submits work. The summary can enter chat history. Keep private values out of the sample and prompt. Other tools may read project files independently. Use the standalone check below for private input.

### Run the checked sample as a first background job

Next, save a job in one terminal and finish it in another. Keep OpenCode’s role to the input check. Run the commands yourself. Use Bash or Zsh, with Node 24.24+ on 24.x in both terminals. The input check can pass on an older runtime that the worker refuses.

**1. Create the worker.** Choose one setup. Both create a temporary project. Save the path on the last line for step 4. Stop if setup fails. Keep this demo on one machine and finish before its temporary files expire.

**With the [pinned checkout](https://github.com/primitivesystemsdev/examples/tree/a0e4069a3819079f9fa28e6d6d75e8b6c142ba21)**, start at its root. This prepares a [TypeScript function](../examples/own-function/README.md) on 20 synthetic durations and downloads nothing.

```sh
repo="$PWD" &&
trial="$(mktemp -d "${TMPDIR:-/tmp}/worker.XXXXXXXX")" &&
mkdir "$trial/src" &&
cp examples/own-function/src/report.ts "$trial/src/" &&
cp examples/own-function/sample.json "$trial/sample.json" &&
cd "$trial" &&
cp sample.json primitive-input.example.json &&
node "$repo/examples/check-job-input.mjs" < primitive-input.example.json &&
node "$repo/examples/first-worker.mjs" --init --from './src/report.ts#buildReport' &&
pwd
```

**Without a checkout**, use npm 11 and network access to create an invoice report with three synthetic amounts.

```sh
trial="$(mktemp -d "${TMPDIR:-/tmp}/worker.XXXXXXXX")" &&
cd "$trial" &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.41.0 --init --example &&
cd invoice-worker &&
cp sample.json primitive-input.example.json &&
pwd
```

Read `first-job/job.json` and the function (`src/report.ts` or `report.mts`). Step 4 runs that code with your permissions.

**2. Check the sample in OpenCode.** In the printed directory, add `opencode.json`. With a checkout, use the absolute plugin path above. Without a checkout, review [the sample’s pinned package](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.41.0) and use this file.

```json
{
  "plugins": ["@primitivesystemsdev/first-worker@0.41.0"]
}
```

Open that directory in OpenCode and send the same one-tool prompt. Continue only if the check returns `ok: true`. It checks the JSON representation. A passing check says nothing about the calculation or whether you should run it.

**3. Save the request.** Return to the first terminal, still in the printed directory.

```sh
cmp sample.json primitive-input.example.json &&
node first-job/worker.mjs request sample-1 < primitive-input.example.json
```

`cmp` prints nothing when the bytes match. Expect a `pending` receipt. Close this terminal even if you missed the reply.

**4. Confirm the input, then run that job.** Open a new terminal and replace the path below with the one you copied. `status` looks up an ID without checking its input. `confirm` also compares the original bytes and job definition, and saves nothing.

```sh
job_status=unknown
cd '/absolute/path/printed/in/step-1' &&
receipt="$(node first-job/worker.mjs confirm sample-1 < primitive-input.example.json)" &&
job_status="$(node -p 'JSON.parse(process.argv[1]).status' "$receipt")"

case "$job_status" in
  pending)
    node first-job/worker.mjs work-checked sample-1 < primitive-input.example.json &&
    node first-job/worker.mjs result-checked sample-1 < primitive-input.example.json
    ;;
  succeeded)
    node first-job/worker.mjs result-checked sample-1 < primitive-input.example.json
    ;;
  conflict)
    echo 'Stop. The input or job definition differs from the saved request.' >&2
    false
    ;;
  *)
    echo 'Save unconfirmed. Check the path and original queue.' >&2
    false
    ;;
esac
```

Read the JSON even if `confirm` exits 0. A conflict also exits 0. The checked commands verify the input and job definition before running or reading the result for `sample-1`. They leave other pending jobs alone. If the save is unconfirmed, keep the directory and check the original queue. Never initialize a replacement to find a missing request.

Repeat step 4 after the job finishes. You should get the same result without another pickup.

| Setup | Expected result |
| --- | --- |
| Checkout | `{"region":"São Paulo","requests":20,"p95Ms":260,"overBudget":2}` |
| npm package | `{"count":3,"total":250}`, with the total in cents |

For your own function, [check that Node can load the module](../examples/first-job.md#check-the-module-before-saving-a-request) first. In your app, keep the usual authorization checks and [save the request with its owner](first-worker.md#move-a-typescript-function-out-of-the-request) before replying.

### Use the same check in your Node server

OpenCode checks a synthetic sample. Your server still needs to check the actual request before a JSON parser can round an ID or overwrite a duplicate field. If you want the same checker in your app, install the reviewed Git revision separately in that app. OpenCode keeps its own plugin installation. The revision below exports `./check-job-input` and its TypeScript declarations.

```sh
npm install --ignore-scripts 'github:primitivesystemsdev/examples#fa021a18afe6e37bc8366d5efb28c71462a58468'
```

Give the server a bounded Buffer of the original UTF-8 bytes (at most 262,144 bytes). This local example requires no key and sends nothing.

```js
import { parseJobInput } from "primitive-background-job-examples/check-job-input";

const bytes = Buffer.from('{"orderId":"9007199254740993"}');
const input = parseJobInput(bytes);
```

Remove the quotes around the ID to see the check throw. On success, keep the returned value private. Validate it against your job schema and confirm permission to send it. In a separately authorized SDK call, use that same value as `input` in `jobs.runs.create(name, { input, idempotencyKey })`. Reading the file again could send different data.

## Check a real file once

```sh
node examples/check-job-input.mjs < input.json
```

For a changing file or a slow producer, keep a private copy of exactly what passed. Use a new output file in a directory you control outside source control. With a file, this shell example stops on failure.

```sh
set -eu
umask 077
work="$(mktemp -d)"
node examples/check-job-input.mjs --save "$work/checked.json" < input.json
printf 'Checked copy in %s\n' "$work"
```

Only after a successful check, use `--input-file "$work/checked.json"` in your separately authorized run command. The file still contains **every input value**. Protect it and remove it when you no longer need it for recovery. The helper writes with owner-only permissions on POSIX systems. It refuses to replace a file or follow an existing destination symlink. If saving fails, discard partial output. With a pipe, check the producer's exit status too. A producer can emit valid JSON even when it has dropped records.

## What the check covers

| Input | Action |
| --- | --- |
| Two properties with the same decoded name in one object, including escaped names | Choose the correct value at the source. Repeating a name in two different objects is fine. |
| A number that overflows, underflows, rounds to a different decimal value or loses a negative zero | Fix the value or use an exact string representation if the job permits one. Equivalent forms such as `1.20` and `1.2` pass. |
| More than 262,144 bytes on disk or after JSON serialization | Reduce the payload. Removing whitespace only helps with the original size. Small exponent tokens can expand when reserialized. |
| Invalid encoding, syntax, unpaired surrogates, null characters or excessive nesting | Re-export from the source as UTF-8 JSON and simplify the structure. The service counts the enclosing request in its depth limit. |

The comparison looks for value changes during a JSON round trip. It cannot make JavaScript arithmetic exact, verify the business meaning of the data, detect missing rows or validate a deployed job schema. Use the [independent CSV check](csv-completeness.md) for report completeness. Keep private data out of issues and logs.

If you already sent a request and lost its reply, reconcile the original operation before correcting or retrying it. Reuse the same key only with the same job, project, environment and original input. Never silently issue a new key to resolve an input conflict.

Run `node --test examples/check-job-input.test.mjs` for the offline checks.
