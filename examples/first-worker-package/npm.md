# First Worker · Background jobs for Node.js

A customer starts a 90-second report and closes the tab. Save the request, finish the work in a separate process and show the result when they return.

**Already submitted a job?** Don't submit again. Go back to the original account, job ID and folder, then check the [CSV export](#reopen-the-worker), [local function](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#did-my-request-save), [hosted terminal trial](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#recover-a-saved-run-id-after-a-lost-reply) or [free hosted sample](https://github.com/primitivesystemsdev/examples/blob/main/docs/hosted-export.md#recover-a-command-line-or-api-request).

With approval to download the package, print the recovery steps.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.97.0 --help recover
```

**Starting a first job?** Keep any queue that already works. If you need a worker, print the first steps.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.97.0 --help start
```

Both commands print help only. With npm 11, `npx` may first download the package. For a command that starts with `primitive-first-worker`, use the same `npx` prefix through the version number in place of that name.

**No function yet?** After the demo, [keep a CSV worker](#keep-a-csv-worker).

## See a crash and retry locally

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x, with npm 11. Run this in an empty private folder after approving the package download.

```sh
npx --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.97.0 --local-sample
```

The sample exports 200 synthetic rows to CSV using a temporary SQLite file. It needs no account and submits no hosted job. Check the output for these values.

- `"attempts":[42,0]` shows the first worker exited after saving and the second picked up the same request.
- `"writes":1` means the retry did not add a second write.
- `"bytes":1593` is the size of the CSV.
- `"hosted":false` means it ran on your machine.

The demo removes its temporary database.

## Use the 200 totals in your report

Already saved the sample CSV? Keep the original. Otherwise, for the offline demo above on macOS or Linux, add `--save-csv local-200.csv` with permission to create a new file. Wait for the save to finish.

In the same folder, check the rows before using them. This prints a JSON array of totals, from 10 to 2000.

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.97.0 --sample-totals local-200.csv
```

[Try a calculation with that array](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#try-your-function-on-the-200-totals). The check is local. It can’t tell you whether a hosted job finished.

## Keep a CSV worker

This optional path saves a 100,000-row synthetic report in SQLite. **Any outstanding or uncertain request? Skip setup.** For this CSV, [check the original](#reopen-the-worker).

Use the demo's npm cache. Start in an empty private folder on a disk that survives restarts.

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.97.0 --init &&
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

Choose a pure TypeScript function that takes one JSON value and returns JSON. After the demo, use the same npm cache. From your app package, save a small synthetic input as `sample.json`. Replace the path and export name below, then run it in Bash or Zsh.

```sh
npx --offline --workspaces=false --ignore-scripts @primitivesystemsdev/first-worker@0.97.0 --try-function './src/report.mts#buildReport' < sample.json
```

Expect `"mode":"review"`. This checks the path and input without importing the module or creating a queue. Check the export and review the code and its imports, then [create a worker and keep the result](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#keep-a-result-from-your-own-function).

**Already know the right answer?** [Check your function against a local JSON file](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#check-a-known-answer-without-printing-it). Use `--expect-file expected.json` last on a trusted trial. Your coding agent can read the timing and result size without getting every row in the report.

Saving jobs from Node? New function workers include [`readJobChecked(id, bytes)`](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#did-my-request-save). It checks the original input and returns a completed result in one read. Keep an existing worker with its own client and queue.

A worker can repeat a calculation after an interruption. Keep emails, payments and other side effects out of the function.

## Choose where it runs

- **Your queue already meets the deadline.** Keep it.
- **The app and worker share a private, persistent disk.** Use the local SQLite worker.
- **The job reads live or private PostgreSQL data.** Use a [PostgreSQL worker](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#start-a-postgresql-worker). The app and worker must reach the same primary.
- **The app is serverless with no shared disk.** For a small, standalone, non-sensitive calculation, [check it locally before comparing a hosted job](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#take-a-finished-calculation-to-a-serverless-app). Uploading code and spending credit each need separate approval.

For a coding agent, replace `--local-sample` in the first command with `--where --schema`. It prints the seven facts to supply and two examples. Run `--where` with your answers on standard input to get a recommendation.

## Use it with your tools

- [Pi](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#try-a-local-worker-in-pi) adds commands to create and check a local job.
- [Worker Planner for MCP](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#choose-a-worker-with-mcp) includes five offline guides and compares worker counts. If the tab closed before you got a receipt, read `primitive-worker://guides/recover.md` before you retry.
- [OpenCode V2](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md#choose-a-worker-in-opencode) has an optional plugin for the same placement choice.

For complete commands and recovery steps, open `node_modules/@primitivesystemsdev/first-worker/GUIDE.md` in a local install or read the [full guide on GitHub](https://github.com/primitivesystemsdev/examples/blob/main/examples/first-worker-package/README.md).
