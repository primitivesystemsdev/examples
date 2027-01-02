# First Worker · Background jobs for Node.js

Your app saves a request in SQLite. A separate Node process finishes the 90-second report even if the customer closes the tab.

**Submitted or unsure?** Skip setup. Wait for any save to finish. Don't submit again. Check the [function](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#did-my-request-save), [CSV](#reopen-the-worker), [hosted trial](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#recover-a-saved-run-id-after-a-lost-reply) or [free sample](https://github.com/primitivesystemsdev/examples/blob/main/docs/hosted-export.md#recover-a-command-line-or-api-request) with the original account, folder, ID and exact input.

**Still choosing a worker?** [Check an invoice report without a queue](https://github.com/primitivesystemsdev/examples/blob/main/docs/standalone-report.md). Preview five files, then run the reviewed copy locally against an answer you know. No account or upload needed.

## Run your TypeScript function from your app

The app and worker share a private, persistent disk on one macOS or Linux host. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x with npm 11. [No shared disk?](#choose-where-it-runs) [No function yet? Try a CSV.](#see-a-crash-and-retry-locally) [Have JavaScript? Try a known answer first.](#check-your-own-function)

In an app with no `first-job/`, choose a pure function with JSON input and output (256 KiB each at most). Approve the download and one new private review file first. `--yes` keeps the npm prompt out of that file. From the root of your private app package, save the plan once with your path, export and an unused filename.

```sh
(umask 077 && set -C && npx --yes --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 --plan-function './src/report.mts#buildReport' > worker-plan.json) &&
cat worker-plan.json
```

This reads your entry file without running it or creating a worker. On any error, stop and leave existing files alone. Don't edit or commit the plan.

Check every path, size and digest under `files`, plus `entrySha256` and `argv`. With approval to read the code, review the entry and its imports. Stop and ask before creating the worker. If the source changes first, save a new plan under another unused name.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 --init --from './src/report.mts#buildReport'
```

Check the new, inactive `first-job/` right away, before `check-module`, a request or any other generated command. Let nothing else change the files during the check.

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 --check-function-setup './src/report.mts#buildReport' < worker-plan.json
```

Continue only on exit 0 with this JSON.

```json
{"schemaVersion":1,"stop":true,"setupAuthorized":false,"planMatches":true,"checkedFiles":12}
```

It means all 12 new plain files and the exact plan bytes match. On any other result, stop. Keep the folder and plan, and don't run setup again.

The check doesn't cover imports or dependencies. Get approval to read `first-job/job.json`, your module and its imports. Ask again before running code, including `check-module`, which runs top-level code. Then follow the printed steps with a small synthetic `sample.json` through `result-checked demo-1`. Stop on errors or `conflict`, even at exit 0.

**No place to keep the worker running?** After `demo-1` succeeds, check whether the saved report can be staged as a Primitive job. Use the same trusted worker and the original synthetic input. Skip this step if you already made a review copy.

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 --plan-stage demo-1 measure --timeout-seconds 120 < sample.json
```

Expect five proposed files and `"stop":true`. The worker reads the receipt and saved answer. The calculation stays idle. No files are staged and nothing is uploaded. Stop on error and keep the original request. [Review the plan before staging a copy](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds).

Prefer a one-job trial? In the setup command, replace everything after the package version with `--help app` and skip the loop below. For read-only checks, use `--help recover`.

**Keep one worker running** in a separate terminal in the same folder. It processes all pending jobs oldest first, then waits for more. Queue only approved work.

```sh
node first-job/worker.mjs serve --timeout-ms 120000
```

**In your app**, store the owner, a unique server-assigned ID and the exact JSON bytes (`Buffer`) before submitting. Authorize each call and load that record on the server. Save `reports.mjs` beside `first-job/`.

```js
import { requestJobChecked, readJobChecked } from "./first-job/client.mjs";

export async function submitReport({ id, bytes }) {
  const saved = await requestJobChecked(id, bytes);
  if (!saved.ok) throw new Error(saved.outcome);
  return saved.receipt;
}

export async function getReport({ id, bytes }) {
  const job = await readJobChecked(id, bytes);
  if (!job.ok) throw new Error(job.outcome);
  return "value" in job ? { value: job.value } : { pending: true };
}
```

Call `submitReport` once per new report. Return HTTP 202 only after success. On refresh or a lost reply, use only `getReport`. Stop on errors. Validate the result and recheck access before sharing.

Ctrl-C stops new pickups. On timeout or error the loop stops. Check the original job before restarting. A calculation can repeat, so keep emails and payments out.

## See a crash and retry locally

Approve the download and run in an empty private folder. No account needed.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 --local-sample
```

Look for `"attempts":[42,0],"writes":1`. The worker crashed after saving 200 synthetic rows. The retry made no extra write. The demo deletes its temporary database. [Keep a CSV worker](#keep-a-csv-worker).

## Use the 200 totals in your report

Keep any saved CSV. For a first save on macOS or Linux, approve file creation, add `--save-csv local-200.csv` to the demo and wait for it to finish.

In the same folder, check the rows and print totals from 10 to 2000 as JSON.

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 --sample-totals local-200.csv
```

[Try a calculation with that array](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#try-your-function-on-the-200-totals). This local check cannot confirm a hosted job.

## Keep a CSV worker

**Submitted or unsure?** Skip setup and [check the original](#reopen-the-worker).

For 100,000 synthetic rows, use the demo’s npm cache and an empty private folder on persistent disk.

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 --init &&
cd ./first-export &&
pwd -P
```

Stop on error. Save the printed path and review `worker.mjs`. Request the report once.

```sh
node worker.mjs request november 2026-11
```

### Reopen the worker

Lost the reply? Don't request again. Stop the app and workers. Return to the path you saved and check the original ID and month.

```sh
cd '/saved/path/first-export' &&
node check-csv.mjs november 2026-11
```

**Stop on any error, missing checker or uncertain restore.** A restored queue can lose a finished result. Keep the SQLite files together and follow the [recovery steps](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#check-the-november-request).

- For `pending`, only in a queue that hasn't been restored, run `node worker.mjs work-checked november 2026-11` once. Repeat the read-only check.
- For `succeeded` on macOS or Linux, if you may have saved the file, run `node save-csv.mjs --check november 2026-11 november.csv`. Expect `verified` and stop.
- For a first save after `succeeded`, run `node save-csv.mjs november 2026-11 november.csv`. Expect `saved`.

## Check your own function

Before [setup](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#keep-a-result-from-your-own-function), check your path and synthetic `sample.json` in the app root. Use the demo’s npm cache and Bash or Zsh.

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 --try-function './src/report.mts#buildReport' < sample.json
```

Expect `"mode":"review"`. This checks the input without importing code or creating a queue. [Check a known answer](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#check-a-known-answer-without-printing-it) with `--expect-file expected.json` last on a trusted trial.

**Have a `.js` or `.cjs` file?** Version 0.104.0 accepts both. Node uses `type` in the nearest `package.json` to load `.js`. Choose a named export that Node's `import()` can see. `default` and `then` are not accepted, and there is no fallback to `default`.

Put one synthetic input in `sample.json` and its known answer in `expected.json`. Review the function and its imports first, since the entry hash covers only the entry file. This command can download the CLI and runs your code with your permissions. Use it only for pure code you trust.

```sh
npx --yes --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.104.0 --try-function './src/report.js#buildReport' --run-trusted --expect-file expected.json < sample.json
```

Expect `"resultMatches":true`. The trial discards its queue. See the [full CommonJS example](https://github.com/primitivesystemsdev/examples/blob/main/docs/javascript-job.md). Setup for `.js` or `.cjs` also needs 0.104.0. Hosted staging still needs TypeScript.

## Choose where it runs

- **Your queue already meets the deadline.** Keep it.
- **One private, persistent disk.** Use the SQLite worker.
- **Live or private PostgreSQL data.** Use a [PostgreSQL worker](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#start-a-postgresql-worker). The app and worker must reach the same primary.
- **Serverless app, no shared disk.** For a small, standalone, non-sensitive calculation, [check it locally before comparing a hosted job](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#take-a-finished-calculation-to-a-serverless-app). Uploading code and spending credit each need separate approval.

Replace `--local-sample` in the CSV demo with `--where --schema` for seven facts to supply and two examples. Pass answers to `--where` on standard input.

## Use it with your tools

- [Pi](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#try-a-local-worker-in-pi) adds commands to create and check a local job.
- [Worker Planner for MCP](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#choose-a-worker-with-mcp) shows how to preview and check the files for your first TypeScript worker. Lost a receipt? Read `primitive-worker://guides/recover.md` first.
- [OpenCode V2](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#choose-a-worker-in-opencode) offers an optional worker planner.

Open `node_modules/@primitivesystemsdev/first-worker/GUIDE.md` in a local install or read the [full guide on GitHub](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md).
