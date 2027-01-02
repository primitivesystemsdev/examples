# A background worker for a Node.js function

Save a report request before the tab closes. A separate Node process
finishes the report so the customer can read it later.

**Submitted or unsure?** Skip setup and never resubmit to check. Wait for any
save to finish. Keep the original folder, queue, owner, ID and exact input.
Check only the matching record for your [function](#did-my-request-save),
[CSV](#check-the-november-request), [Next.js report](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#add-a-background-worker-to-nextjs),
[hosted job](#recover-a-saved-run-id-after-a-lost-reply) or [free sample](https://github.com/primitivesystemsdev/examples/blob/main/docs/hosted-export.md#recover-a-command-line-or-api-request).
Stop on errors or uncertainty. On 0.104.0, `primitive-first-worker --help recover`
lists read-only checks. For a new TypeScript report without a worker host,
`primitive-first-worker --help hosted` shows two offline input checks.

**One standalone TypeScript function and a known answer?**
[Try the invoice report](https://github.com/primitivesystemsdev/examples/blob/main/docs/standalone-report.md)
before choosing a queue. `--plan-example` previews five files without
running the report. Review them before staging. Ask separately to run
`--compare-job`. A match only checks the answer you supplied.

**New job? Run a local CSV export.** Use Node 24.24+ on 24.x or
26.15.1+ on 26.x with npm 11. Get permission to download and run the
package in an empty private folder. No account or server needed.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 --local-sample
```

Look for `"rows":200,"attempts":[42,0],"writes":1`. The first worker stopped
after saving the synthetic CSV. The retry finished without a second write.
The demo removes its temporary SQLite database. It can’t check a hosted job.

[Save the CSV](#export-200-rows-offline). To keep jobs across restarts on one
private, persistent disk, [create a CSV worker](#keep-a-worker) or
[run your own TypeScript report](#create-the-worker) with approval.
Have JavaScript? [Try your export with a known answer](#run-a-function-from-your-app) first.
After you check the first result in `first-job/`, run
`primitive-first-worker --help app` to send a second job from Node to a
waiting worker. Use the same launcher and package version you used for setup.
[Reopen one forecast after closing the terminal](https://github.com/primitivesystemsdev/examples/blob/main/docs/worker-after-restart.md)
to see the saved answer and check a standalone copy locally.
Keep any queue that meets your deadline. For help choosing, replace
`--local-sample` with `--help start`.

<details>
<summary>Lost a download, interrupted a forecast or hit a trial limit?</summary>

- Lost a download? [Check the existing CSV](#check-the-csv-after-a-lost-reply).
- Interrupted a forecast? [Check the copy](#check-the-forecast-copy) before running it.
- Before upload, [check the local answer, estimate and development destination](#check-which-project-would-receive-the-job).
- Check `--run-free-sample` in the original terminal output. It creates no `trial.sqlite`. For your own hosted job, use the original records folder.
- Trial full or HTTP 429? Stop submitting. The demo uses the same 200 rows.

</details>

<details>
<summary>Choose a queue for a CSV, PostgreSQL query or slow function</summary>

[Answer seven questions](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#where-should-a-90-second-report-run). Skip setup if your queue, request,
browser or database can handle the job. These demos use sample answers only.

**CSV export.** One machine, private persistent disk, no queue or live database.
This reads no input and saves nothing.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --where --demo csv
```

Expect `"path":"local_worker"`. For a new trial, get approval to
[create the worker](#keep-a-worker), then [save the finished file](#save-the-finished-csv).

**Live PostgreSQL rows.** Plan a 90-second report with no queue or
shared disk. The demo skips project files and makes no database connection.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --where --demo query
```

Expect `"path":"database_queue"`. Read `nextCheck` before setup.
For a new trial, [start with the bundled bills query](#bring-your-own-postgresql-query).

**Standalone calculation.** The report outlasts a 10-second request and
must survive a closed tab. The app and worker share a private, persistent
disk and have no queue.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --where --demo
```

Expect `"path":"local_worker"`.

**Your function.** [Time it on synthetic input](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#try-your-function-before-choosing-a-queue) and
[check whether two reports can finish on time](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#can-two-customers-run-this-report-at-once).
The trial discards `try-1`.

</details>

<details>
<summary>Connect an app, use PostgreSQL or compare hosting</summary>

- **SQLite on one machine.** Read the result from a new terminal. In Docker,
  [keep the queue on a volume](#keep-the-queue-on-a-docker-volume).
- **Fastify 5.** [Save an approved build report](#save-an-approved-build-report-in-fastify) on one machine. Check it after restart.
- **PostgreSQL.** [Count overdue bills](#bring-your-own-postgresql-query) in a separate Node process with the bundled query or your own. For live orders on the same database, use [Next.js](#add-a-background-worker-to-nextjs), [TanStack Start](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#run-a-background-job-in-tanstack-start) or [Node.js](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#start-a-postgresql-worker).
- **HTTP.** [Return 202 and check after restart](#return-202-for-your-own-function) or [keep a calculation beside a Next.js route](#nextjs-route-folders).
- **Astro Actions.** [Finish a link review while Astro is stopped](https://github.com/primitivesystemsdev/examples/blob/main/astro/README.md#finish-a-review-while-astro-is-stopped) on Node 24.24+ (24.x).
- **Nuxt.** [Save a CSV export from a server handler](https://github.com/primitivesystemsdev/examples/tree/main/examples/first-worker-package/nuxt).
- **SvelteKit.** [Check a report after restart](https://github.com/primitivesystemsdev/examples/blob/main/examples/own-function/sv/README.md#use-your-own-report) or [save an invoice CSV upload](https://github.com/primitivesystemsdev/examples/blob/main/examples/own-function/sv/README.md#import-an-invoice-csv). For invoices, install the worker and approval helper separately and approve each batch in the terminal.

Serverless disks can lose the queue. Finish locally before
[staging](#take-a-finished-calculation-to-a-serverless-app). [Try a stock forecast](#forecast-stock-for-a-serverless-app) or
[preview its agent guide](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#try-the-packaged-guide-with-tanstack-intent). The [optional hosted sample](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#without-a-persistent-host)
runs a fixed synthetic export on shared capacity. Ask before launching.

</details>

<details>
<summary>Use a TypeScript agent skill, Python, Pi, MCP or OpenCode</summary>

- **TypeScript.** Follow the [agent skill’s pinned commands](https://github.com/primitivesystemsdev/examples/blob/3e40e585a299be2a6765c1b163f53e5ea1a826da/skills/first-typescript-worker/SKILL.md) for a pure function on one private, persistent disk. Save `report-1` and confirm after restart with unchanged `worker-sample.json`.
- **Python `calculate(batch)`.** Already started? Check the [original ZIP files](https://github.com/primitivesystemsdev/examples/blob/ac1ce79f401b0971e35b54628e790f27b541ac34/python/own_calculation/ZIP.md#already-started-or-lost-the-reply) or [receipt](https://github.com/primitivesystemsdev/examples/blob/391651f94d10e6e6c76139b3627a1148d4b6e249/python/own_calculation/README.md#check-the-receipt) first. For a new trial, [use the source ZIP](https://github.com/primitivesystemsdev/examples/blob/ac1ce79f401b0971e35b54628e790f27b541ac34/python/own_calculation/README.md#start-with-the-source-zip) or [preview `python_function` in MCP or OpenCode](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#check-a-python-function-before-wiring-fastapi).
- **Pi.** Slash commands need the npm build. Check `pi list` and keep one copy. Use `pi install --local` for [one trusted project and `/first-export`](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#try-a-local-worker-in-pi). Plain `pi install` changes personal settings.
- **MCP.** [Compare workers and deadlines](#choose-a-worker-with-mcp) without setup.
- **OpenCode V2.** [Choose where to run a report](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#choose-a-worker-in-opencode) before setup. The plugin is optional.

</details>

## Test a crash without creating a project

What if the worker saves a CSV and stops before it can acknowledge the job?
Run the two cases below with synthetic data. The check uses temporary
SQLite files and leaves no project behind. npm can cache the package.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.0 --json
```

The command exits 0. Inside each case, `exits: [42, 0]` means the worker
stopped after saving and then succeeded on retry. Both CSVs have the same
100,000 rows. Check `records` even when `csvsEqual` is true. Reusing the ID
leaves one record. Changing it leaves two. Stop if the counts differ from these.

To try a job you can come back to, [keep the CSV worker](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#keep-a-worker)
or [start with an editable TypeScript report](#run-your-first-typescript-job).

## Before running a worker in your app

Check `node --version` in the app and worker environments. On Node 26,
[upgrade both before processing JSON](https://nodejs.org/en/blog/vulnerability/december-2026-json-parse-vulnerability).
Restart both processes on the patched runtime. Updating the CLI leaves
previously generated code and saved requests in place.

**Restoring a queue?** Stop the app and workers first. If you find a
`-journal`, `-wal` or `-shm` file without its `requests.sqlite` or
`first-export.sqlite` database, keep the files together. Find the original
queue or a consistent backup before running any command. A new, empty
directory can still start a fresh queue.

Workers generated with 0.42.1 or later stop on those incomplete restores. Older
copies keep their original behavior. Keep a worker that uses a database
symlink with its original setup. The new function worker requires regular
SQLite files.

Already have a queue from 0.6.x? Its generated files stay in place. Finish
pending work with the original worker on Node 24. Use a fresh directory or a
new queue name for a Node 26 worker. Keep the old queue to look up old IDs.

Want to know how many reports can finish in a minute?
[Replay a burst of six jobs](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#how-many-workers-do-i-need) before choosing a queue.

## Bring your own PostgreSQL query

**Reopened a worker after a lost reply?** Skip setup. Go to the original `postgres-worker/` folder and [check the request](https://github.com/primitivesystemsdev/examples/blob/main/examples/postgres-report/README.md#check-the-request). Editing a query or changing its export selects a different queue.

**Updating an existing worker?** Keep the generated folder together. A partial deployment can pair a new query with an old queue and produce a wrong result. After an interruption, [check the stopped files](https://github.com/primitivesystemsdev/examples/blob/main/examples/postgres-report/README.md#check-a-worker-after-an-interrupted-deploy) before restarting. Upgrading the CLI leaves existing projects untouched.

A customer closes the tab before a 90-second report finishes. If the query needs live tables, keep it beside your PostgreSQL 17 primary. Run a worker outside the request. Use your existing queue if you have one.

**Already tried saving?** Skip setup and submission. [Confirm the original request](https://github.com/primitivesystemsdev/examples/blob/main/examples/postgres-report/README.md#check-the-request) with the same worker, database, owner, ID and input. If pending, stop before pickup. Check for an active worker and get approval first. One pass takes the oldest eligible job.

**New trial only.** With permission, run this in an empty private folder. Stop if `postgres-worker/` already exists or setup fails.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --init --postgres --bills
```

Setup copies the bundled query without reading a local `bills.mts`, installing a driver or opening a database. Review `postgres-worker/server/query.mts` and follow **Prepare a disposable database** in `postgres-worker/README.md`. For a preview, run only `node postgres-worker/server/report.mjs`. It imports the module with your permissions, runs top-level code and prints `loaded` and the schema without calling `buildReport`. The full block also installs the driver. Get approval before installation and database setup.

After the sample worker pass, check Alice’s original request from the same parent folder with the same database settings.

```sh
node postgres-worker/server/demo.mjs confirm due-1 alice < sample.json
```

Expect `{"status":"succeeded","result":{"overdue":2}}`. The worker reads a fresh snapshot on each attempt. Confirmation reads the saved answer. You run the worker against your PostgreSQL primary. No hosted job starts.

**Your own query or CLI 0.75.0.** Use a reviewed, self-contained module in a fresh folder. For the [manual sample](https://github.com/primitivesystemsdev/examples/blob/main/examples/postgres-report/README.md#try-a-query), save `bills.mts` there first. Version 0.79.0 requires the file.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.75.0 --init --postgres --report './bills.mts#buildReport'
```

Review the generated code. In `postgres-worker/README.md`, follow **Prepare a disposable database** for the sample or **Use your own tables** with your own fixtures.

The locally installed package includes `skills/primitive-postgres-report/SKILL.md` for an agent working in your app.

## Run your first TypeScript job

**Reopened `invoice-worker/` or `forecast-worker/`?** Skip setup. A nested copy
starts a separate queue. For the terminal sample only, check `demo-1` inside
the original trusted folder on the same disk with unchanged input bytes.

```sh
node first-job/worker.mjs confirm demo-1 --input-file sample.json
```

Stop on error or `conflict`, even at exit 0. For `pending`, check for an active
worker before approving pickup. For `succeeded`, read the saved answer.
[Editor saves](#use-a-file-in-an-editor-task) and [HTTP forecasts](#return-202-for-your-own-function)
use different IDs. Never save again to check.

In an empty private directory, create an editable report with three synthetic
invoice amounts. Keep the absolute path to this folder. Run each command on
its own from here and stop on any error.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.80.0 --init --example
```

Review `invoice-worker/report.mts` and `invoice-worker/first-job/job.json`.
Preview runs the function with your permissions and prints its answer
without saving a request.

```sh
node invoice-worker/first-job/worker.mjs preview --input-file invoice-worker/sample.json
```

Expect `{"count":3,"total":250}`. To save the same input as `demo-1`, run this once.

```sh
node invoice-worker/first-job/worker.mjs request demo-1 --input-file invoice-worker/sample.json
```

The receipt should say `pending`. Close the terminal. In a new terminal,
return to the same directory. Even if you missed the receipt, you can check
the saved request without submitting it again.

```sh
node invoice-worker/first-job/worker.mjs confirm demo-1 --input-file invoice-worker/sample.json
```

Read the JSON `status`. Stop on errors or `conflict`, which also exits with
code 0. For `succeeded`, skip to `result-checked`. For `pending`, run the worker
only if no other worker is already processing the request.

```sh
node invoice-worker/first-job/worker.mjs work-checked demo-1 --input-file invoice-worker/sample.json
```

After `succeeded`, read the result.

```sh
node invoice-worker/first-job/worker.mjs result-checked demo-1 --input-file invoice-worker/sample.json
```

Expect the same 23 bytes as the preview, `{"count":3,"total":250}`.
The total is in cents. Keep a sum this small inline in a real app.
Use a worker for a longer calculation that needs to finish after the caller exits.

The [generated guide](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-job.md)
covers the client and foreground worker. Use the copy in
`invoice-worker/first-job/README.md` for this example’s paths. Its commands
run from inside `invoice-worker/`. Try the HTTP route below before
[editing the invoice report](#edit-the-invoice-report).

### Start the worker before the request

You can also leave a worker waiting and send it a job from a second terminal.
This optional example needs macOS or Linux. If you've already tried `wait-1`,
go straight to `confirm` below.

Finish `demo-1` first and use the same private folder in both terminals. Make
sure no other worker is running. Check that
`node invoice-worker/first-job/worker.mjs summary` shows `"pending":0`, because
the worker takes the oldest request first.

In terminal A, start a worker that stops after one job or a minute without work.

```sh
node invoice-worker/first-job/worker.mjs serve --max-jobs 1 --idle-timeout-ms 60000
```

If it prints usage and exits with status 2, stop. Use these flags only with workers created by 0.28.0 or later.
Once it prints `Ready. Press Ctrl-C to stop.`, submit the request once from
terminal B.

```sh
node invoice-worker/first-job/worker.mjs request wait-1 --input-file invoice-worker/sample.json
```

When idle, the worker waits up to ten seconds between checks. Terminal A then
prints `Completed 1.` and `Job limit reached. Stopped after 1 completed.`
In terminal B, check the saved request.

```sh
node invoice-worker/first-job/worker.mjs confirm wait-1 --input-file invoice-worker/sample.json
```

After `succeeded`, read the result. Expect `{"count":3,"total":250}` again.

```sh
node invoice-worker/first-job/worker.mjs result-checked wait-1 --input-file invoice-worker/sample.json
```

If terminal A prints `Idle limit reached. Stopped after 0 completed.`, the
worker ran out of waiting time. That message doesn't tell you whether `wait-1`
was saved, since a request can arrive after the last check. Run `confirm` and
never submit it again. If the status is `pending`, make sure the worker in
terminal A has exited and no other pickup is active, then finish the job.

```sh
node invoice-worker/first-job/worker.mjs work-checked wait-1 --input-file invoice-worker/sample.json
```

On `conflict`, a missing receipt or any error, stop and check the original folder, ID and input. Finish `wait-1` before the examples below.

### Use a file in an editor task

For VS Code, [review the five tasks](https://github.com/primitivesystemsdev/examples/blob/b1f7ab1c2b23fc8d0dfb9d3ec37a1da5365d2073/examples/own-function/editor/README.md#add-five-local-tasks)
in the folder containing `first-job/` and `sample.json`. The invoice uses
`invoice-worker/`. If you already ran `primitive-save`, skip setup.
Run `primitive-confirm` in the original workspace folder. It starts Node with these arguments.

```json
["first-job/worker.mjs", "confirm", "editor-demo", "--input-file", "sample.json"]
```

`demo-1` is a different request from the terminal. For `primitive-report-save`,
use `primitive-report-confirm` with `report-demo` and `report-input.json`.
Stop on error, a different ID or `conflict` even at exit 0. Never save to check.
For a pending invoice, choose `primitive-run-saved` only if no worker is
active. For a successful one, choose `primitive-read-saved`.

On workers from 0.26.0+, `preview`, `request`, `confirm`, `work-checked` and
`result-checked` accept `--input-file`. Pass the flag and path last after
any timeout. It ignores stdin and reads up to 256 KiB of UTF-8 JSON.
Use a trusted regular file, no links. Keep its bytes unchanged. Paths
start at the working directory. Quote spaces in a shell. Staging and
comparison still read stdin. CLI upgrades leave old workers unchanged.

### Compare the invoice before choosing a host

If your app runs on temporary disk, keep the queue on your development
machine. You can check whether a standalone job returns the same answer
without uploading code, creating an account or starting another request.

After `demo-1` succeeds, use the same folder as above. Keep the original
`sample.json`, including its newline. Staging asks the local worker to
confirm that request. npm may download the CLI.

```sh
cd invoice-worker &&
scratch=$(mktemp -d "${TMPDIR:-/tmp}/invoice.XXXXXXXX") &&
stage="$scratch/review" &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --stage-job demo-1 measure "$stage" < sample.json &&
cat "$stage/jobs/"*
```

Read all three files. The job takes `{"items":[50,75,125]}` and passes
`[50,75,125]` to the original function. The next step runs that function
with your permissions. If you trust it, continue in the same shell.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --compare-job "$stage" < sample.json
```

Expect `{"mode":"local","matchesSavedResult":true,"job":"measure"}`.
Stop on any error. The comparison checks the same 23-byte answer.
For an offline estimate, [check the invoice bundle](#check-a-30-second-job-locally).
Return to the parent folder with `cd ..` before the HTTP example.

### What if the caller loses the reply?

After the comparison above, stay in `invoice-worker/`. This optional check
reads the saved answer without printing it. It verifies the staged files,
input and result, then simulates two interruptions in a temporary directory.
Use the same shell and the original `sample.json`. No upload or account is needed.

```sh
(
  set -o pipefail
  unset JOBS_API_KEY || exit 1
  node first-job/worker.mjs result-checked demo-1 --input-file sample.json |
    npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 --check-answer "${stage:?}" sample.json --rehearse
)
```

Expect `inlineBytes` of 23 and `simulationOnly` set to true. Both calls in
the simulation reached the service once. With a saved receipt the ID can be
read again, but the outcome is still `unverified`. A lost reply leaves the
outcome `unknown`. In either case, check the original records before deciding
what to do. Never submit a second job to find the first.

For the size and timeout checks alone, omit `--rehearse`. Stop on any error.
An offline cache miss means you need the same package version from the
previous step. It says nothing about your saved result.

## Forecast stock for a serverless app

Estimate how often demand exceeds stock. Try the forecast locally, then
compare a standalone copy with the saved answer. No account, repository
checkout or deployment is needed.

**Terminal closed during staging or comparison?** Skip setup and staging.
From the original parent directory, [check the existing forecast copy](#check-the-forecast-copy).
If a hosted run might have started, [read the original records](#recover-a-saved-run-id-after-a-lost-reply) and stop there.

**Already inside `forecast-worker/`?** For the terminal sample, [confirm `demo-1`](#run-your-first-typescript-job) and stop. For the HTTP sample, run `node route-demo.mjs read` there.

Start in a private directory that has no `forecast-worker/` folder. Run every
command for this example from that same directory, in Bash or Zsh.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.80.0 --init --forecast &&
cat forecast-worker/forecast.ts forecast-worker/sample.json forecast-worker/package.json forecast-worker/first-job/job.json
```

If setup fails, stop.

**Stop here and read the files.** The next commands run `forecast.ts` with
your normal permissions. Continue only if you trust the code.

```sh
node forecast-worker/first-job/worker.mjs request demo-1 < forecast-worker/sample.json &&
node forecast-worker/first-job/worker.mjs work-next --id demo-1 &&
node forecast-worker/first-job/worker.mjs result demo-1
```

Each trial starts with 350 units and simulates 30 days of demand
(0 to 20 units a day). A fixed `seed` makes the answer repeatable.

- `stockouts / trials` estimates the chance of running out in a month.
- `totalShortfall / trials` is the average number of units short per month.

Expect `{"trials":10000,"stockouts":623,"totalShortfall":9774}`. Demand is
synthetic. Use your own data and model for purchasing decisions.

Leave `sample.json` and `forecast.ts` unchanged. Once `demo-1` succeeds, stage
a standalone copy. Staging and comparing run locally and upload nothing.
If staging fails, keep the files and stop.

```sh
(cd ./forecast-worker &&
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.0 --stage-job demo-1 measure review < sample.json)
```

### Check the forecast copy

Run this from the original parent directory. It checks all five files in
`forecast-worker/review/` against `forecast-worker/first-job/`, even if
`./first-job/` also has a `demo-1`. It runs no staged code and uploads
nothing. npm may download the CLI.

```sh
(cd ./forecast-worker &&
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.0 --check-stage demo-1 measure review < sample.json) &&
cat forecast-worker/review/jobs/*
```

Expect `Match. All 5 files`. This proves only that the contents match.
It can’t tell you if a previous comparison ran. On error, keep the files and stop.

**Read all three job files before comparing.** The next command runs this
code with your permissions. Continue only if you trust every line.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.0 --compare-job forecast-worker/review < forecast-worker/sample.json
```

Expect `{"mode":"local","matchesSavedResult":true,"job":"measure"}`.
Stop on any error. Keep `comparison.json` private. Keep `forecast-worker/review/` out of Git.
To stage again, replace `review` with an unused name in each command.

A match means the staged code returned the same answer **on your machine**.
Nothing has been uploaded. If you only need a local worker, you can stop here.

For a hosted trial, first [check the bundle](https://github.com/primitivesystemsdev/examples/blob/main/examples/bring-a-job/README.md#check-the-npm-forecast)
locally. Start from this same directory, even in a new shell.
You need the verified CLI 0.2.0, Node 24.24+ on 24.x and approval to download
`esbuild@0.28.2`. The dry run uploads and deploys nothing. The guide includes
an optional budget check.

Before you [connect the app](https://github.com/primitivesystemsdev/examples/blob/main/examples/bring-a-job/README.md#connect-the-app),
you’ll need a verified account and workspace credit. Review and approve the
code upload, then separately approve spending credit on a run.
In Next.js, [check the saved forecast](https://github.com/primitivesystemsdev/examples/blob/main/examples/bring-a-job/FORECAST.md#add-a-status-control)
after the original request ends.

## Return 202 for your own function

If you already tried the HTTP sample, skip setup and POST. Run `node route-demo.mjs read` inside the original trusted `forecast-worker/`.

Can the HTTP process exit before a report finishes? If the web app and
worker share one persistent local disk, try this with Node and a new folder.
This exercise calls the handler directly with Fetch requests. It opens no
port and uses a synthetic account. No application credentials are needed.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.80.0 --init --forecast &&
cd forecast-worker &&
cat forecast.ts sample.json route-demo.mjs first-job/job.json
```

Stop on any error. Keep the original folder. The CLI also prints a separate
CLI exercise for `demo-1`. Skip that exercise for this example.

Review the files. To approve the sample, run this once inside
`forecast-worker/`. The process exits after the POST.

```sh
node route-demo.mjs save
```

Expect `202 {"status":"pending"}`. Close the terminal. Even if you lost
the response, reopen the **same** `forecast-worker/` and check with GET.

```sh
node route-demo.mjs read
```

For `202` with no worker running, finish only this approved request, then
read again. If it already succeeded, skip the work command. Stop on any
error or other status. Never create another request to check the first one.

```sh
node first-job/worker.mjs work-checked route-demo-1 < sample.json &&
node route-demo.mjs read
```

Expect `200 {"status":"succeeded","result":{"trials":10000,"stockouts":623,"totalShortfall":9774}}`.

For your app, [generate a worker for your own function](#run-a-function-from-your-app)
and import `createJobHandler` from `./first-job/route.mjs`. The
[generated guide](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-job.md#let-a-web-request-start-work)
shows the two callbacks your server supplies.

- `lookup` verifies the session, owner and revision on every call. It checks
  approval and CSRF for a save. Return the globally unique key and exact
  JSON bytes your app stored for that revision, or `null` to deny access.
- `selectResult` validates the saved result and returns only the fields that
  belong in the response. The handler checks read access again before it replies.

Use an empty POST for an approved request and GET for a status check. After
a lost reply, check with GET. A missing record returns 503. A different
input or job definition for the same key returns 409. Keep the original
queue and files in both cases. The handler needs Node and direct access
to the generated files. Keep it out of browser and edge bundles.

## Save an approved build report in Fastify

If your app already has the approved input, the browser only needs a
button to save and a way to check the result. The Fastify 5 plugin gives
you a bodyless POST and GET on the same path. The report runs separately.
[Try a complete example](https://github.com/primitivesystemsdev/examples/blob/main/examples/fastify-report/README.md#save-an-approved-build-report)
that drops the POST reply, closes Fastify and reads the result from a new app.

Install `@primitivesystemsdev/first-worker@0.79.0` alongside Fastify.
[Generate the worker](#create-the-worker) for your function. In a server
module next to `first-job/`, register the plugin in your authenticated
scope. Here `app`, `lookup` and `selectResult` come from your application.

```js
import firstWorker from "@primitivesystemsdev/first-worker/fastify"
import { createJobHandler } from "./first-job/route.mjs"

await app.register(firstWorker, {
  prefix: "/builds/:id",
  createJobHandler,
  lookup,
  selectResult
})
```

- `POST /builds/:id/report` saves. `GET /builds/:id/report` checks. After
  a timeout, check the same URL. Send no body or query string.
- `lookup(request, action)` receives the original Fastify request and
  `"save"` or `"read"`. Check the current session, owner and approved
  revision every time, including the second read before returning a
  result. Verify approval and CSRF on save. Return `null` to deny.
- Load `{ key, input }` from your own store. Use a server-assigned key
  unique to that owner and revision, plus the exact approved JSON bytes
  as a Buffer. Keep the original bytes for the checked worker.
- `selectResult(value)` validates the finished report and returns just
  the JSON fields the viewer can see. Throw if the result is unexpected.

The app and the worker need the same private, persistent local disk.

## Accept jobs over HTTP

For the invoice example, open `route.mjs` in `invoice-worker/`. Its `handleInvoiceRequest` takes
an unread Web `Request` and the signed-in owner's ID. Await its `Response`.
For strict TypeScript, keep `route.d.mts` beside `route.mjs` and import the
`.mjs` file. If the import reports TS7016 in an unchanged 0.19.3 project,
[copy the missing declaration](https://github.com/primitivesystemsdev/examples/blob/main/examples/invoice-job/README.md)
into that worker. Keep the queue in place.

New examples include `invoice-worker/openapi.json` for clients.
`POST /invoices` saves the job and returns 202 with a `Location`, even
on a matching replay after completion. GET there returns 202 if pending
and 200 with the result.

Lost the reply? Call `confirmInvoice` first. POST the same ID and ordered
amounts to `/invoices/requests/confirm` as the same owner. This checks the
input and job definition without resubmitting. A 200 confirms the save
and returns the status URL, never the total. Only then call `getInvoice`.
Stop on 409. A 503 leaves the save unconfirmed. Check the original queue
before retrying an approved request.

This route ships with examples created by 0.12.0 or later. Updating the CLI
leaves earlier projects unchanged. Since 0.19.2, generated routes reject duplicate
`id` or `cents` fields on both POSTs with HTTP 400. Earlier routes could keep
only the last value. If a body had repeated fields, compare the saved request
with the original invoice before pickup. See `route.md` beside the handler.

You can try the handler without a server. Finish `demo-1` first, then save
this as `try-route.mjs` in `invoice-worker/`.

```js
import { setTimeout } from "node:timers/promises";
import { handleInvoiceRequest } from "./route.mjs";

const owner = "user-1"; // Your server gets this from its own auth check.
const url = "http://localhost/invoices";
const post = await handleInvoiceRequest(new Request(url, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ id: "november", cents: [50, 75, 125] }),
}), owner);
// Stop here on an error. A GET could find an older invoice with this ID.
if (post.status !== 202) throw new Error(`POST returned ${post.status}`);

const location = new URL(post.headers.get("location"), url);
let reply;
for (let attempt = 0; attempt < 30; attempt++) {
  reply = await handleInvoiceRequest(new Request(location), owner);
  if (reply.status !== 202) break;
  await setTimeout(1000);
}
console.log(reply.status, await reply.text());
if (reply.status !== 200) process.exitCode = 1;
```

From the directory that contains `invoice-worker/`, run
`node invoice-worker/try-route.mjs`. While it polls, open a second terminal
in that same directory and pick up the job.

```sh
node invoice-worker/first-job/worker.mjs work-next
```

In your app, check the session or token first and pass on the account ID it
belongs to. Here `authenticate` stands for your own check.

```js
import { handleInvoiceRequest } from "./invoice-worker/route.mjs";

export async function invoices(request) {
  const user = await authenticate(request);
  if (!user) return new Response(null, { status: 401 });
  return handleInvoiceRequest(request, user.id);
}
```

Send `POST /invoices`, `POST /invoices/requests/confirm` and
`GET /invoices/:id` to this function.
Leave the request body unread. Choose an owner ID that never changes and
never take it from a header, query or body the caller controls. Add rate
limits before real traffic and [keep the worker running](#leave-the-worker-running)
as a separate process. In those commands, replace `first-job` with
`invoice-worker/first-job`.

- **Two owners** can both use the ID `november` for their own invoices.
  Change `user-1` to `user-2` in the script and run the worker again to try it.
- **Lost reply?** A GET alone cannot tell you which amounts were saved.
  Confirm the original invoice before reading its result. Use a new ID for
  new amounts.

An optional test runs the handler in a fresh private copy. It opens no port
and leaves your queue alone.

```sh
(cd ./invoice-worker && node --test route.test.mjs)
```

### Edit the invoice report

Finish pending work before editing `invoice-worker/report.mts`. After the edit,
review your code and create a new queue. Run this from the directory that
contains `invoice-worker/`.

```sh
(cd ./invoice-worker &&
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.0 --init --from './report.mts#buildReport' --name v2)
```

If setup fails, stop. If the original worker used `--separate-state`, add that
flag after `--name v2`, inside the parentheses, and
[prepare a fresh volume](#keep-the-queue-on-a-docker-volume)
for the new queue. Preserve the old one for outstanding requests.

From the same directory, check the edit.

```sh
node invoice-worker/first-job-v2/worker.mjs preview < invoice-worker/sample.json
```

The original route still imports `./first-job/client.mjs`. Give new invoices
a separate route using `./first-job-v2/client.mjs` and the matching worker.
Keep old status URLs on the original queue.

## Run a function from your app

Suppose `./src/report.ts` exports a pure function called `buildReport`.
It takes one JSON value and returns a plain JSON value or a promise for one.
Before saving a request, verify that Node can import your trusted module.
The [module check](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-job.md#check-the-module-before-saving-a-request)
runs top-level code. Review the module and its dependencies first.

**Starting from JavaScript?** Keep your `.mjs`, `.js` or `.cjs` file. If you
already saved a request, [check its ID](#did-my-request-save) before setting
up anything else. Direct `.js` and `.cjs` entries need 0.103.0 or later for both the
trial and setup. Node uses `type` in the nearest `package.json` to load `.js`.
For `.js` and `.cjs`, choose a named export that Node's `import()` can see.
`default` and `then` are not accepted, and there is no fallback to `default`.

Before creating a queue, put one synthetic input in `sample.json` and its
[known answer](#check-a-known-answer-without-printing-it) in `expected.json`.
Review the function and its imports first. The entry hash covers only the
entry file. This command can download the CLI and runs your code with your
permissions. Use it only for pure code you trust.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --try-function './src/report.js#buildReport' --run-trusted --expect-file expected.json < sample.json
```

Expect `"resultMatches":true`. The trial discards its queue. See the
[full CommonJS example](https://github.com/primitivesystemsdev/examples/blob/main/docs/javascript-job.md).
To keep requests, pass the same path and export to `--init --from`.

Only the [hosted preview](#take-a-finished-calculation-to-a-serverless-app)
requires a standalone `.ts` or `.mts` export. For that step, copy the function
to a new `src/report.mts`. Use `./src/report.mts#buildReport` for
`--check-entry` and `--init --from`. Keep an existing `first-job/` intact.
Add `--name v2` to setup and run a fresh synthetic request in `first-job-v2/`.

### Try your function before choosing a queue

Already waiting on a real request? [Check its original ID](#did-my-request-save)
first. A trial always starts fresh.

Run both commands from the package that owns your pure function. Use a
synthetic `sample.json`. Keep the entry, input and JSON result within 256 KiB
each. No Primitive key is needed. Node ignores `tsconfig.json` paths and
bundler aliases.

- **Workspace import.** If your app imports `@shop/pricing` and its
  `exports` points to `./dist/net.js`, check the workspace link and that
  file on the worker machine. The entry digest covers neither. Keep the
  approved build read-only until the job finishes. See “When a workspace
  package changes” in the generated worker’s README for an example. After a
  failed pickup, confirm the original request first. If still pending,
  check the reviewed build with `check-module` before another pickup.
- **ESM package.** Use explicit extensions, such as
  `import { sum } from "./totals.ts"`.
- **Nearest `package.json` sets `"type": "commonjs"`.** Use `.mts` for the
  ESM TypeScript entry and each helper. For example, import `./totals.mts`
  and use `./src/report.mts#buildReport` in both commands.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --try-function './src/report.ts#buildReport' < sample.json
```

Expect `"mode":"review"`, the entry file's SHA-256 and the input size. This
checks the entry path and JSON without importing the app or creating a queue.
It can't verify the export, types or imports. Read the function and everything
it imports. If the code changes, review it again. An invalid sample fails
right away, before your function is loaded, with a reason that omits its
values and a location when one is available.

Already have an expected result? [Check it without printing the answer](#check-a-known-answer-without-printing-it).

**Only if you trust the code and want to execute it**, allow two minutes
for a 90-second report. Your code runs with your permissions. It can read
files and reach the network. Use a calculation without side effects.
Run this trial in a writable development checkout. It creates a temporary
directory inside the app package, so access to `/tmp` alone is insufficient.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --try-function './src/report.ts#buildReport' --run-trusted --timing --timeout-ms 120000 < sample.json
```

Look for `"before":"pending"`, `"after":"succeeded"`, one completed
job and the expected `result`. The CLI uses separate processes to save,
run and read the job. It prints the result by default and removes its temporary
queue. Keep `.first-worker-try-*` out of Git and app builds. A hard stop
can leave a directory behind. The worker gets 30 seconds by default,
including startup. Choose 1–3,600,000 milliseconds with `--timeout-ms`.

`--timing` adds `calculationMs` for that one call. It measures elapsed time
including waits, so it can’t tell you CPU usage. Loading the module, parsing
input and saving the result are outside the timer. Omit `--timing` to skip it.

Since 0.89.0, a successful local trial prints a warning on stderr if the
JSON result exceeds 64 KiB, is `null` or has a truthy top-level `artifactId`.
By default you still get the local result. Other hosted limits can apply.

For a TypeScript entry, 0.104.0 also warns during review and after a successful
trial when the input cannot be staged. For example, a millisecond timestamp
can work locally and exceed the hosted numeric limit. Run
`--check-stage-input < sample.json` to find out why. Keep the original input
if you already submitted a request.

If a request takes 9 seconds but the function takes 4 ms locally, time
the rest of the route. One local run won’t tell you typical latency. Leave
the work inline if the largest request fits the deadline under load and
the work can stop when the client disconnects.

The temporary ID `try-1` can also belong to a different job in your app.
For `--stage-job`, use the ID and input from the worker that saved your request.

[Create a worker](#create-the-worker) to keep requests. For a serverless
app, [check what the calculation imports](#can-this-function-run-on-its-own)
and review the [staging limits](https://github.com/primitivesystemsdev/examples/blob/main/examples/bring-a-job/README.md#input-and-result-limits)
before saving. A local trial can accept a Unix timestamp in milliseconds
that staging rejects. Use an ISO 8601 string only if your function accepts it.

#### Check a known answer without printing it

If you already know the answer, you can skip the timed command above.
For example, a 20,000-order report might return a price for every order.
You want to know whether they all match, how long it took and how much
data came back.

Save the expected JSON as `expected.json` beside `sample.json` in your app
package. Use a trusted synthetic fixture up to 256 KiB, with no duplicate
keys. Use a regular file in this folder. Review the function and its imports
[as above](#try-your-function-before-choosing-a-queue). Only run this if
you approve executing the code with your permissions.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 \
  --try-function './src/report.ts#buildReport' --run-trusted --timing \
  --timeout-ms 120000 --expect-file expected.json < sample.json
```

First Worker checks the file before loading your function. It compares
JSON values. Whitespace and object key order can differ. Array order
matters. A match gives you `"resultMatches":true`, `resultBytes` for the
compact JSON and `calculationMs`. A different answer exits 1 with empty
stdout. Stop there and compare your fixture with the calculation locally.

The CLI leaves the values out of its output. Your code still has its usual
file and network access. Keep the sample and answer private. A timing or
size can also tell someone about a report.

Already have two successful timed records? [Use them to size the worker](#can-two-customers-run-this-report-at-once)
without repeating the calculation.

### Will the hosted trial accept this sample?

Before creating a worker, try a synthetic input from your intended report.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --check-stage-input < sample.json
```

This checks the sample locally. It reads no app files, runs no calculation and
creates no queue. The first invocation can download the CLI. For a JSON object
such as `{"units":[3,5]}` expect

```json
{"mode":"input-only","ok":true,"inputEnvelope":null}
```

A top-level list gets `"inputEnvelope":"items"`. Keep the original list for the
local job. Staging adds the wrapper for you.

For `[{"units":3},{"units":5},{"units":"7"}]`, the check stops with
`Check list item 3.` The third value is a string where the other two are
numbers. Check which type your report expects before changing the sample.
The error explains the rule without printing the names or values.

A millisecond timestamp such as `{"fromMs":1800000000000}` exceeds the numeric
limit. Keep any saved request intact. Test changed input with a fresh ID.
A pass checks the sample shape and size. The real job name and timeout can
still push a large manifest over 64 KiB. Check the calculation’s imports and
the result separately before staging a completed local request.

### Can two customers run this report at once?

The same 90-second report can meet a 100-second deadline for one customer
and miss it for the next. If both ask at once, the second customer waits
90 seconds before their report even starts. Two independent slots could
finish both on time.

First [try your function](#try-your-function-before-choosing-a-queue) with
synthetic data. Confirm the result. Use the same trusted app, entry point
and `sample.json` below. The earlier command must have made First Worker
0.104.0 available to npm. The command below runs your code **twice more**, with
your permissions. Only use a pure calculation you can safely repeat.
Don't run it for a saved job, a charge, a message or another side effect.

```sh
(
  set -o pipefail
  worker='@primitivesystemsdev/first-worker@0.104.0'
  {
    for attempt in 1 2
    do
      npx --offline --workspaces=false --ignore-scripts --yes "$worker" \
        --try-function './src/report.ts#buildReport' --run-trusted --timing \
        --timeout-ms 120000 < sample.json || exit 1
    done
  } | npx --offline --workspaces=false --ignore-scripts --yes "$worker" \
    --size 100000 2 --trial-arrivals 0,0
)
```

Stop if either command fails. The calls run one after the other. `0,0` models two simultaneous arrivals.
By default the results travel through a local pipe. If you have a
[known answer](#check-a-known-answer-without-printing-it), add
`--expect-file expected.json` before `< sample.json` to send each timing
without the result. A mismatch stops the comparison.
Sizing uses the calculation time,
rounded up to a whole millisecond with a minimum of one. It prints
aggregates. Even an aggregate can reveal one person’s timing.

Read `firstOnTimeSlots`. A value of 1 means the two reports could share
a slot. A value of 2 means one slot would miss a deadline. If it's `null`,
look at `lateEvenWithoutWaiting`. Those calls took too long on their own.
Measure under load before you commit to a deadline. The estimate leaves
out startup, saving results, retries and competition for CPU or storage.

**Already have timed output?** Skip the two calls. In a private directory,
redirect the original output from two successful trials into the sizing
command. Keep the JSON private. Each line contains a full result.

```sh
npx --offline --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 \
  --size 100000 2 --trial-arrivals 0,90000 < trials.jsonl
```

This models a second request 90 seconds after the first. Give one arrival
per line, 1 to 128 in order, in whole milliseconds from 0 to 86400000.
Use the exact stdout from `--try-function` with `--timing`, including the LF
after every record. Keep stderr separate. A missing line, edited JSON or
a truncated result can invalidate the comparison. Stop on any error and
check which calls finished before you decide whether to try again.
The CLI checks the record format. It can’t verify where a record came from.

### Can this function run on its own?

If you’re deciding whether to move a TypeScript calculation to a serverless
app, check its imports before creating a queue. For example, in a CommonJS
app with an ESM export in `src/report.mts`, run this from the app directory.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --check-entry './src/report.mts#buildReport'
```

The check uses Node’s experimental VM modules in a separate process. It
links the export without running your file or loading its imports. It reads
the saved entry in `first-job/` and checks its digest if you omit the path.
For `first-job-v2/`, replace the path with `--name v2`. Use the same label
with `--stage-job` and `--check-stage`. The check never opens the queue. If the check finds a runtime import or re-export, keep that job
local or isolate the calculation in a new file.

A successful check can’t tell you whether the export is callable or what
it does at runtime. Review the source for dynamic imports, `require()`,
side effects and dependencies on the file name before running it.

### Next.js route folders

From the app package, quote the literal path in Bash or Zsh. This links
a standalone export without running it.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --check-entry './app/(dashboard)/reports/[id]/report.mts#buildReport'
```

On private persistent disk, continue only after `Static ESM link passed`
and if `first-job/` is absent.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --init --from './app/(dashboard)/reports/[id]/report.mts#buildReport'
```

With synthetic `sample.json`, [skip to the module check](#check-the-module-and-save-one-report).

### Create the worker

**Already tried to save `report-1`?** Skip setup. Use `confirm` below with the
original worker, disk and exact input. If the generated worker predates
`--input-file` (0.26.0), use `< sample.json` instead. Check its
[timeout support](#run-one-approved-job-with-a-deadline) before pickup.

**Already have a `first-job/`?** Keep it. For a new job beside it, add an
unused name such as `--name v2` to the setup command and use `first-job-v2`
throughout. The saved plan and check below cover only the default `first-job/`,
so review a named worker's files yourself before running it.

Start in the package that owns a [compatible function](#run-a-function-from-your-app).
Choose a small synthetic `sample.json` that your calculation understands.

**1. Save a plan.** Replace `./src/report.ts#buildReport` with your file and
export, and use the same value in all three commands. Get approval to download
the package and write `worker-plan.json`. Use an unused private path for the
plan. Never commit or overwrite it.

```sh
(umask 077 && set -C && npx --yes --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 --plan-function './src/report.ts#buildReport' > worker-plan.json) && cat worker-plan.json
```

This reads your entry file without running it or creating the worker. If any
step here fails, stop and keep every file, even a partial plan.

**2. Review it.** Look for `schemaVersion: 1`, `stop: true` and
`setupAuthorized: false`. Confirm that the path and export name the function
you want. Read that source and check its SHA-256 against `entrySha256`.
Then review the paths, sizes and digests under `files`. The plan doesn't cover imports
or dependencies, so review those separately.

**3. Create the worker.** The plan isn't permission to continue. Get separate
approval for the setup in its `argv` array. Stop if the source changed or
`first-job/` now exists.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --init --from './src/report.ts#buildReport'
```

**4. Check the new files.** The new `first-job/` is inactive. Compare it with
the saved plan before you edit or run anything inside.

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 --check-function-setup './src/report.ts#buildReport' < worker-plan.json
```

Only exit code 0 with this exact result is a match.

```json
{"schemaVersion":1,"stop":true,"setupAuthorized":false,"planMatches":true,"checkedFiles":12}
```

A match covers the entry and generated files. It leaves imports and dependencies
unchecked. Stop and ask before running any code, including `check-module`.

#### Check the module and save one report

Setup also prints a separate `demo-1` example. Skip it and use `report-1`
below. Review `first-job/job.json`, your code and its imports, then run this
in the worker environment.

```sh
node first-job/worker.mjs check-module
```

Expect `{"status":"loaded"}` and exit code 0. This imports the pinned module
and checks the export without calling your function or opening the queue.
It can't check imports inside the function until the function runs.

If an import like `@/lib/rows` works in your app but fails here, use the
relative path to the file, such as `./lib/rows.ts` from `src/report.ts`.
If you edit the entry, repeat setup with an unused name and run the check
again before saving anything.

Note this folder's absolute path, then save the request once. You can skip
`preview`, which would run the whole report an extra time.

```sh
node first-job/worker.mjs request report-1 --input-file sample.json
```

On a fresh queue with no worker running, expect `pending`. Close the terminal. Even if you
missed the receipt, don't submit again. In a new terminal, return to the same
folder and check the unchanged file against the saved request.

```sh
cd "/absolute/path/to/your-app" &&
node first-job/worker.mjs confirm report-1 --input-file sample.json
```

This never runs the report. Read the JSON `status` before going on.

- **`succeeded`** means the answer is saved. Skip to `result-checked`.
- **`pending`** can mean a worker is still running. If one is active or you
  aren't sure, don't start another. Once it has stopped, `confirm` again.
- **`conflict`** means the input or job definition differs. Stop, even though
  the exit code is 0.
- **An error or no status** leaves the outcome unknown. Stop and check the
  original folder, disk, ID and file.

Only run a `pending` report with approval and no active worker. Your module and its
dependencies run with your normal permissions. On macOS or Linux, allow a
90-second report 120 seconds, including startup.

```sh
node first-job/worker.mjs work-checked report-1 --timeout-ms 120000 --input-file sample.json
```

On other platforms, omit `--timeout-ms 120000`. The command then has no time
limit. Workers created with 0.89.0 or later can confirm a saved result even
when the timed command exits with an error. If confirmed, use `result-checked`.
After any other error, timeout or lost reply, go back to `confirm` on the
original worker. Once it says `succeeded`, read the answer without rerunning.

```sh
node first-job/worker.mjs result-checked report-1 --input-file sample.json
```

If this local worker meets your needs, stop here. For a serverless app, keep
the queue and `sample.json`, then
[stage this result with a 120-second limit](#stage-a-job-that-takes-over-30-seconds).
The comparison there runs the calculation once more.

The worker can repeat a calculation after interruption, so leave email,
payments and other external effects out of the function. Keep inputs and
results within 256 KiB each and the SQLite directory private. This local
starter provides no accounts, scheduling or isolation.

### Save a text result as a file

If your function returns a CSV or another string, redirecting `result-checked`
saves the quoted JSON, including escapes. Workers generated with
`--init --from` in 0.46.0 or later include a text reader. From the original
app directory on macOS or Linux, use the completed ID and the exact input file.

```sh
node first-job/save-text.mjs report-1 sample.json slow.csv
```

This checks the request and the saved result without running the function.
It writes a new private `.csv` or `.txt` file in this directory. Choose a new
filename without a path. It needs a filesystem that supports hard links.
An existing file stays untouched.

If the terminal closed during the save, return to the same app directory.
Workers generated with 0.47.0 or later can check the file against the
original ID and input before you open it.

```sh
node first-job/save-text.mjs --check report-1 sample.json slow.csv
```

`"status":"verified"` means every byte matches, including line endings.
The check never creates or replaces a file. If it fails, keep the file and
check the original directory, ID and input. Don't submit the job again.

The output is the original UTF-8 text, with no added newline. The command
prints the file’s byte count and SHA-256. The job receipt covers the JSON,
so those numbers differ. Keep the file out of Git and inspect untrusted
values as text before opening a spreadsheet. The reader preserves the
content and does no CSV validation.

### Take a finished calculation to a serverless app

Once your request has succeeded, copy the calculation into a standalone job
and check that it gives the same answer. You need no repository checkout or
account, and the CLI uploads nothing.

Use a named export from one self-contained `.ts` or `.mts` file. The review
copy is always `jobs/calculation.ts` inside an ESM package. The original
file stays where it is. [Check the entry](#can-this-function-run-on-its-own)
first. Use a synthetic [list like the invoice](#compare-the-invoice-before-choosing-a-host)
or a JSON object with booleans, strings of 1–100 UTF-16 code units or numbers
from −1 billion to 1 billion inclusive, even inside lists and records.
A field can also hold one flat record of these values, as in
`{"period":{"from":"2026-11-01","to":"2026-12-01"}}`. First Worker 0.47.0
and earlier can’t stage this shape. Keep the saved input unchanged.
For a different sample, use a fresh request ID.

Arrays can hold 1–1,000 items of one type. Use numbers, booleans, short
strings or flat records with the same fields and types. You can pass a list like
`["C05","A12","C04"]` directly to a function that takes SKU codes.
Lists of strings or booleans need first-worker 0.43.0 or later.
For `{"parcels":[{"grams":350}]}`, each parcel needs exactly one numeric
`grams` field. Pass the exact bytes saved with the request. Keep the original
queue mounted if you use separate state.

The local worker accepts up to 256 KiB of input. The hosted limit includes
the `{"input":…}` wrapper. A top-level list also needs an `items` field.
An object that already has an `items` field stays as it is. Staging counts
UTF-8 bytes after serializing the request. If it is too large, keep the original request and run a smaller
sample with a new ID.

Hosted results must fit in 64 KiB of UTF-8 JSON, including quotes and escapes.
Staging checks the saved byte count. If your worker omits it, run a fresh
sample with a current worker in a separate app.

In Bash or Zsh with npm 11, start in your trusted app root. The same ID
and input can have different answers in different queues. Staging runs the
selected worker’s read-only `confirm` command. Choose **one** queue.

- For `first-job/`, keep the worker path below.
- For `first-job-v2/`, use `first-job-v2/worker.mjs` below and insert
  `--name v2` immediately after `"$stage"` on the
  `--stage-job` line. Use the label you chose during setup. Keep any separate
  state volume mounted. A missing queue stops staging.

Before staging, replace `report-1` with your completed ID and use the exact
original `sample.json`. Check the answer with the cached CLI from setup.

```sh
(set -o pipefail && node first-job/worker.mjs result-checked report-1 < sample.json |
  npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 --check-inline-answer)
```

Expect `"mode":"inline-only"`. Stop on any error, including a cache miss.
The trial needs non-null JSON up to 64 KiB without a truthy top-level
`artifactId`. This checks only the answer. Keep the comparison below.

Check the queue name printed by `--stage-job`. If it is wrong, stop. Keep
the original files and choose a fresh staging path. The comparison uses
the staged files and needs no queue label.

Use that same ID below and replace `measure` with your job name.
For example, `weekly-sales` stages `jobs/weekly-sales.ts`. The build below
reads the name from `comparison.json`. For the stock forecast,
use [its own staging commands](#forecast-stock-for-a-serverless-app) instead.
These steps set a 30-second limit. If your job needs longer, use
[the steps for longer jobs](#stage-a-job-that-takes-over-30-seconds).

```sh
scratch=$(mktemp -d "${TMPDIR:-/tmp}/bring-job.XXXXXXXX") &&
stage="$scratch/review" &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.0 --stage-job report-1 measure "$stage" < sample.json &&
cat "$stage/jobs/"*
```

**Stop here and read all three files.** Check the calculation, wrapper and
input schema. The next command runs this code with your filesystem
permissions. Continue in the same terminal only if you trust every line.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.0 --compare-job "$stage" < sample.json
```

Expect `matchesSavedResult: true` and your staged job name in `job`.
Stop on any error. Keep `comparison.json` private. Each new staging run needs
a fresh path.

If the review directory is missing or ambiguous, stop. Find the original
directory, use its direct path and review the files again before comparing.

**Did the local answer match but show `hostedTrialIssue`?** Stop before
building or uploading. The comparison succeeded locally. The hosted trial
needs an inline answer it can check.

- `null-result` means your function returned `null`. For a new sample,
  return an explicit result such as `{ found: false }`.
- `artifact-reference` means the SDK would interpret a top-level
  `artifactId` as a file reference. If the value is an ordinary label,
  use a field such as `sourceId`. Keep real files out of this trial.

Keep the saved job intact. Test a different return value in a separate
worker with an unused `--name` and a fresh sample. On 0.43.0 or 0.44.0
with a completed comparison, [check the original answer offline](https://github.com/primitivesystemsdev/examples/blob/c7c441b157142879de11daebcc10cd64911f1afd/examples/bring-a-job/README.md#check-the-input-and-result).

#### Check a 30-second job locally

For an optional local build, stay in this shell with Node 24.24+ on 24.x.
Use the [verified CLI 0.2.0](https://primitivesystems.dev/docs/install) from a separate
project. Replace the `cli` path below. Get permission to download the builder,
its platform binary and the same first-worker package. No checkout is needed.

```sh
(
cli="/absolute/path/to/node_modules/.bin/primitivectl"
umask 077
set -C
[ -x "$cli" ] || { echo "Set cli to your verified primitivectl path." >&2; exit 1; }
[ -n "$scratch" ] && [ "$stage" = "$scratch/review" ] && [ -f "$stage/comparison.json" ] ||
  { echo "Use the same shell as the stage and comparison." >&2; exit 1; }
entry=$(node -e '
  try {
    const { name } = JSON.parse(require("node:fs").readFileSync(0, "utf8"))
    if (typeof name !== "string" || !/^[a-z][a-z0-9-]{0,30}$/.test(name) || name === "calculation") process.exit(1)
    console.log("jobs/" + name + ".ts")
  } catch { process.exit(1) }
' < "$stage/comparison.json") && [ -f "$stage/$entry" ] ||
  { echo "Check the staged job name and entry." >&2; exit 1; }
npm install --prefix "$stage" --workspaces=false --ignore-scripts --include=optional --no-save --package-lock=false esbuild@0.28.2 &&
(cd "$stage" && "$cli" validate "$entry" --json > "$scratch/validate.json") &&
(cd "$stage" && "$cli" deploy --dry-run "$entry" --json > "$scratch/preview.json") &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.0 --check-preview "$stage" "$scratch/validate.json" "$scratch/preview.json"
)
```

Expect both previews to match the three staged files. Neither command
uploads or deploys code. Stop on any failure. The shell refuses to replace
an existing preview. Start with a fresh stage if you need another build.

To check whether one run fits your budget, set a limit in microdollars. This
example uses 10,000, or one US cent. For the synthetic forecast with no
target set, CLI 0.2.0 estimated zero extra cost to deploy and a hold of
9,000 microdollars for one run. The 90 reserved seconds include overhead.
The check fails if the saved estimates disagree or the hold exceeds your
limit. Review the job settings before going further. These estimates can go
stale. The check reads local files only. It sets no spending cap and
approves no run.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.0 --check-preview "$stage" "$scratch/validate.json" "$scratch/preview.json" --max-credit-micro-usd 10000
```

[Check the input and result](https://github.com/primitivesystemsdev/examples/blob/main/examples/bring-a-job/README.md#check-the-input-and-result) before considering deployment.

### Stage a job that takes over 30 seconds

Start with [the `report-1` you finished](#create-the-worker) or another request
that `confirm` shows as `succeeded`. Don't submit it again. It must meet the
[staging requirements](#take-a-finished-calculation-to-a-serverless-app).
This example allows 120 seconds and one attempt. It prepares a job for a
development project, never the free trial. It needs no account or key and
uploads nothing. Use synthetic data.

`--timeout-seconds` takes a whole number from 30 to 3600. Use digits only,
with no leading zero. Above 30, use the same value at every step.
Without the flag, the limit stays at 30 seconds and existing stages work as
before. To change the limit, stage again in a fresh path.

**Preview the job first.** If you may already have a review copy, keep it and
[check the existing stage](https://github.com/primitivesystemsdev/examples/blob/main/docs/worker-hosting.md#check-the-existing-stage).
Otherwise, start in your trusted app root with the original `sample.json`.
Use your completed ID in place of `report-1`, and your job name in place
of `measure`. For `first-job-v2/`, insert `--name v2` before `--timeout-seconds`
when planning and staging. Omit `--name` when comparing the copy.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --plan-stage report-1 measure --timeout-seconds 120 < sample.json
```

The original worker runs `confirm` and `result-checked` with your permissions.
Use a worker generated by 0.20.0 or later. The calculation doesn't run.
Nothing is staged or uploaded. npm may download and cache the CLI.

Expect exit 0, `"stop":true`, both authorization flags false, `timeoutSeconds`
of 120 and the byte count of the saved JSON in `inlineBytes`. Check the paths,
sizes and SHA-256 hashes of the five proposed files. If the input shape,
static imports or inline answer fail the check, keep the saved result.
Don't submit the request again. A local report can work with an empty list
or return `null` even when the hosted trial can't.

**Stop for review.** Check dynamic imports and side effects yourself. Only
with approval, create the copy in a new private directory. Keep its path.

```sh
scratch=$(mktemp -d "${HOME:?}/bring-job.XXXXXXXX") &&
printf 'Keep this scratch directory: %s\n' "$scratch" &&
stage="$scratch/review" &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --stage-job report-1 measure "$stage" --timeout-seconds 120 < sample.json &&
cat "$stage/jobs/"*
```

**Stop here and read all three files.** Check that the job manifest shows
120 seconds and one attempt. The next command runs the calculation again with
your permissions. Continue only if you trust every line. In a fresh
shell, return to the same app root and set `scratch` to the exact path printed
above. If you lost the path, stop. Don’t guess which copy you reviewed.

```sh
stage="${scratch:?}/review" &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --compare-job "$stage" --timeout-seconds 120 < sample.json
```

Expect `matchesSavedResult: true` and your staged job name in `job`.
Stop on any error or [`hostedTrialIssue`](#take-a-finished-calculation-to-a-serverless-app)
before building or uploading.

For the build, use Node 24.24+ on 24.x and the
[verified CLI 0.2.0](https://primitivesystems.dev/docs/install). Replace the
`cli` path. Get permission to download esbuild and its platform binary.

```sh
(
cli="/absolute/path/to/node_modules/.bin/primitivectl"
umask 077
set -C
[ -x "$cli" ] || { echo "Set cli to your verified primitivectl path." >&2; exit 1; }
[ -n "$scratch" ] && [ "$stage" = "$scratch/review" ] && [ -f "$stage/comparison.json" ] ||
  { echo "Use the same shell as the stage and comparison." >&2; exit 1; }
entry=$(node -e '
  try {
    const { name } = JSON.parse(require("node:fs").readFileSync(0, "utf8"))
    if (typeof name !== "string" || !/^[a-z][a-z0-9-]{0,30}$/.test(name) || name === "calculation") process.exit(1)
    console.log("jobs/" + name + ".ts")
  } catch { process.exit(1) }
' < "$stage/comparison.json") && [ -f "$stage/$entry" ] ||
  { echo "Check the staged job name and entry." >&2; exit 1; }
npm install --prefix "$stage" --workspaces=false --ignore-scripts --include=optional --no-save --package-lock=false esbuild@0.28.2 &&
(cd "$stage" && "$cli" validate "$entry" --json > "$scratch/validate.json") &&
(cd "$stage" && "$cli" deploy --dry-run "$entry" --json > "$scratch/preview.json") &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --check-preview "$stage" "$scratch/validate.json" "$scratch/preview.json" --timeout-seconds 120 --max-credit-micro-usd 18000
)
```

Above 30 seconds, `--check-preview` requires both flags in this order. At price
revision `usage-usd-1`, the offline estimate for one run is 180 reserved seconds
and 18,000 micro-USD. A limit below the estimate fails the check.

Stop after the check. It reads saved files only. It sets no spending cap and
approves no deployment or run. A local finish within 120 seconds does not show
that a hosted run will finish in time.

If you want to try one development run, [compare it with the answer you saved](https://github.com/primitivesystemsdev/examples/blob/main/examples/bring-a-job/TERMINAL.md).
Keep this stage and the original input. Get separate approval to upload
the code and to spend workspace credit. If you may have submitted already,
[read the original records](https://github.com/primitivesystemsdev/examples/blob/main/examples/bring-a-job/TERMINAL.md#read-the-original-records).

### Check which project would receive the job

A matching bundle can still point to a different project or have no
destination. Before uploading, compare a fresh development preview with
the project ID you copied from Settings. Keep your original validation.

After a [30-second](#check-a-30-second-job-locally) or
[longer build](#stage-a-job-that-takes-over-30-seconds), keep the same shell.
Follow [the terminal setup through Save the answer](https://github.com/primitivesystemsdev/examples/blob/main/examples/bring-a-job/TERMINAL.md#get-the-terminal-helper).
Choose your credit limit and keep your original input bytes. The read-only
`--trial-settings` command checks the input, answer, stage and both offline
previews. For `measure` at 120 seconds the shell prints
`measure, 120 seconds, 18000 micro-USD of credit`. Stop on any mismatch.

Continue through the [deployment dry run](https://github.com/primitivesystemsdev/examples/blob/main/examples/bring-a-job/TERMINAL.md#check-the-destination-before-you-deploy)
and stop once you have `$records/preview.json`. Keep `$scratch/preview.json`
unchanged. From the app root, run

```sh
cmp "$stage/comparison.json" "$records/comparison.json" &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.0 --check-preview "$stage" "$scratch/validate.json" "$records/preview.json" --timeout-seconds "${job_seconds:?}" --max-credit-micro-usd "${max_credit:?}" --development-project "${JOBS_PROJECT_ID:?}"
```

With `--development-project` last, the saved dry run must name that project
in development at `https://primitivesystems.dev` and include a plan ID.
The local validation can have an empty target. A match adds a confirmation
on stderr. The original bundle and cost output stays on stdout.

If the check fails, stop. Confirm the intended project before making
another preview. Don't edit either JSON file. The command doesn't sign
in or check whether the saved plan is still current. Review the plan,
get approval to upload and ask separately before spending credit.

### Recover a saved run ID after a lost reply

If you already tried to submit a hosted terminal trial, don't start
another one to check. Wait for the writer to stop. On macOS or Linux,
use the same machine and user account. Point `records` at the original
private folder containing `trial.sqlite`. Keep it out of shared logs.
Don't use a link, a backup or a copy of the database.

Keep `records` from submission or restore that exact path in a new shell.
Don't reset it to the example default. From a trusted directory, replace
`REVIEW_SHA256` with the approved `reviewSha256` from your private notes
(64 lowercase hex characters). npm may download the package. The check
itself runs locally without a key. Use this npm release for `--expect-review`.

```sh
set +x
unset JOBS_API_KEY
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.0 --inspect-trial "${records:?}" --expect-review 'REVIEW_SHA256'
```

A mismatch prints no ID. Stop and check the path and approval notes.

If you lost the digest but know the original folder, omit
`--expect-review 'REVIEW_SHA256'`. That checks the folder alone. Confirm
the ID against your own records or in Runs before continuing.

Exit 0 with `accepted` recovers a private `runId`. The `hostedResult` is
still `unverified`. Once you've identified the request, [read the original
records](https://github.com/primitivesystemsdev/examples/blob/main/examples/bring-a-job/TERMINAL.md#read-the-original-records)
with the terminal helper to check the answer. For `prepared`, `unknown`,
missing or damaged records or any doubt, keep the files and check Runs.
Never submit again to check, even if Runs is empty.

### Keep the queue on a Docker volume

By default the database lives beside the generated code. To replace a
container without keeping an old copy of its code, put **only the queue**
on a volume. Start a new project for this. Keep existing queues with
their original workers.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.80.0 --init --example --separate-state
```

If setup fails, stop. For your own function, put `--separate-state` last, after
`--init --from './src/report.ts#buildReport'` and any `--name`.
The flag applies to function workers and the invoice example.

Run the invoice commands below from the directory that contains
`invoice-worker/`. Drop the `invoice-worker/` prefix for your own function, or
in a container whose working directory is the app itself.

1. Review the calculation and `invoice-worker/first-job/job.json`. Mount one
   private, persistent local volume at `invoice-worker/first-job/state/` in
   both the caller and worker on the same machine. Give the worker and app
   write access to that folder. Keep the code read-only. For a named worker,
   replace `first-job` with its generated directory throughout.
2. **Only for a new queue**, check the mount and run
   `node invoice-worker/first-job/worker.mjs prepare-state` once. Expect
   `{"status":"prepared"}`. Keep this out of image builds and startup
   scripts. Preparation refuses an existing database.
3. For the invoice example, save and pick up a request. Use separate
   processes that share the same app directory.

```sh
node invoice-worker/first-job/worker.mjs request demo-1 < invoice-worker/sample.json &&
node invoice-worker/first-job/worker.mjs work-next --id demo-1 &&
node invoice-worker/first-job/worker.mjs result demo-1
```

Expect `{"count":3,"total":250}`. On restart, skip preparation. Check
`node invoice-worker/first-job/worker.mjs summary` and the saved ID before resuming.
A missing or unprepared queue stops the command. Restore the original
volume and code if the checks fail. Never create a replacement to recover
a request.

The queue checks the entry path, export, source file digest and generated
worker name. Imported helpers and dependencies are outside that check.
Two deployments of the same function and name can look identical. Keep a
different volume for each environment. Leave `**/*.sqlite*` out of build
contexts. Keep older workers away from this volume. They can silently use
a different database beside their code.

### Run one approved job with a deadline

An older request is waiting for a fix, but you need today's report.
With a worker generated by 0.21.0 or later you can check the original
file and give just that report 20 minutes, including startup.

If you may have started it already, go to `confirm` below first.
On macOS or Linux, stop the worker loop. Use the original directory
and disk. Check that nobody is already running the job. Only proceed
if you approved this calculation, and `sample.json` is the exact file
used to save `report-1`.

```sh
node first-job/worker.mjs work-checked report-1 --timeout-ms 1200000 < sample.json
```

A different ID's job stays in the queue. A mismatch stops the command.
A completed match returns its saved receipt. For a pending match, the
worker starts one child with an empty environment and your local
permissions. The child checks the request again before it runs your code.
Use a quiet, repeatable function that starts no other processes.

The limit is 1 to 3,600,000 milliseconds. Without the flag there is no
time limit. Ctrl-C lets the active child finish within the limit.
At the deadline the worker tries to stop its direct child.

A timeout can race a successful save. After a timeout, other error or lost
reply, check the same ID and unchanged file before doing anything else.
This check doesn't run the calculation.

```sh
node first-job/worker.mjs confirm report-1 < sample.json
```

- **`succeeded`** means the answer was saved. Read it with
  `node first-job/worker.mjs result-checked report-1 < sample.json`.
- **`pending`** means no answer was saved when you checked. It can't tell you
  whether an earlier worker is still running. Make sure that worker and its
  child process have stopped, then run `confirm` again. If it's still pending,
  decide whether to approve another attempt.
- **`conflict`** means the input or job definition differs. Stop, even though
  the exit code is 0.
- **An error or no status** leaves the outcome unknown. Stop and check that
  you have the original directory and disk.

Avoid automatic retries. Keep the database in every case.

If your worker was generated by 0.17.0 through 0.20.x, the only timed
option for one job is `work-next --id`. It selects by ID alone.
Use `confirm` first. Only continue with a matching pending request
that you approved, with all other workers stopped.

```sh
node first-job/worker.mjs work-next --id report-1 --timeout-ms 1200000
```

Check the original ID and input with `confirm` after a lost reply.
On a worker older than 0.20.0, use `result report-1` only after you
confirm a match and a saved success.

### Leave the worker running

On a laptop or VPS with persistent disk, start a single foreground worker
for this directory. Use macOS or Linux. The same command works for a
named worker if you replace `first-job` with its directory name.

```sh
node first-job/worker.mjs serve --timeout-ms 1200000
```

Submit another request from your app or a second terminal. The loop
runs one `work-next` at a time. When idle it waits up to ten seconds.
Each call gets an empty environment and the same local permissions.
Use a quiet function that starts no other processes.

The time limit includes startup. It defaults to 30 seconds per call, too
short for a 90-second report.
The example allows 20 minutes for a 15-minute calculation. Set your
limit above the time you measure, up to an hour. Press Ctrl-C or send SIGTERM to finish the
current call within its limit and stop. A timeout kills the direct child.
An error or timeout stops the loop. Before restarting, check the waiting
IDs and your own request.

```sh
node first-job/worker.mjs pending
node first-job/worker.mjs status report-1
```

If it succeeded, read the saved answer with `node first-job/worker.mjs result report-1`.
A restart runs the oldest pending ID first. On a VPS, supervise the loop
separately from the web app. Both processes need the same private directory.

For the next example, stop the loop before picking up work by hand.

### Queue a request from Node.js

New app? [Create the worker](#create-the-worker) and stop after
`check-module`.

Use `report-2` only if that ID is unused.

The generated `first-job/client.mjs` includes TypeScript declarations.
Save this as `queue.mjs` beside `sample.json`.

```js
import { readFile } from "node:fs/promises";
import { requestJob } from "./first-job/client.mjs";

const input = await readFile(new URL("./sample.json", import.meta.url));
const reply = await requestJob("report-2", input);
console.log(JSON.stringify(reply));
if (!reply.ok) process.exitCode = 1;
```

The helper saves a job in a short local Node process. An HTTP handler can
return 202 once the save succeeds. Before queueing, store the owner, ID
and exact input bytes. Authorize each GET and use that record.
A receipt doesn't grant access.

For an explicit `conflict` on different input or a changed job definition,
use `requestJobChecked` instead of `requestJob`. Even whitespace matters.
A reply of `not_started` means the helper rejected the arguments before
starting Node. With `unknown`, the save or a conflict may have gone
unconfirmed. Keep the generated client and worker together. If these
helpers are missing, [check with the original worker](#did-my-request-save).

In an app, read the approved bytes from storage. Here `sample.json`
stands in for that record. Keep it unchanged through pickup and each later read.

For a worker created by 0.104.0, save this as `read-result.mjs` next
to `queue.mjs`. It checks the saved request and reads any result in
one process. With an older worker, [check the original receipt](#did-my-request-save).

```js
import { readFile } from "node:fs/promises";
import { readJobChecked } from "./first-job/client.mjs";

const input = await readFile(new URL("./sample.json", import.meta.url));
const reply = await readJobChecked("report-2", input);
console.log(JSON.stringify(reply));
if (!reply.ok) process.exitCode = 1;
```

For a new request only, run `node queue.mjs` once. After a lost reply,
skip that command. Check from the same directory on the original disk.

```sh
node read-result.mjs
```

Stop on any error, `unknown` or `conflict`. If you got a `value`, the job
already finished. Only pick up a matching `pending` job with approval
and no active worker.

```sh
node first-job/worker.mjs work-checked report-2 --input-file sample.json
```

Run `node read-result.mjs` again. `readJobChecked` verifies the saved byte
count and SHA-256. Check the shape of `value` before using it. For new
input, change the ID in both scripts and the worker command.

### Did my request save?

Suppose the app shuts down after sending `report-2` and you lose the reply.
With a function or invoice worker generated by 0.11.0 or later, you can
compare the ID, original input bytes and job definition without saving
another request or running the calculation.

```sh
node first-job/worker.mjs confirm report-2 < sample.json
```

Look at the JSON `status`. Only `pending` or `succeeded` confirms a match.
A `conflict` also exits with code 0. Stop there. The saved bytes or job
definition differ. A failed command leaves the outcome unknown.

For a shell script, workers generated with 0.20.0 or later can check the
input in the command that picks up the job or reads the result. Keep the
original worker directory and disk with the ID and exact input file. Two
queues can hold the same ID and bytes for different calculations.

```sh
node first-job/worker.mjs work-checked report-2 < sample.json &&
node first-job/worker.mjs result-checked report-2 < sample.json
```

`work-checked` runs only that pending request. If it already finished, you
get its receipt without running the function again. `result-checked` only
reads and prints the saved JSON. Both stop with a nonzero exit on a missing
request, different input or changed job definition. A pending result also
exits nonzero. Check `confirm` before deciding what to do next. Updating the
CLI leaves existing workers unchanged.

**Need the result in Node?** [Read the approved request](#queue-a-request-from-nodejs)
with `readJobChecked(id, input)` on a function worker created by 0.104.0.
After checking `reply.ok`, use `"value" in reply` because a valid answer
can be `false` or `null`. Validate the result and recheck access before
sharing it. Keep an older worker with its own client and queue.

**Only need the receipt?** From Node, authorize the caller first and use the original, unchanged input
from the same private queue. Even an extra newline matters.

```js
import { readFile } from "node:fs/promises";
import { readJobStatusChecked } from "./first-job/client.mjs";

const bytes = await readFile(new URL("./sample.json", import.meta.url));
const reply = await readJobStatusChecked("report-2", bytes);
if (reply.ok) console.log(reply.receipt);
else {
  console.error(reply.outcome);
  process.exitCode = 1;
}
```

An `unknown` outcome includes a missing request or an unavailable database.
Restore the original queue before deciding whether to submit again.
Submitting to an empty replacement queue can create a second job.

### How many jobs are left?

Workers generated by 0.9.0 or later include `summary`. For your own function,
run this from the app directory after saving a request.

```sh
node first-job/worker.mjs summary
```

For the invoice example, run `node invoice-worker/first-job/worker.mjs summary`
from the directory that contains `invoice-worker/`.

With one new request, expect `{"pending":1,"completed":0}`. Once its
answer is saved, expect `{"pending":0,"completed":1}`. For the CSV example,
run `node worker.mjs summary` inside `first-export/` instead.

This counts the whole queue in one read without listing IDs. A running
job or a failed calculation still counts as pending until an answer is
saved. If the command fails, the counts are unknown. To check one job,
keep its original receipt. If a function worker lost the reply,
[check the original input](#did-my-request-save).

Reinstalling the CLI leaves previously generated workers unchanged.

### If a report keeps failing

If your function calls `process.exit(0)` before returning a result,
workers generated by 0.9.0 or later exit with an error. Earlier workers could exit successfully
without saving an answer. Check `status` for the original ID before you
act on the result.

Return JSON for empty reports too.

A request can contain valid JSON and still have the wrong fields. Use
`node first-job/worker.mjs pending` to list up to 20 waiting IDs in order.
If `more` is true, replace `LAST_ID` in
`node first-job/worker.mjs pending --after LAST_ID` with the last ID on the page.
The ID still works after that request finishes. To process a later report, use its ID.

```sh
node first-job/worker.mjs work-next --id report-2
```

The earlier request stays in line. Plain `work-next` tries the oldest
pending request. A finished ID returns its receipt without running again.
Use opaque IDs without personal data.
These commands are for function
workers created with version 0.3.0 or later.

### When you edit your function

Each worker records the entry file it reviewed at setup. Starting with
0.4.0, a changed or missing entry stops the worker from saving a new ID.
A matching retry can still return a saved receipt. If the Node client
reports `unknown`, use `confirm` with the original ID and bytes on 0.11.0+
to see the error without submitting again. Check pending IDs before switching. To finish old work,
restore the code and dependencies it used.

Before running a new or revised report, review the function and its imports.
Give this worker an unused name.

This example creates `first-job-v2` beside `first-job` with
the default storage layout. For a mounted queue, append `--separate-state`
to the installer command and [prepare a new volume](#keep-the-queue-on-a-docker-volume)
before requesting work. Keep the earlier volume for the original worker.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.0 --init --from './src/report.ts#buildReport' --name v2 &&
node first-job-v2/worker.mjs request report-3 < sample.json &&
node first-job-v2/worker.mjs work-next --id report-3 &&
node first-job-v2/worker.mjs result report-3
```

Read new receipts through `./first-job-v2/client.mjs`. IDs and results
belong to their own directory. Keep reading earlier requests through the
original client. Installing a newer CLI leaves existing workers as they
were. The file check covers only the entry, so review imports separately.

## Try the packaged guide with TanStack Intent

[TanStack Intent](https://tanstack.com/intent/latest/docs/overview) reads
installed packages. A one-off `npx` run leaves no local install. Start
outside any workspace. Get permission to download and run First Worker
and Intent from npm. Stop on any error.

```sh
mkdir -m 700 first-worker-trial &&
cd ./first-worker-trial &&
printf '%s\n' '{"private":true,"intent":{"skills":["@primitivesystemsdev/first-worker#primitive-local-forecast"]}}' > package.json &&
npm install --prefix . --ignore-scripts --no-save --package-lock=false @primitivesystemsdev/first-worker@0.80.0
```

From `first-worker-trial/`, list the permitted skills, then print the guide
for review. These commands don't start a worker or configure an agent.

```sh
npx --workspaces=false --ignore-scripts --yes @tanstack/intent@0.5.7 list --json &&
npx --workspaces=false --ignore-scripts --yes @tanstack/intent@0.5.7 load '@primitivesystemsdev/first-worker#primitive-local-forecast'
```

In a workspace, run both Intent commands from the app that declares First
Worker. Follow the project's skill permissions. If the guide reports a version
mismatch, stop setup and open the guide for the installed version.

Other tools that sync skills from dependencies may also discover this guide. The [local HTTP demo](#return-202-for-your-own-function)
works without Intent.

For a different report, replace the forecast name in both the trial
project’s `intent.skills` list and the `load` command. Choose one guide.

| Report | Skill |
| --- | --- |
| [Compare a stock forecast locally before choosing a serverless host](#forecast-stock-for-a-serverless-app) | `@primitivesystemsdev/first-worker#primitive-compare-forecast` |
| [Your own live PostgreSQL query](#bring-your-own-postgresql-query) | `@primitivesystemsdev/first-worker#primitive-postgres-report` |
| [Compare approved orders across two months on one disk](https://github.com/primitivesystemsdev/examples/blob/main/examples/bring-a-job/ORDERS.md#check-the-original) | `@primitivesystemsdev/first-worker#primitive-period-report` |
| [Next.js App Router](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#add-a-background-worker-to-nextjs) | `@primitivesystemsdev/first-worker#primitive-nextjs-postgres` |
| [TanStack Start](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#run-a-background-job-in-tanstack-start) | `@primitivesystemsdev/first-worker#primitive-tanstack-postgres` |

The period guide includes a TypeScript calculation and sample JSON. It shows
how to check the original request after losing a reply. For live orders, use
one of the framework guides to test the HTTP handler before connecting a database.

## Will my job input keep the same values?

Pipe the original JSON into the offline checker before a parser can round
numbers or merge fields. Use synthetic data. To reuse the pinned package,
run these commands in a Bash or Zsh terminal.

```sh
printf '%s' '{"orderId":9007199254740993}' | npm exec --ignore-scripts --yes --package=@primitivesystemsdev/first-worker@0.79.0 -- primitive-first-worker --check-input
printf '%s' '{"orderId":"9007199254740993"}' | npm exec --ignore-scripts --yes --package=@primitivesystemsdev/first-worker@0.79.0 -- primitive-first-worker --check-input
```

The first exits 1 with a `number` error. The second exits 0 with byte
counts. Use strings for exact IDs when your job schema accepts them. For
money, consider integer cents within JavaScript's safe range. This check
also rejects unsafe integers that happen to round-trip, duplicate keys
and decimals that change during JSON serialization.

Supply one UTF-8 JSON value. Both the original and reserialized input must
fit in 262144 bytes. The command prints no sample values, accepts no file
path and never saves or submits the data. Check your job schema separately.

## Keep a worker

**Already tried this export?** Skip setup and [check the original request](#check-the-november-request).
If you might have saved the file, [check the CSV](#check-the-csv-after-a-lost-reply).

For a new export, start in an empty private directory outside your app.
Follow the steps here once, even if the CLI prints similar commands.

```sh
npm exec --workspaces=false --ignore-scripts --package=@primitivesystemsdev/first-worker@0.104.0 -- primitive-first-worker --init &&
cd ./first-export &&
pwd -P
```

Stop on error. Save the absolute path printed by `pwd`. In this shell,
stay there. In a new terminal or a separate agent step, set the working
directory to that exact path. Check `pwd -P` before continuing. Another
`first-export/` can have the same request ID and month.

Review `worker.mjs` and `worker.test.mjs`, then save the request once.

```sh
node --test worker.test.mjs &&
node worker.mjs request november 2026-11
```

Running `--init` again cannot recover an export. It refuses to replace an
existing directory. From 0.62.1 it also stops inside a recognizable CSV
starter or next to its SQLite files. It checks the current directory only.
If you see a journal, WAL or SHM file without the database, keep everything
together and find a consistent backup before opening the queue.

Each worker invocation handles at most one request. The result stays in
`first-export.sqlite` after the process exits. Keep that database private.
An email or a charge would need its own duplicate protection.

### Check the November request

Even if you missed the reply, return to the original `first-export/` directory.
Stop if you can't verify the directory and disk. `pwd -P` should print the
path you saved.

**Closed the tab or restored a backup?** Stop all writers first. If the
folder has `check-csv.mjs`, use it to check this one request. It only reads
the queue and needs no network. Replace both values with the original ID
and month.

```sh
node check-csv.mjs november 2026-11
```

Only exit 0 with `{"status":"pending"}` or `{"status":"succeeded"}` passes.
The check reads the month and saved fields without loading your worker.
It verifies completed CSV bytes and digest but doesn't recount rows. It
can't detect a running worker or a restore that lost all four result fields.
If the backup is uncertain, stop even if the check passed. On an error,
keep all files together. Don't delete a journal or WAL to make this pass.

**No `check-csv.mjs`?** Older folders lack it, and updating the CLI doesn't
add it. Don't download anything during recovery. If 0.104.0 is already in your
npm cache, run the same check from the package in the original directory.

```sh
npx --offline --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --check-csv november 2026-11
```

The same results and stop conditions apply. If the package isn't cached, npm
fails and nothing was checked. Don't run a worker command. Keep the files
together and follow the [older starter guide](https://github.com/primitivesystemsdev/examples/blob/5ca2f28a0d7e288153de7266b41136d20d22560d/docs/first-worker.md#save-a-csv-from-an-older-starter).

Use the original worker for the full status.

```sh
node worker.mjs status november
```

Expect `"id":"november"` and `"month":"2026-11"`. Stop on any error or
mismatch, including a different status from the first check. Check
`node worker.mjs --help` in the original folder.

**No `work-checked`?** [Check the saved row and recover the CSV](https://github.com/primitivesystemsdev/examples/blob/5ca2f28a0d7e288153de7266b41136d20d22560d/docs/first-worker.md#save-a-csv-from-an-older-starter)
and skip the steps below. Workers generated before 0.50.0 can report
`pending` after a partial restore. Running `work` can overwrite a saved CSV.

Workers generated by 0.63.0 or later include `work-checked`. For `succeeded`,
[save the file](#save-the-finished-csv). If `november.csv` is already there,
[check it](#check-the-csv-after-a-lost-reply) instead. `succeeded` describes the
queue. Check the file separately. For `pending`, finish only the matching
ID and month if no worker is running and the database was never restored.

```sh
node worker.mjs work-checked november 2026-11
```

If the worker's reply goes missing, [repeat both checks](#check-the-november-request). Never retry
`work-next` to recover a reply because it could start a different export.

If the worker reports an incomplete export, keep the SQLite files together.
Check the same ID and month in the original queue or a consistent backup.

### Save the finished CSV

After `succeeded`, run this on macOS or Linux with local hard link support.
First check that `pwd -P` still shows the saved `first-export/` path.
The saver reads the queue and writes the file in its working directory.

```sh
node save-csv.mjs november 2026-11 november.csv
```

Expect `saved`, 100,000 rows and 2,377,880 bytes. The command checks the
month, byte count and SHA-256 before creating a private file. If the job
is pending, you can use that filename once it finishes. If a file already
exists, check it as shown below or choose another name. The command never runs
a job.

The generated README includes an optional TypeScript comparison with the
Primitive SDK.

#### Check the CSV after a lost reply

If the terminal closes after the save, `november.csv` may already be there.
Open a new terminal in the same `first-export/` directory and compare the file
with the stored result.

```sh
node save-csv.mjs --check november 2026-11 november.csv
```

An exact match prints the original receipt with `verified` in place of `saved`.
Confirm the ID, the month and `"file":"november.csv"`.
The check compares every byte, saves nothing and never runs a job. A match
shows only that the contents are identical.

A different file, a missing file or a symbolic link fails the check. If the
file is missing, run the save command above. Otherwise leave it alone and save
under a fresh name.

Older generated copies lack `--check`, and updating the CLI doesn't change
them. Run `node save-csv.mjs --help` to see whether yours lists it. If it
doesn't, use a fresh name to get a second verified copy and receipt.

```sh
node save-csv.mjs november 2026-11 november-2.csv
```

### Pipe a verified CSV to another tool

From the original `first-export/` directory, check that `node save-csv.mjs --help`
lists `--stdout` (starters generated with 0.67.0 or later). Older copies can
still [check a saved file](#check-the-csv-after-a-lost-reply). Keep that queue.

Count bytes without creating another CSV. In Bash or Zsh, print a count only
when both commands succeed.

```bash
(
  set -o pipefail
  bytes=$(node save-csv.mjs --stdout november 2026-11 | wc -c) &&
    printf '%s\n' "$bytes"
)
```

Compare it with `bytes` from `node worker.mjs status november`. The producer
checks the original month, byte count, SHA-256 and UTF-8 before sending any
bytes. It starts no job. Discard partial output on error. To save a file,
use the save command above. Shell redirection can truncate an existing file
even if verification fails.

## Add a background worker to Next.js

A customer asks for a report on live orders. The app saves the request,
returns HTTP 202 and lets a separate worker query the same PostgreSQL
primary. The customer can close the tab and check the report later.

**Already clicked Start report?** Skip setup. As the same user, leave the
box unchecked and click **Check report**. The November example calls
`await orderReport("next-november", "2026-11").confirm()`. Keep your
original ID and month. This reads the saved request without starting a job.

If your package viewer cuts this section short, [continue on GitHub](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#add-a-background-worker-to-nextjs).
For the version you installed, open `README.md` inside the
`@primitivesystemsdev/first-worker` package. For a saved report, keep the original worker.

For a new worker, open the Next.js 16 TypeScript package that serves the
signed-in report page. If both `apps/app` and `apps/api` use Next.js, either
can pass the check. Choose the one that will serve the report button.
Use either `app/` or `src/app/`. Stop if both exist. Check where
the route fits before creating files. npm may download the tool.
The planner reads names without loading app code or writing files.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --plan-next-report
```

- `PLAN_REPORTS` suggests `/reports` and its children.
- `PLAN_API_REPORTS` keeps the existing reports page. Use `/api/reports`.
- On `REFUSED_*` (exit 2), stop and inspect the conflict.

**Planning with a coding agent?** Use this form in place of the command
above. Keep both flags in this order. `--json` alone runs the CSV exercise.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --plan-next-report --json
```

Read one JSON object on stdout and check the exit code. Require
`schemaVersion: 1`, `stop: true` and `setupAuthorized: false`.

| Exit | What the agent sees | What to do |
| --- | --- | --- |
| 2 | `ok: false`, a `REFUSED_*` code and `workerStatus: "unknown"` | Read `message`. Stop and inspect the layout. |
| 0 | `ok: true`, `workerStatus: "existing"` | Keep the original worker and database. Skip setup. |
| 0 | `ok: true`, `workerStatus: "missing"` | Show the proposed `route`, `panel`, `client`, `access` and `review` checks. Wait for approval. |

Stop on any other result, missing output or mismatch. The planner does
not read application code. Check rewrites, middleware, ownership and
existing callers yourself. If a request may already have been saved,
check it on the original route. Keep any existing worker.

**Is the page inside a route group?** Leave `app/(team)/reports/page.tsx`
in place. The group goes directly under `app/` or `src/app/`. Your page can
sit beside one calculation like `[id]/report.mts`. Keep one ordinary module
there. A second file or a route file stops the plan. The planner reads
names only and the example uses its own query. Expect `PLAN_API_REPORTS` for a new
worker and check that all of `/api/reports` is free. The group's layout
doesn't protect this endpoint. Check the session and report access on
every request.

Only after approval for a new worker, run this from the same package
to generate templates fitted to those paths.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --init --postgres --nextjs --fit-app
```

This checks the layout again and creates only `postgres-worker/`. A refusal
writes nothing. Stop on any error. Review the files, then test the handler offline.

```sh
node --test postgres-worker/server/route.test.mjs
```

Expect two tests with simulated storage. No route is active yet.
For example, with `src/app/reports/page.tsx`, the output maps the templates
in `postgres-worker/nextjs/` to these destinations.

| Template | Destination |
| --- | --- |
| `route.ts.template` | `src/app/api/reports/[[...path]]/route.ts` |
| `client.ts.template` | `src/lib/order-report.ts` |
| `NovemberReport.tsx.template` | `src/app/NovemberReport.tsx` |

[Connect report access](https://github.com/primitivesystemsdev/examples/blob/main/examples/next-postgres/README.md#connect-report-access)
at the printed path (`src/lib/report-access.ts` here). Copy the reviewed
templates to the printed destinations only if free. Keep `postgres-worker/`
at the package root. **Skip the manual steps below.** The fitted imports and
`reportPath` already match.

### Manual Next.js templates

First Worker 0.70.0 supports `--plan-next-report` and manual setup.
For a new worker without `--fit-app`, use this command instead.
Skip it after setup or a refusal.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.70.0 --init --postgres --nextjs
```

The command creates only `postgres-worker/`. It leaves an existing directory
alone. Review the files, then run the same offline route test above.
Keep `postgres-worker/` at the app root.
For `PLAN_API_REPORTS`, follow **Keep an existing reports page** in the generated
`postgres-worker/server/route.md`. Stop if the client lacks `reportPath`.
With **`src/app/`**, put all `app/` and `lib/` destinations below under `src/`.
Never create a root `app/` that would hide the existing pages. Use the printed
imports as shown. For manual edits, apply any
`/api/reports` changes first, then add one extra `../` only to the route's worker import.

Check for conflicts before copying anything.
Set up `lib/report-access.ts` with your session, permission check, trusted
origin and PostgreSQL pool. The server must authorize every request.

| Inactive file in `postgres-worker/nextjs/` | Default destination |
| --- | --- |
| `route.ts.template` | `app/reports/[[...path]]/route.ts` |
| `client.ts.template` | `lib/order-report.ts` |
| `NovemberReport.tsx.template` | `app/NovemberReport.tsx` |

[Connect the route and try losing the reply](https://github.com/primitivesystemsdev/examples/blob/93c70f3c24f0bb8764a9539583c90495bbe857b2/examples/next-postgres/README.md#add-one-app-router-route).
Use the templates above and skip the guide’s generator. Load all ten orders
from `postgres-worker/server/demo-orders.sql` in a disposable database.
Five belong to `demo-alice` in November. Save one report in the app, leave
the page and confirm it before running the worker. Check again afterward.
Expect **5 checked, 2 to review**.

## Run a background job in TanStack Start

A customer asks for a November report. They close the tab before the receipt
comes back. The app can check the same request when they return.

**Already started?** Skip setup and submission. As the same signed-in user,
confirm the original ID and month on the original path. The default is
`POST /reports/requests/confirm`. This only reads. Call `confirm()` again
with the same saved ID and month to check progress. The optional JSON
link checks only the ID on the configured route.
[Recover the November sample](https://github.com/primitivesystemsdev/examples/blob/434d7bb7edd0ef25741d537d9eb3cb97ff7ca2af/examples/tanstack-postgres/README.md#lose-the-reply-on-purpose).

For a new worker, start at the root of a TanStack Start React app using
Node 24.24+ on 24.x, npm 11 and file routes in `src/routes/`. Check that
`postgres-worker/` and your chosen routes are free. The default is `/reports`. If your app has a
reports page and the client template exports `reportPath`, use `/api/reports`
instead. See **Keep an existing reports page** in the generated
`postgres-worker/server/route.md` before copying the templates.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --init --postgres --tanstack
```

This creates the [PostgreSQL worker](#start-a-postgresql-worker) and two
inactive templates. It leaves your app files alone. Review the generated
files, then check the request handler without connecting to a database.

```sh
node --test postgres-worker/server/route.test.mjs
```

| Template in `postgres-worker/tanstack/` | Default destination |
| --- | --- |
| `route.ts.template` | `src/routes/reports.$.ts` |
| `client.ts.template` | `src/lib/order-report.ts` |

Keep the worker at the app root. Stop on a file conflict. Before you put
the templates in place, connect your session, report permissions, trusted
origin and PostgreSQL pool in `src/lib/report-access.server.ts`.
[Follow the guide from the access file onward](https://github.com/primitivesystemsdev/examples/blob/434d7bb7edd0ef25741d537d9eb3cb97ff7ca2af/examples/tanstack-postgres/README.md#add-one-server-route).
Skip its generator. The guide covers a separate worker process,
a disposable database and a longer job for a frozen month.

## Start a PostgreSQL worker

Your app already uses PostgreSQL. A month-end report takes longer than
the HTTP request can stay open, and the worker needs to read private orders.
If an existing queue meets your deadline, keep it.

Try this in a private folder with no `postgres-worker/` directory. The first
command writes the example. It won't install `pg` or connect to a database.
Review the generated files before running the route tests.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --init --postgres
```

```sh
node --test postgres-worker/server/route.test.mjs
```

Both route tests run offline. To try the full report, open
`postgres-worker/server/README.md`. The files are already in place. Use the
shell block under **From the ZIP** to install the driver, then follow
**Set up the local database** with a disposable local PostgreSQL 17 database.
Save November’s request and confirm it before pickup. Expect two exceptions
among five orders.

**Want to run the worker on a schedule?** All three PostgreSQL starters
include `postgres-worker/server/SERVICE.md`. Follow its dedicated pool
instructions first. For the demo, stop at a confirmed `pending` request.
In a second terminal at the project root, check that the pool points to
the same disposable database. Run this in place of `node demo.mjs work`.

```sh
node postgres-worker/server/service.mjs --once
```

The worker tries to claim one eligible report and closes its pool.
Both `idle` and `succeeded` exit with status 0. Check your original request
with `node demo.mjs confirm` in the first terminal, even after an error.
For continuous polling, follow **Check pickup with sample orders** in
`SERVICE.md` instead.

If your report can take more than five minutes, try a fresh queue with
a closed month. After confirmation says `pending`, use
`node demo.mjs work-closed-month` in place of `node demo.mjs work`.
Read the saved result with `node demo.mjs status`. This mode reads
1,000 orders at a time and renews the claim for up to 30 minutes total.
Use it only when orders, charges and refunds are frozen for the month.
Each page can see a different snapshot.

If the reply goes missing, check the original database with
`node demo.mjs confirm` from `postgres-worker/server/` before running
anything else. Keep the saved ID and month. Stop on a mismatch.

For a web app, [return 202 from a Next.js route](https://github.com/primitivesystemsdev/examples/blob/main/examples/next-postgres/README.md#add-one-app-router-route)
and [run a separate process](https://github.com/primitivesystemsdev/examples/blob/main/examples/postgres-service/README.md#connect-the-worker).
Both processes must reach the same primary. Keep authorization in your app.

## Export 200 rows offline

What happens if a worker saves your CSV, crashes and picks up the same request again?
This runs two worker threads in succession against one temporary SQLite file.
It uses the same 200 synthetic rows as the free sample. It can’t tell you what happened to a hosted request.

With permission to download the package, use Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11.
Run this in an empty private folder.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 --local-sample
```

The first worker exits with 42 after saving the CSV. The second exits with 0.
Look for `"hosted":false`, `"writes":1` and `"bytes":1593`. The temporary database is removed.
The command makes no job requests. If npm already has this version cached, add `--offline` after `npx`.

To keep the CSV on macOS or Linux, get approval to save a file, then append
`--save-csv local-200.csv` to the command above. Choose a new filename on a filesystem
with hard links. Wait for exit code 0. The last line is `200,2000`.
Keep this file separate from any hosted result.

### Try your function on the 200 totals

The sample saved 200 rows. How many totals exceed 1,000? Use the CSV you kept above. For a saved terminal export, see [which receipt to use](#which-sample-did-i-save). Keep any pending job in its original folder and check it before starting another.

Use Bash or Zsh in a private folder with the saved CSV and the package cached. This checks every row before printing the array. Pick a new filename for the input. Leave any existing files in place.

```sh
(
  set -C
  npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 --sample-totals local-200.csv > totals.json
)
```

Continue only after exit 0 and `200 sample rows match`. If a redirect failed or the command stopped, leave that output alone. On success, `totals.json` contains 200 numbers from 10 to 2000.

Save this as a new `report.mts` next to the JSON file.

```ts
export function summarize(totals: number[]) {
  const large = totals.filter(n => n > 1000);
  return { count: large.length, total: large.reduce((sum, n) => sum + n, 0) };
}
```

Review the code first. With permission to run it locally, try the saved array in a temporary worker.

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 --try-function './report.mts#summarize' --run-trusted < totals.json
```

Expect `"result":{"count":100,"total":150500}`. The worker discards the trial. To keep an answer, [save a new job](#keep-a-result-from-your-own-function) with the same file and array. No upload or account is needed.

#### Which sample did I save?

- **Local CSV** · Use the CSV alone. The summary from `--local-sample` isn’t a hosted receipt.
- **Terminal CSV and receipt** · For a completed free sample, use `--sample-totals report.csv receipt.json` with the original files. This checks the receipt fields and rows locally.
- **Only the terminal receipt** · Use `--sample-from-receipt receipt.json` for the fixed synthetic values. This checks receipt fields, never the missing CSV. A matching file doesn’t prove who produced it.
- **Browser download** · Use the default 200-row CSV alone. [Check the browser evidence separately](https://github.com/primitivesystemsdev/examples/blob/main/docs/hosted-export.md#check-a-browser-download-after-expiry).

If the original run is uncertain, [check that request](https://github.com/primitivesystemsdev/examples/blob/main/docs/hosted-export.md#keep-the-csv-or-recover-a-lost-reply). Don’t launch another run to recover a download.

### Keep a result from your own function

The 200 rows are fixed. The sample leaves no request to resume or stage.
If you already tried saving your own job, [check the original ID](#did-my-request-save) instead.

For a **new** job on private persistent disk, start in your app package with
no `first-job/`. Use your pure export in place of `./report.mts#buildReport`
in both commands and put one small synthetic JSON input in `sample.json`.
[No function yet? Try the editable invoice report](#run-your-first-typescript-job).

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 --try-function './report.mts#buildReport' < sample.json
```

Look for `"mode":"review"`. This checks the input and hashes the entry without
running your code. Stop on any error, including a missing npm cache entry.
Only create `first-job/` once you approve this setup.

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 --init --from './report.mts#buildReport'
```

Check that `spec` in `first-job/job.json` names your export and `sha256` matches
the review’s `entrySha256`. Review the code and its imports before running them.
[Save and check `report-1`](#check-the-module-and-save-one-report) with that same
input. Stop at `result-checked`. No hosted trial is needed.

## Without a persistent host

To prepare your own code, [stage a finished calculation](#take-a-finished-calculation-to-a-serverless-app)
on your machine first.

**Already tried `--run-free-sample`?** Let the original process finish cleanup.
Keep any JSON receipt and [check that attempt](https://github.com/primitivesystemsdev/examples/blob/main/docs/hosted-export.md#recover-a-command-line-or-api-request).
A new launch can create a second job. The receipt can’t reopen the CSV after cleanup.

**First time?** The free sample runs a fixed export of 200 synthetic rows on
shared capacity. It needs network access and never uploads or runs your code.
Only `--run-free-sample` sends a job from this CLI. Get approval for one launch.

Decide before launching whether to keep the CSV. With permission to save
a file, append `--save-csv report.csv` to that same command. Use a new filename
in an empty private directory on macOS or Linux with local hard links.
The CLI leaves existing files alone.

[Review the local check and the hosted command](https://github.com/primitivesystemsdev/examples/blob/main/docs/hosted-export.md#try-the-export-without-cloning-the-repo).
Allow a few minutes. Progress goes to stderr in a terminal. The client requests
trial deletion and confirms token revocation before printing the JSON receipt
on stdout. If you requested a CSV, the save happens next. Wait for exit code 0
and the save confirmation on stderr before opening it.

If cleanup hits a rate limit, keep the full error from stderr. A failed
status check can show HTTP 503 followed by HTTP 429 during cleanup. If
the client says it verified one write and all 200 rows, it checked the
CSV in memory. That message alone does not confirm a saved file.

[How to choose a worker](https://github.com/primitivesystemsdev/examples/blob/main/docs/first-worker.md)

## Where should a 90-second report run?

Your request times out after 10 seconds, and the user should still get the
report after closing the tab. Save the request and its owner before replying.
A separate worker finishes the report. Start with an app and worker that share a private,
persistent disk and have no queue yet.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --where --demo
```

Look for `"path":"local_worker"`. The JSON also has a `reason`, a `nextCheck`
to try and a `guide` link. To see it work,
[save a forecast and read it after the process exits](#return-202-for-your-own-function).

**No shared disk?** Try a standalone TypeScript stock forecast with a small
synthetic input. If you've already saved a job or lost a reply, check the
original request first. This command only explains the choice.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --where --demo forecast
```

Expect `"path":"compare_hosted"`. Compare a hosted job with a worker
that polls your database. First, [check the forecast locally](#forecast-stock-for-a-serverless-app).
Look for 623 stockouts in 10,000 simulated months and a match with the saved
answer. You can stop there. No account or upload is needed.

If the report reads private orders from PostgreSQL, try the same check
with these answers. The app and worker can't share a disk.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --where <<'JSON'
{"existingQueueMeetsDeadline":false,"mayRunInRequest":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"other","jobSize":"small","data":"sensitive"}
JSON
```

Expect `"path":"database_queue"`. Both processes need the same primary.
For a query on your own tables, [use `--report`](#bring-your-own-postgresql-query).
For the sample orders table, [try the monthly report](#start-a-postgresql-worker).

Keep an existing queue if it meets the deadline. Set `mayRunInRequest` to
`true` only if the work fits the request budget and can stop with the request.
Use `mayRunInBrowser` only if the code and data are safe to share with the
user and the job can stop when the tab closes.

**Which facts should I send?** Print the JSON Schema for the seven answers.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --where --schema
```

Pass one object from `examples` to `--where` at a time. The first gives
`existing_queue`, the second `compare_hosted`. Only `existingQueueMeetsDeadline`
changes. For your app, check each fact first. Leave out code and job data.

Keep all seven keys, once each, in a single
UTF-8 JSON object of up to 4096 bytes with no BOM.

- **`standalone_typescript`** means JSON in and JSON out, with no network calls,
  files, native dependencies or side effects. Otherwise use `other`.
- **`small`** means input up to 256 KiB including its wrapper, a result up to
  64 KiB and comfortably under an hour per attempt. Otherwise use `large`, or
  `unknown` if you haven't measured.
- **`data`** covers both input and result. Use `sensitive` if either is, or
  `unknown` if you aren't sure. In the second example, both lead to
  `database_queue`. Save the request and its owner in your own database.

Use only these seven answers. Leave out code and customer data. npm may download the CLI.
The check itself runs offline. It doesn't inspect your project, save your
answers or submit a job, so the suggestion is only as good as your answers.
You can also [change the answers in a browser](https://primitivesystemsdev.github.io/examples/where/#report).

## Try a local worker in Pi

**Already used `/first-job` or `/first-export`?** Skip setup. In the original
project, with the extension version that created the folder,
[check the saved job](https://github.com/primitivesystemsdev/examples/blob/main/examples/pi-first-export/README.md#check-the-save-after-reopening-pi).
For a CSV, stop the app and workers and keep the original SQLite files
together. [Check the November export](https://github.com/primitivesystemsdev/examples/blob/main/examples/pi-first-export/README.md#check-an-interrupted-csv-export)
in the original `first-export/` folder. Stop on any error or uncertain
restore. Never request another export to check the first one.

[Watch the invoice trial](https://primitivesystemsdev.github.io/examples/skills/pi-first-worker-0851.mp4) or [read the steps](https://github.com/primitivesystemsdev/examples/blob/main/examples/pi-first-export/README.md). The 24-second replay uses 0.85.1 with scripted prompts and approvals.

These steps use First Worker 0.104.0, the npm build of Pi 1.11.0 and npm 11.
Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. Use Bash or Zsh. Get permission to
download the package. Stop on any error, including a missing version.

For a fresh trial, start outside any existing project. Save the printed
path so you can check the same request later. Stop if the folder exists.

```sh
mkdir -m 700 pi-worker-trial &&
cd ./pi-worker-trial &&
printf '%s\n' 'export const total = (cents: number[]) => cents.reduce((a, b) => a + b, 0)' > invoice.mts &&
printf '%s\n' '[50,75,125]' > sample.json &&
pwd -P
```

Already have a function? Skip that block. For `/first-job` on macOS or Linux,
use a trusted project folder you own that only you can write to. A plain `mkdir`
with `umask 002` can leave it group-writable.

```sh
npm_config_ignore_scripts=true pi install --local npm:@primitivesystemsdev/first-worker@0.104.0 &&
pi list
```

Check the list for 0.104.0. Pi writes `.pi/settings.json` and installs into
`.pi/npm`. This is separate from installing First Worker in your app with npm.
Install scripts are off, but the extension runs with your permissions once
Pi loads it. Before starting Pi, review `examples/pi-first-export/index.js`
and `skills/` in the installed package.

If you follow one of the six installed skills, choose `worker_install=pi`
in each lookup block from this project root. That selects the copy in
`.pi/npm`. Keep `worker_install=app` for an app dependency. Stop if you're
unsure which copy you reviewed or the version doesn't match.

Load either the npm package or the Git extension, never both. If your Pi
settings list a package without a version, review the new release before updating.

Start Pi in this project and review any trust prompt. Select commands from the
slash menu with no arguments. If they're missing, quit. Don't send a message.
Mistyped commands and other text can reach a model.

1. **Rehearse with `/first-export`.** Check the destination before confirming.
   It creates `first-export/`, runs a synthetic CSV export and retries it.
   Expect 100,000 rows and the same SHA-256 on retry. The command checks
   the November request only. It leaves other exports in the queue.
2. **Use `/first-job` only after review.** Read your function, its imports and
   a small synthetic `sample.json` first. For the trial above, enter
   `./invoice.mts#total` without quotes at the function prompt. Pi saves
   `report-1` in `first-job/` without running your function. Select
   **`/check-first-job`** to compare the saved input with `sample.json`.
   Exit Pi before pickup. [Finish the saved request](https://github.com/primitivesystemsdev/examples/blob/main/examples/pi-first-export/README.md#check-the-save-after-reopening-pi)
   only if pending. Expect `250` cents.

Cancel either prompt to create nothing. Both commands refuse an existing
destination folder. Inputs and results stay in SQLite inside these folders.
Keep them private and out of Git.

To remove the extension, run this in the same project. Keep both worker
folders while you need their requests or results.

```sh
pi remove --local npm:@primitivesystemsdev/first-worker@0.104.0
```

## Choose a worker with MCP

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. If your client uses
`mcpServers`, add this entry alongside your other servers. Review the command
before enabling it. npm downloads First Worker on first use.

```json
{
  "mcpServers": {
    "worker-planner": {
      "command": "npx",
      "args": ["--workspaces=false", "--ignore-scripts", "--yes", "@primitivesystemsdev/first-worker@0.104.0", "--mcp"]
    }
  }
}
```

With First Worker 0.104.0 the client starts Worker Planner 1.13.0 over stdio.
The planner runs locally, reads no project files and starts no jobs. Your
client may send tool inputs and replies to its model. Use only synthetic
facts and timings.

**Did a report save before the tab closed?** In a connected client, open
`primitive-worker://guides/recover.md` and check the original request in
your app. The guide can't see the queue. Don't submit the job again just
to find out what happened.

**Choosing your first worker?** Open one guide in the resource picker.

| Task | Resource URI |
| --- | --- |
| Check a fee calculation before you start a worker | `primitive-worker://guides/node.md` |
| Save a request before connecting FastAPI | `primitive-worker://guides/python.md` |
| Keep a Next.js page and plan a PostgreSQL report | `primitive-worker://guides/next.md` |
| Check TypeScript input before considering a hosted run | `primitive-worker://guides/hosted.md` |

Clients can use `resources/list` and `resources/read`. The five guides are
bundled Markdown. Reading one works offline after installation. Attaching
it to a chat may send the text to your model provider. If your client only
shows tools, [open the guides in a browser](https://primitivesystemsdev.github.io/examples/llms.txt).

For a PDF, decide what a retry should show. If a customer approved the amounts,
[keep the original revision](https://github.com/primitivesystemsdev/examples/blob/main/examples/statement-pdf/shared/README.md)
and check access again before download. Read live rows if later edits should appear.

For a report that must survive a closed tab, try `choose_worker_placement`
with these arguments.

```json
{
  "mayRunInRequest": false, "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false, "sharedPrivateDisk": true,
  "calculation": "other", "jobSize": "large", "data": "sensitive"
}
```

Expect `local_worker` for this private, persistent disk. To see what happens
when two reports arrive together, call `compare_worker_counts` with

```json
{
  "source": "timings", "deadlineMs": 4000, "maxWorkers": 2,
  "jobs": [{"arrivalMs": 0, "runMs": 4000}, {"arrivalMs": 0, "runMs": 4000}]
}
```

One worker misses the second deadline. Two meet both in this model.
To try an actual calculation, [test your own function](#try-your-function-before-choosing-a-queue)
with a synthetic input and permission to run it.

### Check an existing TypeScript function

**Was a job already submitted?** Stop and check the original request in
the app as its owner. Keep IDs, code and sample files out of chat.

For a new report, check `choose_worker_placement` in MCP’s `tools/list`
under `inputSchema.properties.exampleFor.enum`, or check `exampleFor` on
`primitive_choose_worker` in OpenCode. If `typescript_function` is missing
(as in Worker Planner 1.8.0), omit `exampleFor` and send just the seven
facts. Leave out `includeExample`.

```json
{
  "mayRunInRequest": false, "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false, "sharedPrivateDisk": false,
  "calculation": "standalone_typescript", "jobSize": "small",
  "data": "non_sensitive", "exampleFor": "typescript_function"
}
```

Expect `compare_hosted`. Can both processes use the same private directory
on persistent local disk? Change only `sharedPrivateDisk` to `true` and
expect `local_worker`. Keep your answers accurate. Older versions may
omit the checklist on one machine.

Read `example.existingJob` first. The commands in the checklist pin
First Worker 0.82.1. Ask before downloading or using the CLI.

- For `local_worker`, use `--check-input < sample.json`. If the checklist
  shows `--check-stage-input` here, as in Worker Planner 1.10.1 and the
  First Worker 0.88.0 OpenCode plugin, replace just that flag with
  `--check-input`. Staging rejects valid local values such as
  `{"fromMs":1800000000000}`.
- For `compare_hosted`, [check the hosted input limits](#will-the-hosted-trial-accept-this-sample)
  with `--check-stage-input`. Stop if the sample fails.

After the relevant check passes, [inspect the entry](#try-your-function-before-choosing-a-queue).
Neither step loads the function. Review its imports and get separate
approval before executing it in a writable development checkout. The
temporary job leaves no saved receipt. For a serverless app, keep the owner,
request ID and input in durable storage before returning 202.

### Preview setup for your first saved TypeScript job

**Already saved a report, or unsure?** Skip setup. Check the original report and stop.

If you have no queue and want a local worker, check for `typescript_setup`
under `exampleFor` in MCP’s `tools/list` or OpenCode’s
`primitive_choose_worker`. If it’s missing, [follow the manual steps](#create-the-worker).
Use the facts below only if they fit. Leave out real paths, code and data.
In OpenCode, change the tool name to `primitive_choose_worker`.

```text
Call choose_worker_placement once. Show me how to set up my first saved TypeScript job. Don’t run commands or change files.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":true,"calculation":"standalone_typescript","jobSize":"small","data":"non_sensitive","exampleFor":"typescript_setup"}
```

Expect `local_worker` with `typescriptSetup` in place of `example`. Read `existingJob`
first. The example uses `./src/report.mts#buildReport` and pins the CLI to
0.100.0 for the plan, setup and check. Keep those commands together.
Approve saving the plan and creating the worker separately. The offline check compares
all 12 generated files with the saved plan. Stop there, before loading or running your
code. The tool only returns steps. It runs no app code and starts no worker.

### Check a Python function before wiring FastAPI

**Already started a local trial or lost the reply?** Skip setup. For a
ZIP trial, [check the original extracted folder](https://github.com/primitivesystemsdev/examples/blob/ac1ce79f401b0971e35b54628e790f27b541ac34/python/own_calculation/ZIP.md#already-started-or-lost-the-reply)
and stop. For a checkout trial, with
permission to read the original files, run only the
[read-only receipt check](https://github.com/primitivesystemsdev/examples/blob/391651f94d10e6e6c76139b3627a1148d4b6e249/python/own_calculation/README.md#check-the-receipt)
(`example.confirm`) with the same module, case and trial folder. It never
imports your calculation. If it can’t confirm the result, keep the folder
and stop. Never rerun a trial to check. For a report saved in your app,
check its original URL as the same owner instead.

**New trial?** Preview the steps without running Python or reading your module.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.104.0 --where --demo python
```

Look for `local_worker`. Read `nextCheck` from the beginning. With approval,
[verify and extract the source ZIP](https://github.com/primitivesystemsdev/examples/blob/ac1ce79f401b0971e35b54628e790f27b541ac34/python/own_calculation/README.md#start-with-the-source-zip)
in a fresh private folder. Follow the included README through all eight tests.
The sample answer is 3 cartons with 11 empty slots.

For your own function, pick a synthetic input with a known answer for your
synchronous `calculate(batch)`. If both processes share a private,
persistent disk and these facts fit, ask MCP’s
`choose_worker_placement` or OpenCode’s `primitive_choose_worker` to
show the steps without running them. Keep paths, code and input out of
chat. If the tool doesn’t list `python_function` under `exampleFor`,
omit that field and use the [Python guide](https://github.com/primitivesystemsdev/examples/blob/ac1ce79f401b0971e35b54628e790f27b541ac34/python/own_calculation/README.md#start-with-the-source-zip).

```json
{
  "mayRunInRequest": false, "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false, "sharedPrivateDisk": true,
  "calculation": "other", "jobSize": "small", "data": "non_sensitive",
  "exampleFor": "python_function"
}
```

Expect `local_worker`. Read `example.existingJob` first. Ask before any
downloads, installs or file reads. Review the module and its imports,
then get separate approval to run it. The trial uses temporary SQLite
and simulated sign-in. Check the answer and stop before changing the app.

### Plan a FastAPI export or a NiceGUI invoice match

**Was the request already saved?** Check the original request in the app
before trying either example. Use the same account and database. Keep the
request ID and the actual data out of chat.

For a new FastAPI export, the app and worker share PostgreSQL. The CSV
won’t fit in a small response and must survive closing the tab. Ask your
client to call `choose_worker_placement` over MCP or `primitive_choose_worker`
in OpenCode and show the steps without running them.

```json
{
  "mayRunInRequest": false, "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false, "sharedPrivateDisk": false,
  "calculation": "other", "jobSize": "large", "data": "sensitive",
  "exampleFor": "fastapi_csv"
}
```

Expect `database_queue`. The
[FastAPI test](https://github.com/primitivesystemsdev/examples/blob/5271473f691507f1d05b9ce0a156b50e9afcb824/python/postgres_reports/readings/RAILWAY.md#check-pickup-locally)
checks a separate worker on a disposable PostgreSQL database. It verifies
all 1,001 rows, expires the export and checks that the receipt remains.

**Using a single machine with private, persistent storage?** For the
[small NiceGUI example](https://github.com/primitivesystemsdev/examples/releases/tag/nicegui-invoice-69663cf1),
set `sharedPrivateDisk` to `true`, `jobSize` to `"small"`, `data` to
`"non_sensitive"` for the sample and `exampleFor` to `"nicegui_invoice"`.
Expect `local_worker`. Even though both accounts use the same request ID,
one should get two invoices and the other three.

Both examples use synthetic data. Review the steps before approving any
downloads or commands. If your client doesn’t list these `exampleFor`
values, use the linked guide directly.

### Recover a Fastify build report or check a saved count

**Already pressed Save?** Check the original request in the signed-in app.
Skip setup. Keep the original input, owner and queue. Never paste the
request ID, filenames or bill details into a chat.

For a **new** synthetic trial, check that your client lists
`fastify_approved` under `exampleFor`. Ask it to call `choose_worker_placement`
over MCP or `primitive_choose_worker` in OpenCode once and show the steps
without running them. Leave out `includeExample`.

```json
{
  "mayRunInRequest": false, "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false, "sharedPrivateDisk": true,
  "calculation": "standalone_typescript", "jobSize": "small",
  "data": "non_sensitive", "exampleFor": "fastify_approved"
}
```

Expect `local_worker`. The [Fastify trial](https://github.com/primitivesystemsdev/examples/releases/tag/approved-build-ee2c25ce)
drops the reply on purpose. Match the original build in the original folder
with `node approved.mjs check`. The final report shows 800 bytes of growth.

**Want to count unpaid bills instead?** For MCP with `postgres_bills`
available, change three fields in the same request. Set `sharedPrivateDisk`
to `false`, `calculation` to `"other"` and `exampleFor` to `"postgres_bills"`.
Expect `database_queue`. The [local PGlite trial](https://github.com/primitivesystemsdev/examples/releases/tag/saved-bills-8430bb14)
shows why the saved count stays at two after the live count drops to one.
A real app and worker would share a PostgreSQL primary.

If your client lacks either option, follow the corresponding download
guide directly. Ask before installing, saving or starting a worker.

### Rehearse a Lambda forecast

**Already clicked Start?** In the original signed-in app, use only
`GET /reports/{id}` with the original ID. Never POST again to check.
On `409 unknown`, stop and have the operator reconcile the original run.
Keep IDs and report data out of both tools and chat.

For a **new** drill, find `choose_worker_placement` in MCP’s `tools/list`
and check `inputSchema.properties.exampleFor.enum` for `lambda_forecast`.
In OpenCode, check `exampleFor` on `primitive_choose_worker` instead.
If absent, skip the call and use the [Lambda ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/lambda-forecast-f91d82dc)
directly. Otherwise ask one tool to show steps only. Omit `includeExample`.

```json
{
  "mayRunInRequest": false, "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false, "sharedPrivateDisk": false,
  "calculation": "standalone_typescript", "jobSize": "small",
  "data": "non_sensitive", "exampleFor": "lambda_forecast"
}
```

Expect `compare_hosted` with an `example`. Read `example.existingJob` first.
If your existing queue meets the deadline, keep it and skip this drill.
Ask before downloading, installing or running anything. Verify the ZIP’s
SHA-256 and follow its root README. The offline tests drop a `202` and
recover 379 stockouts in 1,000 years by GET. They deploy nothing and need
no AWS account or Primitive key.

### Plan a SvelteKit latency report

**Already tried saving or approving?** Skip setup. Reopen the original
report as the same user and choose **Check result**. Don’t submit again.

For a new report, check your connected server’s `tools/list` response.
Under `choose_worker_placement`, look for `sveltekit_latency` in
`inputSchema.properties.exampleFor.enum`. If it’s missing, skip the call
and use the ZIP below. Otherwise try this prompt. Omit `includeExample`.

```text
Call choose_worker_placement once. Show me how to recover a lost reply first. Don’t run commands or change files.
{"mayRunInRequest":false,"existingQueueMeetsDeadline":false,"mayRunInBrowser":false,"sharedPrivateDisk":false,"calculation":"standalone_typescript","jobSize":"small","data":"non_sensitive","exampleFor":"sveltekit_latency"}
```

Expect `compare_hosted` and a `svelteReport` plan. The npm package doesn’t
include the rehearsal. With permission, [download `sveltekit-hosted-report.zip` and verify its SHA-256](https://github.com/primitivesystemsdev/examples/releases/tag/sveltekit-report-68c5daa4).
Extract it into a fresh folder and follow `START.md`. The simulation needs
no key. Expect `pending`, then 20 requests, p95 260 ms and two over budget.

If the app and worker share a private persistent disk, set `sharedPrivateDisk`
to `true` instead. Expect `local_worker` and [a page you can reopen after a restart](https://github.com/primitivesystemsdev/examples/blob/main/examples/own-function/sv/README.md#start-a-new-app-with-a-report-page).

### Plan a monthly orders report

**Already tried saving?** Skip planning and setup. In the original app and
account, [check the saved request](#add-a-background-worker-to-nextjs) with
the same ID and month. Keep them out of chat.

For a new Next.js 16 TypeScript report on live PostgreSQL rows, call either
`choose_worker_placement` over MCP or `primitive_choose_worker` in OpenCode
once with these sample facts. Omit `includeExample`, even if false.

```json
{
  "mayRunInRequest": false, "existingQueueMeetsDeadline": false,
  "mayRunInBrowser": false, "sharedPrivateDisk": false,
  "calculation": "other", "jobSize": "unknown", "data": "sensitive",
  "exampleFor": "nextjs_monthly"
}
```

Expect `database_queue`. Choose the app package that serves the signed-in
page. Two apps can both return valid plans. Ask before downloading or
running either check.

**JSON plan.** With First Worker 0.104.0, use `nextReport.plan` over MCP
or `example.planJson.run` in OpenCode. Both return this read-only check.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --plan-next-report --json
```

Read one JSON object on stdout and check the exit code. Require
`schemaVersion: 1`, `stop: true` and `setupAuthorized: false`.
Stop on errors, refusals, missing fields or any mismatch.

- **Existing worker.** Exit 0 can mean `REVIEW_EXISTING_WORKER`. Keep
  the worker, route and database. Skip setup.
- **Missing worker.** Only on exit 0 with `ok: true`, `workerStatus:
  "missing"` and `REVIEW_BEFORE_SETUP`, [review the proposed route](#add-a-background-worker-to-nextjs)
  and access checks. Ask separately before creating any files.

For example, if the app has `app/(dashboard)/reports/page.tsx` and
`app/(marketing)/feed.xml/route.ts`, expect `PLAN_API_REPORTS`.
The page stays at `/reports` and the export uses `/api/reports`.

**Prefer text?** In OpenCode, use `example.plan` instead. Stop on errors
or unfamiliar output. Keep the current worker if the Worker line says
`found`. Never run `example.missing.setup` from either plan alone.

## Choose a worker in OpenCode

Your export takes 90 seconds and the request times out in 10. Does it need
a queue? The optional [OpenCode V2 plugin](https://opencode.ai/docs/plugins/)
can help you decide before you write a worker.

Review `opencode/job-input/index.js` in the [0.104.0 package](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.104.0?activeTab=code)
before installing it in a trusted project. In the project's
`opencode.json`, add this source to `plugins`. Keep unrelated settings.
If you already use the Git source or a local copy, replace it so there's
only one copy of `primitive-job-input`.

```json
{
  "plugins": ["@primitivesystemsdev/first-worker@0.104.0"]
}
```

OpenCode downloads the package. Open the project, check `opencode plugin list`
for `primitive-job-input` at 0.104.0, then try this prompt.

```text
Call primitive_choose_worker once with these facts.
{
  "existingQueueMeetsDeadline": false,
  "mayRunInRequest": false,
  "mayRunInBrowser": false,
  "sharedPrivateDisk": true,
  "calculation": "other",
  "jobSize": "unknown",
  "data": "sensitive"
}
Show the JSON and stop. Don't open files, run commands or start a job.
```

Expect `local_worker`. Both processes can write to the same private,
persistent disk on one machine. Change only `existingQueueMeetsDeadline`
to `true` and expect `existing_queue`. Keep that queue.

For a [monthly Next.js report](#plan-a-monthly-orders-report) or a
[Lambda forecast](#rehearse-a-lambda-forecast), use the dedicated call
above instead of the generic examples below.

**No shared disk?** In the original prompt, set `sharedPrivateDisk` to
`false` and add `"includeExample": true,` just after the opening brace.
Expect `database_queue`. If you already sent the request, skip setup and
check the original ID and input in the original database.

**Do you need your own query?** For the sample alone, skip both setup
commands below and use the [bundled bills trial](#bring-your-own-postgresql-query).
For `example.customQuery`, review the guide and provide your own `bills.mts`
in a new private folder. With permission, run `example.customQuery.setup` there.
Review the copied code before `example.customQuery.check`. The check
loads your module and prints the queue schema. Stop there before connecting
a database. Skip the monthly setup below.

**Want the monthly orders sample?** Read `example.before` first. With
permission, run `example.setup` in an empty private folder. Both setup
commands use the 0.61.5 CLI, which npm can download. Review the files
and run `example.test` there. Two tests check how the routes reject missing
owners, wrong methods, unknown paths and bad input. They leave the queue
untouched. To save and finish a real test job, [try one report on local
PostgreSQL](https://github.com/primitivesystemsdev/examples/blob/aaf89829689c6b8a8d23f7aaa6992e5ea81f04ca/examples/postgres-service/LOCAL.md) in a fresh folder.

To see a working forecast, add `"includeExample": true,` after the opening
brace in that prompt. A `local_worker` or `compare_hosted` answer includes
commands to run in an empty private folder. Read `example.recovery` first if
you already saved a forecast. The expected result is 623 stockouts in
10,000 simulated months. The tool returns instructions only. Running its
`npx` commands can download first-worker 0.42.1 separately.

The chooser uses only those answers. Send labels, never report data.
OpenCode and your model provider may see the conversation.
**Trying a hosted job?** The `primitive_trial_guide` tool returns instructions.
It opens no files, starts no jobs and grants no permission. Pass only a step name.
If you might have already sent a request, start with this prompt.

```text
Call primitive_trial_guide with {"step":"unsure"}. Stop after showing the guidance.
```

Use `check_csv` to interpret the original free CSV receipt or `inspect_terminal`
for the TypeScript terminal helper. Keep your records and any IDs out of chat.
A missing reply can still mean the job started.

For a new CSV, use `fresh_csv` to see the local comparison first.
Only after it passes and before any attempt, `review_csv_launch` shows
the command for the real preset. Get separate approval for a single launch
and for any local file. Never start another run to check an earlier one.

A separate tool, [`primitive_check_job_input`](https://github.com/primitivesystemsdev/examples/blob/704d9c507d7913381b5ef00e3c59f5cf3e22d6ea/docs/check-job-input.md#check-a-sample-in-opencode),
checks one sample file through OpenCode's read permission. Neither tool
starts a job. Remove the entry to uninstall the plugin. The CLI never changes
your OpenCode settings.

## How many workers do I need?

Six reports arrive in ten seconds. Each customer wants a result within a
minute of asking. Compare one through four concurrent jobs.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.0 --size 60000 4 --demo
```

Look for `"firstOnTimeSlots":3`. At two slots one customer waits 62 seconds
for the result. At three, the slowest result arrives in 45 seconds.

### Compare logged wait with a replay

When do jobs arrive, start and finish? Keep the log on your machine and
strip every other field. Two synthetic 90-second reports arrive 10 seconds
apart and each is due within 100 seconds. The command writes no output files.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.79.0 --size 100000 2 --timing-log <<'NDJSON'
{"arrivedAtMs":1800000000000,"startedAtMs":1800000000000,"finishedAtMs":1800000090000}
{"arrivedAtMs":1800000010000,"startedAtMs":1800000095000,"finishedAtMs":1800000185000}
NDJSON
```

Expect `"firstOnTimeSlots":2`. `observed` describes the log. Each entry in
`comparisons` models a slot count. The times below are in milliseconds.
`lastFinishMs` counts from the first arrival.

| | `maxWaitMs` | `maxTotalMs` | `lastFinishMs` |
| --- | --- | --- | --- |
| `observed` | 85000 | 175000 | 185000 |
| One slot, modeled | 80000 | 170000 | 180000 |
| Two slots, modeled | 0 | 90000 | 100000 |

The model takes jobs in arrival order and uses finish minus actual start as
the run time. It leaves out the original wait, including the 5 seconds the
second report sat after the first finished.

With a deadline of 80000, `firstOnTimeSlots` is `null` and
`lateEvenWithoutWaiting` is 2. Neither a new deadline nor more slots
shortens a 90-second run.

Use UTF-8 NDJSON with exactly these three fields per row and no blank rows.
Use nonnegative safe integers in milliseconds from one clock. Start at or
after arrival and finish at least 1 ms after starting. The limits are 2 MiB,
10,000 rows and one day for both the arrival span and each run.

- **Clock.** Skew between the machines that record these times distorts waits and runs.
- **Ties.** Jobs with the same arrival time keep their log order, which may not be the real one.
- **Missing work.** The log can't show dropped or unfinished jobs, so you may need more slots than it suggests.

[Use your own timings](https://github.com/primitivesystemsdev/examples/blob/main/docs/how-many-background-workers.md)
to measure the effect of queueing. The replay runs offline after installation.
It assumes each slot can do the same work at the same speed. The command
leaves your worker alone. Keep one worker per local starter queue.
