---
name: add-background-job
description: Add a first background worker for a TypeScript calculation, CSV export or report in Node.js, Next.js or TanStack Start. Compare a saved result with one hosted development run. Choose cron or polling for live PostgreSQL reports, serverless approval and status routes, a local Node.js worker, FastAPI or Django. Start a worker before the first request, replay timings, try an invoice in VS Code, or check a lost reply without resubmitting. Skip migrations from existing workers.
---

# Add a first background worker

**Tried to save or stage a sample forecast?** Skip setup, submission, pickup and staging. Match the original ID and source before running a check.

- For `route-demo-1` from chat, the local Fetch handler or the Intent skill `primitive-local-forecast`, [read it with GET](#check-a-saved-forecast).
- For `demo-1` in `forecast-worker/` from `primitive-compare-forecast` or the local exercise, [check the comparison](#check-a-saved-comparison).
- For `demo-1` in `invoice-worker/`, [use the invoice's confirm command](#try-a-restart-in-node).
- For a hosted run submitted from the terminal, [read its original records](#recover-a-terminal-trial), even if the local ID was `demo-1`.
- If you can't tell which one it was, stop and ask. Never submit or run a worker to find out.

**Lost the reply?** Stop before setup, submission or pickup. For `first-export/`, including a saved export that now fails, [check the saved CSV](#check-a-saved-csv). For a hosted TypeScript run from the terminal, [read the original records](#recover-a-terminal-trial). For an uncertain upload, ask before checking the active version and deployment history. Don’t upload again. For any other hosted job, get permission to read its status and use the saved ID only. For an existing function’s [generated HTTP route](#connect-the-app), send only GET for that approved revision. For the [invoice handler](#lost-the-http-reply), confirm the original POST. For `editor-demo` in VS Code, [confirm the saved bytes](#lost-the-save-reply). For `wait-1`, [confirm it in its original folder](#start-the-worker-before-the-first-job). For a PostgreSQL report in Node, Next.js or TanStack Start, [confirm the original request](#use-existing-postgresql). For a FastAPI invoice in PostgreSQL, [read the saved report](#fastapi-or-django). For another CLI job, [identify the worker](#which-worker-saved-the-request) before you [check the original request](#did-the-request-save).

**How many workers?** [Replay timings locally](#will-one-worker-be-enough) before setting one up.

**Adding your first worker?** If there's an app, look for an existing queue or worker first. If there is none, take the first match below. Ask a question only if the answer changes the path.

- For [FastAPI or Django](#fastapi-or-django), start with the framework.
- For Node.js, Next.js or TanStack Start reading current rows, [use PostgreSQL](#use-existing-postgresql) if the app and a separate worker can reach the same primary. For [your own TypeScript query](#run-your-own-postgresql-query), use `--report`. The web app can be serverless.
- If a TypeScript job already finished locally and the app has no persistent disk, [compare the saved answer](#compare-a-saved-typescript-job).
- For a pure 90-second TypeScript report with all inputs ready, [save one request and read its result](#use-a-function-from-the-app).
- For a serverless app with a pure TypeScript function, [finish one synthetic request locally](#use-a-function-from-the-app). To test a handoff without using app code, [try approval and status routes or a local forecast](#start-without-a-persistent-disk).
- For a sample CSV on one machine with persistent storage, [try an export](#try-a-csv-export).
- To start a TypeScript worker before the first job arrives, [use `demo --wait` or two terminals](#start-the-worker-before-the-first-job).
- To see a job survive a process exit with no app or files to keep and GitHub CLI available, [run the `gh` demo](#see-a-job-survive-an-exit).
- With a pure TypeScript function, [finish one synthetic request](#use-a-function-from-the-app) before adding an HTTP route.
- For VS Code, [run the five invoice tasks](#start-in-vs-code-or-with-gh).
- For an editable Node trial, including without `gh`, [try the invoice in a terminal](#try-a-restart-in-node).

For an app, check the project's dependencies, processes and deployment files. Explain which option fits in a sentence, then help implement it within the user's permissions.

- If the app already has a queue or worker, use its conventions.
- Keep quick calculations inline. Fix a slow query first. A short callback that can be lost on restart can use an in-process task.
- For a calculation that must finish after the web process exits, save its input and let another process pick it up. The local example uses SQLite on a private, persistent disk shared by the app and worker on one machine.
- If the host discards files or the worker runs elsewhere, use shared durable storage. A local trial alone cannot test that deployment.
- Keep payments, email and other external effects out of this worker. A crash can cause the calculation to run again.

For Node, use a synthetic sample before changing the handler. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and Bash or Zsh. Use npm 11 for npx and the optional local build. Work only in a trusted project. Confirm permission before downloads, writes or running code. Get separate approval before any upload, deployment or paid run. Keep private inputs and SQLite files out of source control and images.

## Check a saved CSV

Ask before reading the original `first-export/` directory. Stay in that checkout and use its existing `worker.mjs` and `first-export.sqlite`. Skip setup. Use the saved ID, month and filename. For November, run `node worker.mjs status november`. Never repeat `work-next` to recover a reply. It can run another export. Stop on a different ID or month.

| Reply | What it means |
| --- | --- |
| `pending` | The request is saved with no result. A worker may already be building it. Stop and check again later. |
| `succeeded` with `rows`, `bytes` and `sha256` | The result is finished. This reads the receipt and doesn't verify the CSV bytes. |
| `The saved export is incomplete`, or `succeeded` with any of those fields missing or null | Stop. Keep the files and check the original queue. You can’t confirm a complete result. |
| Any other error | The outcome is unknown. Stop and check the original directory and ID. |

The check ships with npm 0.39.0 and later and gh-first-worker v1.13.0 and later. Upgrades leave generated files unchanged. For `succeeded` with a lost file receipt, run `node save-csv.mjs --help`. Only if it lists `--check`, compare the existing file on macOS or Linux.

```sh
node save-csv.mjs --check november 2026-11 november.csv
```

Only `verified` confirms an exact copy of the saved bytes. On error or older copies without `--check`, stop and leave the file alone.

## Try a CSV export

For a new trial only, ask before downloading the npm CLI and creating files in a fresh private directory on a local disk that supports hard links.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --init
```

If npm isn't available, use `gh first-worker csv` with [v1.22.0](#check-the-extension) instead. Review `first-export/README.md`. Inside `first-export/`, ask before testing, saving and running the sample. Stop at any error. If a reply is lost, [check the original export](#check-a-saved-csv).

```sh
node --test worker.test.mjs &&
node worker.mjs request november 2026-11 &&
node worker.mjs work november &&
node worker.mjs status november
```

Expect 100,000 rows. If the developer wants a copy, ask before running `node save-csv.mjs november 2026-11 november.csv` with an unused filename.

## Recover a terminal trial

Wait for the writer to stop. Turn off shell tracing and clear the write key. Ask before reading the original private records on the same machine and user account. On macOS or Linux, set `records` to their absolute path without symlinks. Keep `trial.sqlite` and `result.json` together. Never submit from a backup.

```sh
set +x
unset JOBS_API_KEY
```

Choose one lookup. With [gh-first-worker v1.12.0 through v1.22.0](#check-the-extension) installed, read locally.

```sh
gh first-worker inspect-trial "$records"
```

Without gh, ask before using npm in a trusted directory. It may download the package. The command itself only reads local files.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --inspect-trial "$records"
```

Exit 0 means the ledger records `accepted`. Keep the `runId` private. The answer is still `unverified`. On `prepared`, `unknown`, missing records or an error, stop and ask before checking Runs. Never submit again to check.

**Missing `result.json` after an accepted run?** With permission, [restore the missing answer](https://github.com/primitivesystemsdev/examples/blob/2224d7b3482b2e8e04fcc5dad1c453cd5b45ffed/examples/bring-a-job/TERMINAL.md#restore-a-missing-local-answer) offline with the separate helper, original worker, local ID and exact input. Leave any existing file untouched. Neither `restored` nor `verifiedCostMicroUsd` proves the hosted answer matches.

After confirming acceptance offline, follow **Read the original records** in the [terminal guide][terminal]. Restore the original project and workspace IDs and helper path. With `JOBS_API_KEY` unset, `node "$trial" read "$records"` can show an ID even on exit 1. Stop if it differs from the offline receipt. Ask before verifying with a development **Read** key for this project. Repeat only the read. Only `matched` confirms the answer.

## See a job survive an exit

This demo saves the job first. To start the worker first, [use `demo --wait`](#start-the-worker-before-the-first-job).

This needs macOS or Linux, a supported Node and [extension v1.4.0 through v1.22.0](#check-the-extension). Without `gh` or with an older extension, use the [terminal trial](#try-a-restart-in-node), which keeps its files. Check that the system temporary directory is writable and outside the project. Ask before installing the extension and running this example.

```sh
gh first-worker demo
```

One process saves three invoice amounts in SQLite and exits. The demo discards the reply, checks the same ID and input from another process, then starts a worker to total the amounts in cents.

```json
{"id":"demo-1","before":"pending","after":"succeeded","result":{"count":3,"total":250},"queue":{"pending":0,"completed":1}}
```

Compare the output, then tell the user what it covers. The demo runs only its bundled calculation on this machine. Their function, app, disk and deployment are untested.

The input, queue and result disappear with a temporary folder before the output prints. There is nothing to reopen or confirm. If interrupted, the demo can leave a `gh-first-worker-demo-*` folder in the system temporary directory. Report that it didn't finish and ask before deleting the folder or running it again.

Never use this command to check a saved job. The terminal trial has its own `demo-1`. To keep the files, use [VS Code](#start-in-vs-code-or-with-gh) or the [terminal trial](#try-a-restart-in-node). For a real project, [start with its function](#use-a-function-from-the-app).

## Start the worker before the first job

On macOS or Linux with a supported Node and [extension v1.7.0 through v1.22.0](#check-the-extension), ask before running this offline demo. Use a writable temporary directory outside the project.

```sh
gh first-worker demo --wait
```

The worker is ready before another process saves `wait-1`. It checks the queue itself.

```json
{"id":"wait-1","workerReadyBeforeRequest":true,"after":"succeeded","result":{"count":3,"total":250},"queue":{"pending":0,"completed":1}}
```

Check that `workerReadyBeforeRequest` is `true`, `after` is `succeeded` and the result and queue counts match. Otherwise report a failed demo and don't rerun it automatically. It removes its temporary queue. Never use it to check a saved job.

Keep older extensions. Versions v1.7.0 through v1.22.0 support `--wait`. Without it, use two terminals below or [the original demo](#see-a-job-survive-an-exit) on v1.4.0 through v1.6.0.

**To keep the files**, use two terminals on macOS or Linux. Already tried to save `wait-1`? Skip to `confirm` in its original folder.

Otherwise, choose a fresh private folder outside the project. **Never serve an existing or nonempty queue here.** With permission, run only the [npm setup block](#try-a-restart-in-node) for 0.92.1. Stop on failure. Review the files and skip `demo-1`. If `invoice-worker/` existed before setup, stop.

Ask before running the code. In terminal A, start a worker that stops after one job or a minute without work.

```sh
node ./invoice-worker/first-job/worker.mjs serve --max-jobs 1 --idle-timeout-ms 60000
```

If it prints usage and exits with status 2, stop. After `Ready. Press Ctrl-C to stop.`, save once from terminal B in the same folder.

```sh
node ./invoice-worker/first-job/worker.mjs request wait-1 --input-file ./invoice-worker/sample.json
```

Pickup can take ten seconds. Terminal A should print `Completed 1.` and `Job limit reached. Stopped after 1 completed.` Check the exact ID and bytes in terminal B, even if the reply was lost.

```sh
node ./invoice-worker/first-job/worker.mjs confirm wait-1 --input-file ./invoice-worker/sample.json
```

Read `status`, since `conflict` also exits with code 0. Only after `succeeded`, read the result.

```sh
node ./invoice-worker/first-job/worker.mjs result-checked wait-1 --input-file ./invoice-worker/sample.json &&
node ./invoice-worker/first-job/worker.mjs summary
```

Expect `{"count":3,"total":250}`, zero pending and one completed.

After `Idle limit reached. Stopped after 0 completed.`, a late request may still be saved. Run `confirm` and never submit again. If it's `pending`, make sure terminal A's worker has exited and no other pickup is active. Ask before finishing that job once.

```sh
node ./invoice-worker/first-job/worker.mjs work-checked wait-1 --input-file ./invoice-worker/sample.json
```

Run `confirm` again before reading the result. Stop on `conflict`, a missing request or any error. Recheck the folder, ID and input. Don't retry automatically.

## Will one worker be enough?

If the question is about capacity, try a timing replay before creating files. Use [extension v1.3.0 through v1.22.0](#check-the-extension). With permission, run this in place of the invoice trial.

```sh
gh first-worker size 60000 4 --demo
```

This simulates six reports with a one-minute deadline. It starts no workers. Expect `firstOnTimeSlots` of 3. The longest response takes 62 seconds on two slots and 45 seconds on three.

For real timings, get permission to read a local file with only two integers per row. Use elapsed arrival time and execution time in milliseconds, ordered by arrival. Exclude queue wait from execution time. Use no header or identifiers. With a one-minute deadline and up to four slots, run `gh first-worker size 60000 4 < timings.csv`. On an older extension, keep it and [use the npm command](https://github.com/primitivesystemsdev/examples/blob/6cdbca399261ebd15e180f1d6adec24918782b22/docs/how-many-background-workers.md#use-your-own-timings) with approval.

A positive `lateEvenWithoutWaiting` means at least one run took longer than the deadline by itself. Adding slots can't fix that. An empty queue, instant startup and constant run times are assumptions. Load-test under real contention before choosing capacity. Keep a single worker on the example SQLite queue.

## Start in VS Code or with gh

### Check the extension

Run `gh extension list` and look for `primitivesystemsdev/gh-first-worker`. If the installed version has the command you need, skip installation.

| Version | Use this version or later for |
| --- | --- |
| v1.22.0 (`6c3d9222`) | Follow the generated `--init --from` command with an unused `--name` |
| v1.21.0 (`52b63e6a`) | Try a function with `--input-file` |
| v1.20.0 (`53a0a09e`) | Stage a date range alongside an array of orders |
| v1.19.0 (`13c222c7`) | `check-text` verifies a saved text file |
| v1.18.0 (`4444d6a5`) | `save-text` writes a string result to a new file |
| v1.17.0 (`a7135b4f`) | Reports can use `/api/reports` when `/reports` is taken |
| v1.16.0 (`5701a76f`) | Stage lists of short strings or booleans |
| v1.15.0 (`4dd877d2`) | `trial-settings` checks the stage against a saved estimate |
| v1.14.0 | `postgres --nextjs` and `postgres --tanstack` |
| v1.13.0 (`c12b080f`) | `csv` creates a SQLite worker with a read-only file check |
| v1.12.2 (`b5b98da4`) | PostgreSQL reports reject unsafe amounts and strings |
| v1.12.1 (`a06b4039`) | Same commands as v1.12.0 |
| v1.12.0 (`159bc267`) | `check-preview --development-project`, `inspect-trial` |
| v1.11.0 (`4ad8d59f`) | Closed-month PostgreSQL report |
| v1.10.0 (`0773a17a`) | `postgres` |
| v1.9.0 | `where` |
| v1.8.0 | `stage --name` |
| v1.7.0 | `demo --wait` |
| v1.6.0 | `stage`, `compare`, `check-preview` |
| v1.5.0 | `try` |
| v1.4.0 (`04ccee6a`) | `demo` |
| v1.3.0 (`9624a51b`) | `size` |
| v1.2.0 (`e8d89355`) | `check`, `init`, `invoice` |

If the source is different or the version is unknown, leave it alone and skip its commands. If you lack a supported command, use the npm alternative with permission. Replace it only if the user asks, after checking its source and pin.

If missing, [review v1.22.0](https://github.com/primitivesystemsdev/gh-first-worker/tree/6c3d922266c0c3603119afe3514b4b6260fabe4b). With permission, run `gh extension install primitivesystemsdev/gh-first-worker --pin v1.22.0`, then `gh first-worker --help`. Return to the section that sent you here.

### Run the invoice in VS Code

This needs macOS or Linux and a supported `node` on the `PATH` VS Code uses. Without a suitable extension, run only the [npm setup block](#try-a-restart-in-node) in a new folder, [add the five tasks](https://github.com/primitivesystemsdev/examples/blob/6cdbca399261ebd15e180f1d6adec24918782b22/examples/own-function/editor/README.md#add-five-local-tasks) and go to step 2.

1. With permission to create files, run `gh first-worker invoice --vscode` from an empty private parent folder outside the app. This only creates the files in `invoice-worker/`. It doesn't save or run a job. Stop if it fails.
2. Review `report.mts`, `sample.json`, `first-job/` and `.vscode/tasks.json`. Then open the `invoice-worker` folder itself in VS Code. Trust the folder only after that review.

Choose **Tasks: Run Task** and work down this table. Keep all five tasks manual. Ask before running code or saving, and make sure no other worker is using this queue. Every saved-job task uses `editor-demo`.

| Task | What to check |
| --- | --- |
| `primitive-preview` | Runs the function with your permissions and saves nothing. Expect `{"count":3,"total":250}`. |
| `primitive-save` | Saves `sample.json` without running it. After `pending`, close and reopen the editor. |
| `primitive-confirm` | Checks that `editor-demo` was saved with these exact bytes. It saves and runs nothing. |
| `primitive-run-saved` | Runs `editor-demo` only if it matches and is pending. Expect `succeeded`. |
| `primitive-read-saved` | Prints the saved answer if the input matches. Compare it with the preview. |

Once they match, [use a function from the app](#use-a-function-from-the-app).

### Lost the save reply?

Never use `primitive-save` to check. In the original `invoice-worker` folder, run `primitive-confirm` or this terminal command.

```sh
node first-job/worker.mjs confirm editor-demo --input-file sample.json
```

Read the JSON `status`. Exit code 0 only means the comparison finished.

| Reply | Next step |
| --- | --- |
| `succeeded` | The request matches and its result is saved. Run `primitive-read-saved`. |
| `pending` | The request matches and has no saved result. Make sure no earlier pickup is running, then ask before `primitive-run-saved`. |
| `conflict` | The input bytes or job definition differ. **This also exits with code 0.** Adding or removing the final newline is enough. Don't save or run. Restore the original bytes, then confirm again. |
| Nonzero exit | Nothing was confirmed. Stop and check the original folder, disk and `sample.json`. |

If the reply from `primitive-run-saved` is lost, confirm first too. The result may already be saved.

## Check a saved forecast

Use this only for `route-demo-1`, the sample from [TanStack AI](https://github.com/primitivesystemsdev/examples/blob/0253e2cce277f2431bbb886bd6905b6e18d46b34/examples/tanstack-ai-forecast/README.md#check-a-save), the [OpenAI Agents SDK](https://github.com/primitivesystemsdev/examples/blob/0253e2cce277f2431bbb886bd6905b6e18d46b34/examples/openai-agents-forecast/README.md#check-the-original-job) or the Intent skill [`primitive-local-forecast`](https://github.com/primitivesystemsdev/examples/blob/ea19487a93ff49d1274226fb2b259f86128733c7/examples/first-worker-package/forecast-skill.md#check-with-get). For `demo-1` in the same kind of folder, [confirm the comparison request](#check-a-saved-comparison). For your app's own jobs, [use its signed-in GET route](#connect-the-app).

Wait for the save process to exit. In the new shell, `cd` to the original project root, the folder that **contains** `forecast-worker/`. Use the path printed during setup. If it is missing, ask for it. The worker needs its original `route-demo.mjs`, `sample.json` and `first-job/`. Confirm this is the trusted sample, review the files and check permission to run them. If any are missing, stop. Don't reinstall or regenerate them.

```sh
(cd ./forecast-worker && node route-demo.mjs read)
```

This sends GET to a local handler. It opens no port, needs no network, credentials or model call, and doesn't submit or run the job.

| Output | Next step |
| --- | --- |
| `200 succeeded` | Finished. Report the result and stop. |
| `202 pending` | Saved, with no result yet. A worker may already have it. Report this and stop unless pickup is approved below. |
| `409 conflict` | The saved request doesn't match. Stop. |
| `503 unknown` or any other error | The outcome is unknown. This doesn't prove the save failed. Stop. |

The command prints the HTTP status and a JSON body. Read the `status` field as well as the code. On any stop, keep the directory and original input bytes. Don't save again.

Knowing a job key never grants permission to read or run it. After `202 pending`, ask separately before running the calculation. Continue only if `sample.json` is verified as the original, unchanged bytes and no worker is assigned to or processing this job. If either is uncertain, stop. From the same project root on macOS or Linux, finish only this request.

```sh
(cd ./forecast-worker &&
  node first-job/worker.mjs work-checked route-demo-1 --timeout-ms 60000 < sample.json &&
  node route-demo.mjs read)
```

Expect `200 succeeded` with 623 stockouts in 10,000 trials. After a timeout, wait for the worker to stop, then run only the read command. Ask again before another pickup.

## Check a saved comparison

For `demo-1`, use the original `forecast-worker/` and unchanged `sample.json`. Wait for earlier processes to stop. From the directory containing `forecast-worker/`, review the worker and ask before running it. Stop if files are missing. Never recreate them.

```sh
(cd ./forecast-worker && node first-job/worker.mjs confirm demo-1 < sample.json)
```

For a status check alone, report it and stop. Never submit or pick up work to check.

| Status | Next step |
| --- | --- |
| `succeeded` | Read the saved answer below. |
| `pending` | Stop unless pickup is approved and no worker is active. Then [finish that request in `primitive-compare-forecast`](https://github.com/primitivesystemsdev/examples/blob/db198e65ca5310af9f83830d6cd55e78186c01c0/examples/first-worker-package/compare-forecast-skill.md#finish-that-request). |
| `conflict` | Input or job changed. **This can exit with code 0.** Stop. |
| Anything else | Unknown. Stop. |

Keep the folder, input and SQLite sidecars. Read the answer only after `succeeded`.

```sh
(cd ./forecast-worker && node first-job/worker.mjs result-checked demo-1 < sample.json)
```

Expect `{"trials":10000,"stockouts":623,"totalShortfall":9774}`. Stop if any field differs.

Stop if asked only for the answer. For a first comparison with no prior staging attempt, [stage a fresh copy](#stage-a-fresh-copy).

### Check the staged copy

If staging may have started, keep `forecast-worker/review/`. From the directory containing `forecast-worker/`, ask before downloading the CLI or running this read-only check. It runs no staged code.

```sh
(cd ./forecast-worker && npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --check-stage demo-1 measure review < sample.json)
```

Require exit 0 and `Match. All 5 files`. On failure or a missing copy, stop and keep the files. Even a copy from 0.58.x can match. This proves the contents match. It can’t tell which request created the copy or whether it ran. Report and stop unless asked to [review and compare](#review-and-compare).

## Start without a persistent disk

If `forecast-worker/` exists, skip setup. Check [`demo-1`](#check-a-saved-comparison) or [`route-demo-1`](#check-a-saved-forecast) there. If unsure which, stop and ask.

For bounded, offline calculations on serverless, [try the two routes](https://github.com/primitivesystemsdev/typescript-sdk/blob/7e56a8b20ae819c300c5425b9a6d51eed4f985be/examples/forecast/routes.md#run-it-offline). Ask before downloading the SDK. In a reviewed checkout on macOS or Linux with Node 24.24+ on 24.x, run `sh examples/check-routes.sh`. Two approvals start one simulated job. A lost reply stays unresolved. The sample reserves 360 seconds including startup. Use app auth and durable storage. Get separate approval for edits, hosted reads, deployment and paid runs.

**No sample yet?** Ask before npm downloads the CLI, then get a recommendation. It uses sample answers offline and starts no job.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --where --demo forecast
```

Expect `"path":"compare_hosted"`. Compare locally before choosing a host. This recommendation gives no permission to run code, upload or spend.

Ask before downloading or writing files. Use a new private folder outside the app. Keep its absolute path for the next shell.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --init --forecast &&
cat forecast-worker/forecast.ts forecast-worker/sample.json forecast-worker/package.json forecast-worker/first-job/job.json
```

Stop if setup fails. Review the code first. With approval, save **once** from that same folder.

```sh
(cd ./forecast-worker && node first-job/worker.mjs request demo-1 < sample.json)
```

[Confirm the request and read its answer](#check-a-saved-comparison), even after a lost reply. If pending, ask before pickup.

### Stage a fresh copy

If the answer matches and staging has never started, ask to create `forecast-worker/review/`. Keep any existing copy. On failure, stop. On success or a lost reply, [check the copy](#check-the-staged-copy).

```sh
(cd ./forecast-worker && test ! -e review && test ! -L review &&
  npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --stage-job demo-1 measure review < sample.json)
```

### Review and compare

Only after a match, review `forecast-worker/review/` including `package.json`, the private `comparison.json` and all three files in `jobs/`. Check `calculation.ts` against `forecast.ts`. Ask before each comparison. It runs with your permissions. Use the same parent directory.

```sh
(cd ./forecast-worker && npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --compare-job review < sample.json)
```

Require exit 0 and `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. This checks one input on your machine. Stop here. Uploads, deployment and paid runs need separate approval.

## Try a restart in Node

This terminal trial uses `demo-1`. Keep it in a separate folder from `editor-demo`. Start in a fresh private folder outside the app. Record its path with `pwd -P` and run **each** command block in this trial from there, even in a fresh shell.

**Returning to a saved request? Stop here.** Skip setup and use `confirm` below in the original folder. For an HTTP invoice, [confirm it over HTTP](#lost-the-http-reply).

```sh
test ! -e ./invoice-worker &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --init --example
```

If `invoice-worker/` already exists, keep it and inspect its queue. npm downloads one package on first use. With a [suitable extension](#check-the-extension), you can run `gh first-worker invoice` instead of the npx command. Choose one setup. Stop if setup fails. In the new `invoice-worker/`, review `report.mts`, `sample.json` and `first-job/`. The function runs with your normal permissions. From the trial folder, save one approved input.

```sh
node ./invoice-worker/first-job/worker.mjs check-module &&
node ./invoice-worker/first-job/worker.mjs request demo-1 < ./invoice-worker/sample.json &&
node ./invoice-worker/first-job/worker.mjs summary
```

Expect one pending and zero completed. If you lose the reply, check the same ID and bytes before doing anything else.

```sh
node ./invoice-worker/first-job/worker.mjs confirm demo-1 < ./invoice-worker/sample.json
```

Read the JSON even if the exit code is zero. Stop on a conflict or an unknown outcome. If the job already succeeded, run only `result-checked`. For a pending job with no other worker running, finish just that request in a fresh shell. For a worker before 0.20.0, use [older commands](#older-workers).

```sh
node ./invoice-worker/first-job/worker.mjs work-checked demo-1 < ./invoice-worker/sample.json &&
node ./invoice-worker/first-job/worker.mjs result-checked demo-1 < ./invoice-worker/sample.json &&
node ./invoice-worker/first-job/worker.mjs summary
```

Expect `{"count":3,"total":250}` and one completed job. The total is in cents. This tests a process exit. It doesn't test disk loss.

## Connect the invoice handler

Review `route.mjs`, `route.test.mjs` and `route.md` in `invoice-worker/`. From the trial folder, test the unedited example with `node --test ./invoice-worker/route.test.mjs`. The tests open no port and leave `demo-1` untouched.

For a new app queue on the worker's private persistent disk, run only the [setup block](#try-a-restart-in-node) once. Adjust the import and replace `authenticate` with your server's session check.

```js
import { handleInvoiceRequest } from "./invoice-worker/route.mjs";

export async function invoices(request) {
  const user = await authenticate(request);
  if (!user) return new Response(null, { status: 401 });
  return handleInvoiceRequest(request, user.id);
}
```

For TypeScript, annotate `request: Request`, keep `route.d.mts` beside `route.mjs` and check the built server can resolve the `.mjs` import. Use a stable, nonempty string `user.id` from the session. Never trust an owner in a header, query or body. Pass a Web `Request` with its body unread. For Node, [adapt node:http](https://github.com/primitivesystemsdev/examples/blob/622cf6ce66734eadaa80f57eabc036e1dc14bde5/examples/invoice-http/README.md#use-it-in-an-existing-node-server). Protect both POST routes against CSRF and add rate limits before real traffic.

| Send to this function | Reply |
| --- | --- |
| `POST /invoices` | `202` with `Location` once saved, even if the job has finished. `400` for repeated `id` or `cents` fields. `409` for a mismatch. `503` if the save is unconfirmed. |
| `GET /invoices/:id` | `202` while pending. `200` with the answer in `result`. |
| `POST /invoices/requests/confirm` | `200` with `status` and `statusUrl`, never the total. `409` for a mismatch. `503` if unconfirmed. |

As a signed-in test user, send `{"id":"november","cents":[50,75,125]}` to `POST /invoices` with `Content-Type: application/json`. Expect `202` and `Location: /invoices/november`. Stop the app.

Don't use `--id november`. The public ID is scoped to the owner and could name an unrelated CLI job. Only if this is the sole pending job and no worker is running, run `node ./invoice-worker/first-job/worker.mjs work-next` from the folder containing the app's `invoice-worker/`. It takes the oldest pending job.

Restart the app and send `GET /invoices/november` as the same user. Expect `200` with `{"count":3,"total":250}` in `result`. Check that a second user can't read it. For ongoing work on macOS or Linux, supervise one `node ./invoice-worker/first-job/worker.mjs serve --timeout-ms 120000` process separately from the app.

### Lost the HTTP reply?

Pause setup and retries. Switching queues or owners can duplicate work. As the same user, send the original JSON to `POST /invoices/requests/confirm`. This only reads the queue.

| Reply | Next step |
| --- | --- |
| `200` | Match `Location` and `statusUrl` to your original ID (here `/invoices/november`), then GET that URL. |
| `409` | The saved amounts or job definition differ. Stop. |
| `503` or no reply | The save is unknown. Stop and check the account, disk and original queue. |

A GET alone can't show which amounts were saved. Handlers generated before 0.12.0 lack this route, and a newer CLI doesn't add it. HTTP confirmation compares the amounts in order for the signed-in owner. CLI `confirm` needs the queue ID and exact input bytes, including the final newline. Don't pass `november` to CLI commands.

## Use a function from the app

Pick a pure named export that receives and returns plain JSON, up to 256 KiB each way. An async function works too. Run each command below from the package that owns the file, with your actual file and export. Use `.mts` for ESM TypeScript in a CommonJS app. For ESM packages, `.ts` works too.

**Next.js?** [Check any existing request](#did-the-request-save). For a new export like `'./app/(reports)/[id]/report.mts#buildReport'`, use the npm commands below instead of `gh`. Keep the single quotes and substitute that literal path for `'./src/report.mts#buildReport'` in `--check-entry` and, if setup is approved, in `--init --from`. For a temporary trial, ask before using the [0.69.0 trial](https://github.com/primitivesystemsdev/examples/blob/d3375a5286f49f19b29100d28a09fa6e4e60cb09/skills/first-node-csv-worker/SKILL.md#try-an-app-function-before-choosing-a-queue). Ask separately before setup.

With the [GitHub CLI extension](#check-the-extension), check whether the file stands alone.

```sh
gh first-worker check './src/report.mts#buildReport'
```

This links a single `.ts` or `.mts` export without importing your module, running code or writing files. Without the extension, ask before using `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --check-entry './src/report.mts#buildReport'`. The check is for a file without static runtime imports. A local worker can still load them if plain Node can resolve them. Review the source for dynamic imports, side effects and top-level code. A pass can't prove the export is callable.

Check where the app will run before creating files. The app and worker need the same private persistent disk on one machine. If they won't share one, choose shared durable storage first. You can still try a synthetic job locally with permission.

For an existing job, [identify its queue](#which-worker-saved-the-request) and [check the saved request](#did-the-request-save). Skip setup.

For a new trial, stop if `first-job/` already exists. With permission, prepare a small synthetic `sample.json` with a known answer. Use a fresh name throughout if needed.

**Need a saved result, or does the report take 90 seconds?** Skip the temporary trial and [keep a worker](#keep-a-worker). For a short one-off check, use a self-contained file that passed the check. Use gh-first-worker v1.21.0 or later with `try` and `--input-file` listed in `gh first-worker --help`. Review the entire module and input. Ask before executing code with local permissions. Keep the temporary directory outside the app.

```sh
gh first-worker try './src/report.mts#buildReport' --input-file sample.json
```

Check the answer and one completed job. The command deletes its temporary queue. Stop here for a one-off trial. On failure or an unexpected answer, stop and inspect the function. The trial runs a temporary `.mts` copy. Your app's `.ts` entry may still load differently under a nearer CommonJS `package.json`.

### Keep a worker

If a save may have happened, [confirm it first](#did-the-request-save). Never repeat setup or save to recover a reply. For a new request only, ask before creating the worker in the app. Run this once.

```sh
gh first-worker init './src/report.mts#buildReport'
```

Without the extension, use `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --init --from './src/report.mts#buildReport'` instead. Don't run both. Review the generated worker and `first-job/job.json`. Ask before running code. The module check runs top-level code. Stop unless it returns `loaded`.

```sh
node first-job/worker.mjs check-module
```

For a short calculation, check `node first-job/worker.mjs preview < sample.json` against the expected answer. Stop on a mismatch. For a 90-second report with a known answer, skip preview. It runs the whole calculation without saving anything.

**Finish one synthetic request before adding HTTP.** Choose just one path.

- In VS Code, [add the five tasks](https://github.com/primitivesystemsdev/examples/blob/6cdbca399261ebd15e180f1d6adec24918782b22/examples/own-function/editor/README.md#add-five-local-tasks) to a worker created by 0.26.0 or later and use `editor-demo`.
- For a 90-second report, use the terminal commands below. Reserve `report-1` for local trials and save once with approval.

```sh
node first-job/worker.mjs request report-1 < sample.json
```

After the save process exits, open the same app directory in a new terminal. Keep the original input bytes. After a timeout or a lost reply, [confirm before doing anything else](#did-the-request-save).

```sh
node first-job/worker.mjs confirm report-1 < sample.json
```

Stop on an error, missing ID or conflict, even with exit 0. For `succeeded`, skip pickup. For `pending`, check that no worker or child is still running. If one was active, wait and confirm again. Only run a pending job once, with approval. Use a quiet function that starts no processes. Timed pickup uses an empty environment and your local permissions.

On macOS and Linux, allow 120 seconds for a 90-second report, including startup. Raise the limit for longer jobs, for example `--timeout-ms 1200000` for 15 minutes. Elsewhere omit the timeout flag and its value.

```sh
node first-job/worker.mjs work-checked report-1 --timeout-ms 120000 < sample.json
```

Confirm again. Only after `succeeded`, read the actual answer.

```sh
node first-job/worker.mjs result-checked report-1 < sample.json &&
node first-job/worker.mjs summary
```

Check the known answer and expect one completed job and none pending in this fresh queue. Keep the function, dependencies and queue together across restarts. Finish pending work before changing the function.

Once the result matches, [connect the app](#connect-the-app) for an HTTP route on shared local disk, or [compare the saved answer](#compare-a-saved-typescript-job) if the host discards files.

For ongoing work on macOS or Linux, `serve` defaults to 30 seconds per job. For a 90-second report, use `node first-job/worker.mjs serve --timeout-ms 120000` only with approval to process the whole queue. A timeout stops the loop. Check the pending IDs and confirm your request before restarting.

### Which worker saved the request?

Two workers can save the same ID and input yet return different results. Find the original request command or the worker the app imports. Check the entry in `job.json` and the disk that holds its queue, including `state/` if used. If unsure, stop and ask. Never rerun setup to recover a request.

For example, `--name report` on a new `--init --from` creates `first-job-report/`. For that worker, replace `first-job/` with `first-job-report/` in the Node commands below. Keep the original ID, input and filename.

- Lost the reply? `node first-job-report/worker.mjs confirm report-1 < sample.json` checks the [request status](#did-the-request-save).
- Already saved `units.csv`? With a worker generated by 0.47.0 or later, run `node first-job-report/save-text.mjs --check report-1 sample.json units.csv`. With gh-first-worker v1.19.0 or later you can also use `gh first-worker check-text report-1 sample.json units.csv --name report`.

### Save a function’s CSV

`result-checked` prints JSON. Redirecting a string result leaves quotes around the CSV. For a [named worker](#which-worker-saved-the-request), use its own Node helper. The commands below use the default worker. Use the original directory, ID and unchanged input. Ask before reading results or creating a file. Keep the file private and review untrusted values as text before opening a spreadsheet.

- **File exists or the reply disappeared.** Leave the file in place. With a worker generated by 0.47.0 or later, use `node first-job/save-text.mjs --check report-1 sample.json report.csv`. With [gh-first-worker v1.22.0](#check-the-extension) and a matching worker, use `gh first-worker check-text report-1 sample.json report.csv` instead. Expect `verified`. On any mismatch or missing file, stop and [check the original request](#did-the-request-save).
- **First save.** If `save-text.mjs` is present and the new filename is free, run `node first-job/save-text.mjs report-1 sample.json report.csv` once. If the helper is missing, [use the existing worker](https://github.com/primitivesystemsdev/examples/blob/5462b96d3f898221a6a30fd6a31376178cd784fc/docs/first-worker.md#save-an-existing-functions-csv). Skip setup and submission.

## Compare a saved TypeScript job

**Tried to submit a hosted run?** [Recover the original trial](#recover-a-terminal-trial). Lost an upload reply? Stop and ask before checking deployment history and the active version. Don’t upload again.

Does the saved input include a date range? Use First Worker 0.92.1 to stage a field like `period: { previousFrom, from, to }` without rewriting the input. [Compare two months of approved orders](https://github.com/primitivesystemsdev/examples/blob/661df5fcddd27bc9e89c51c9efddc5bcf7a5db11/examples/bring-a-job/ORDERS.md) on local disk. The example starts a new worker. For a saved request, keep its original ID and files.

For a report that takes 45 to 90 seconds locally, use one self-contained `.ts` or `.mts` file without runtime imports, network access or external effects. Limit the wrapped synthetic request to 256 KiB and the non-null inline JSON answer to 64 KiB. Keep the original worker, ID and exact input bytes. The free CSV trial runs a preset job. A temporary `gh first-worker try` leaves no queue.

Use macOS or Linux, Node 24.24+ on 24.x and a trusted app. Already matched at 120 seconds? Keep that stage and skip to the build.

For `report-1` in `first-job/` with [gh-first-worker v1.12.0 through v1.22.0](#check-the-extension), ask before staging from the app package. This runs the worker’s `confirm`. For a different ID, named worker or npm-only setup, follow the [npm steps][build] with the original ID and label.

```sh
umask 077
scratch=$(mktemp -d "$HOME/report.XXXXXXXX") &&
stage="$scratch/review" &&
gh first-worker stage report-1 measure "$stage" --timeout-seconds 120 < sample.json &&
cat "$stage/jobs/"*
```

Stop on errors. Review all three files for secrets and check 120 seconds and one attempt. With permission to run the code locally, compare in the same shell.

```sh
gh first-worker compare "$stage" --timeout-seconds 120 < sample.json
```

Require `"matchesSavedResult":true`. If the user asked only for a local comparison, stop here. Stop before building or uploading if `hostedTrialIssue` is present. A local match alone cannot confirm the result is supported. Keep the same shell, stage and input. Get permission for downloads and follow the [local build][build] with verified CLI 0.2.0 through the preview check. For this example expect 180 reserved seconds and 18,000 micro-USD. The check sets no spending cap. Stop here unless the user wants one development run.

1. Follow the [terminal guide][terminal] with the original stage and ID. Use an empty development project with deployment enabled. Ask before connecting. Use a fresh profile with `--scopes read,deploy`. The default login lacks `deploy`. Confirm workspace, project and development environment. Keep the guide’s `JOBS_API_URL` and `JOBS_ENVIRONMENT` settings.
2. The local preview can pass with no destination. Run the guide’s `cmp` and check the fresh `$records/preview.json` against the original `$scratch/validate.json`. For this sample end the command with `--max-credit-micro-usd 18000 --development-project "${JOBS_PROJECT_ID:?}"`. Require exit 0 and `The saved preview targets the specified development project.`
3. Get approval to upload the reviewed bundle and make it active. Verify the active version and digest. Review the saved answer and input locally.
4. Ask separately before sending that input and spending credit. Only then use a development **Read and run** key for this project to submit once. Keep keys out of chat. After any attempt, [read only](#recover-a-terminal-trial).

[build]: https://github.com/primitivesystemsdev/examples/blob/e9b898cadcb531a79497c000998295b03b3b501d/examples/first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds
[terminal]: https://github.com/primitivesystemsdev/examples/blob/2224d7b3482b2e8e04fcc5dad1c453cd5b45ffed/examples/bring-a-job/TERMINAL.md

## Did the request save?

After a timeout, closed terminal or lost reply, find the original ID, disk, job directory and exact input bytes. For `editor-demo`, [use `primitive-confirm`](#lost-the-save-reply). For the `demo-1` invoice trial, [use its own confirm command](#try-a-restart-in-node). For `wait-1`, [use its confirm command](#start-the-worker-before-the-first-job). For an invoice sent to the app, [confirm it over HTTP](#lost-the-http-reply). For a forecast saved as `route-demo-1`, [read it with GET](#check-a-saved-forecast). For `demo-1` in `forecast-worker/`, [confirm the comparison request](#check-a-saved-comparison). For your own function, [identify its queue](#which-worker-saved-the-request) and run from the original app package using its worker path and request ID. Even a trailing newline matters.

```sh
node first-job/worker.mjs confirm report-1 < sample.json
```

Read the JSON. A conflict exits successfully too. For workers before 0.21.0, or if unsure, [check the original worker](#older-workers) before pickup. The timed command below requires macOS or Linux.

| Reply | Next step |
| --- | --- |
| `succeeded` | Read the result with `node first-job/worker.mjs result-checked report-1 < sample.json`. |
| `pending` | An earlier pickup may still be running. Make sure it and its child have stopped, then run `confirm` again. If still pending, ask before `node first-job/worker.mjs work-checked report-1 --timeout-ms 1200000 < sample.json`. |
| `conflict` | The input or job definition differs. Stop. |
| Missing evidence or command failure | Report the outcome as unknown. Check the mount and original queue. |

Without the exact bytes, `status` and `result` can't prove a match. Stop before pickup. For any other queue, use its read-only lookup. Never resolve uncertainty by resubmitting under a new ID or replacing the queue.

### Older workers

A newer CLI or `gh` extension leaves existing workers unchanged. Workers before 0.26.0 may not accept `--input-file`. Keep their existing `.vscode/tasks.json` and use `< sample.json` in a terminal. Check all `work-checked` commands in the `README.md` beside `worker.mjs`. Ignore timeouts on `serve` or `work-next`.

- If one command has both `work-checked` and `--timeout-ms`, use the timed command above on macOS and Linux. Elsewhere, omit `--timeout-ms 1200000`.
- If every `work-checked` command is untimed (0.20.x), omit `--timeout-ms 1200000`. Checked pickup has no time limit.
- If there's no `work-checked` command, use `work-next --id report-1` only for a confirmed pending match. After confirming success, read `result report-1`. Use the original queue ID in both.

First `confirm` a pending match with no other worker running, because `work-next --id` checks only the ID. On macOS or Linux, 0.17.0 through 0.20.x can add `--timeout-ms 1200000` to it. Workers before 0.11.0 lack `confirm`. Stop if the save is uncertain.

## Connect the app

For the invoice, [use its own handler](#connect-the-invoice-handler). For a new worker, [finish one synthetic request](#use-a-function-from-the-app) before adding a route. If that trial already succeeded, don't repeat it. Ask before editing app files.

For an existing function, keep the app and worker on one private persistent disk and follow the generated guide. A serverless instance can lose that disk. A worker created with 0.22.0 or later includes `first-job/route.mjs` and `route.d.mts`. If they’re missing, keep the old worker and queue together. Follow its existing integration or [use the earlier client](https://github.com/primitivesystemsdev/examples/blob/0519b5bfbf3d85bc0c60209a27fa8f81e899cce5/examples/first-worker-plugin/skills/add-background-job/SKILL.md#connect-the-app).

1. When the user approves a revision, store its owner, one globally unique key and the exact validated JSON bytes. Use an opaque key such as a UUID. Keep that key and input together for the life of the approval.
2. In the server, import `createJobHandler` from `./first-job/route.mjs`. Give it a `lookup(request, action)` that checks the current session and permission for that revision. For `"save"`, verify approval and CSRF. Deny with `null`. Otherwise return the stored `{ key, input }` with input as a Uint8Array. Never take the key or bytes from the request.
3. Supply `selectResult(value)` to validate the saved answer and select only the fields this user can see. The handler checks read access again before it returns the result. Pass it a Fetch Request and return its Response. Set request deadlines and rate limits.
4. An empty POST saves the job. Run a separate worker with permission. After a lost reply, send GET as the same owner. Expect 202 for pending or 200 with a result. On 404, check access. On 409 or 503, stop and check the original approval, queue and disk. Never POST to check.

[Try it with Hono and React](https://github.com/primitivesystemsdev/examples/tree/451e33c8f28cf6185a53a934642c9b08487a3c53/examples/hono-forecast). The command-line demo discards the POST reply. Expect one pending job, then 6.23% stockout risk after pickup. Before using real data, confirm a second owner cannot read it and a late response stays out of a new session.

Report what ran, which files changed, the result and any remaining operator steps.

## Use existing PostgreSQL

**Interrupted deploy of a `--report` worker?** Pause writes, pickup and automatic restarts. Before running anything from that folder, [compare the stopped files with the approved original](https://github.com/primitivesystemsdev/examples/blob/85e38840bd8394b1715c454681bde6f91a7f6b3e/examples/postgres-report/README.md#check-a-worker-after-an-interrupted-deploy). On a mismatch, keep it stopped and restore the complete approved copy. Check the pool, primary and original schema separately. Confirm only from a clean copy. Review results from the affected interval even if they say `succeeded`. Never migrate or resubmit to recover.

**Lost a reply?** Ask before checking. Use the original authorized account, primary and route. Skip setup and pickup. Never resubmit or switch paths to recover.

- **Your TypeScript query** — recheck access and use the original worker’s `confirm(pool, { owner, id, input })` with the saved values. Changing the query or export can select another queue. For the local bills demo only, use `node postgres-worker/server/demo.mjs confirm due-1 alice < sample.json` from the original parent with the same database settings.
- **Next.js overdue bills** — reopen the approved statement and use its [check button](https://github.com/primitivesystemsdev/examples/blob/2e5bc1ac6f277d4f7b2f4aa63c8741778927cd04/examples/next-postgres/bills/README.md#check-from-another-tab-or-device). For `due-1`, **Check overdue bills for statement due-1** calls only `checkBills(id)`. The server uses the approved cutoff. On `pending` or `unknown`, check again later. Never click Start to recover.
- **Monthly orders** in Next.js or TanStack Start — call `await orderReport(id, month).confirm()` with the saved pair. In the November 2026 demos, choose **Check report** in Next.js (`next-november`) or **Check** in Start (`november`). Leave the box unchecked. Use a non-secret session key (`viewKey` in Next.js, `ownerKey` in Start) and omit `demoStartFor`. Pass `null` while access is uncertain or revoked.
- Monthly orders over HTTP — send the original body to **one** read-only endpoint, `POST /reports/requests/confirm` or `POST /api/reports/requests/confirm`, matching the original route. GET by ID alone cannot check the month.
- Drizzle — recheck access and call `confirmReport` with the original owner, draft ID and month. In the trial use only `node examples/drizzle-report/trial.mts check`.
- Only for the fixed Node sample (`demo-alice`, `november`, `2026-11`), run `node demo.mjs confirm` in the original `postgres-worker/server/`.

Stop on a mismatch, missing request, failure or error. Ask before pickup if pending. Read the saved result on success.

For live rows, allow time for the final save within the five-minute lease. For approval-time values, save a snapshot. Choose one path.

### Run your own PostgreSQL query

**Existing worker or uncertain reply?** [Check the original](#use-existing-postgresql) and stop.

Already generated with [gh-first-worker v1.24.0](https://github.com/primitivesystemsdev/gh-first-worker/blob/a431aacad21d906fcf6bda788777c368d1c0af8d/README.md#run-your-own-postgresql-query)? Keep that worker and [check its original files](#use-existing-postgresql). Updating the plugin or CLI leaves existing workers unchanged.

**No database yet?** Ask before downloading or running Docker. [Get overdue-bills.zip](https://github.com/primitivesystemsdev/examples/releases/tag/overdue-bills-c057225c). Verify SHA-256 `cb228f675068a88697cc7395d32cd8db7f78abfc4dd63db19179aca4e0891125` before extracting into an empty folder. Review the files. With local Docker Compose v2, run `sh run.sh` inside `overdue-bills/`. Expect `{"status":"verified","id":"due-1","alice":2,"bob":1}` after cleanup. No Primitive account or existing database is needed. A new run starts empty.

**Using your tables?** If `postgres-worker/` exists, inspect it and stop before setup. For a new worker, review one trusted, self-contained `.mts` file such as [bills.mts](https://github.com/primitivesystemsdev/examples/blob/85e38840bd8394b1715c454681bde6f91a7f6b3e/examples/postgres-report/README.md#try-a-query). Validate `job.input` and bind `job.owner` in every parameterized `SELECT`. With permission, run one setup from the app root using the actual file and named export.

**File already in a Next.js route folder?** Leave it there. In the setup command below, replace only `'./bills.mts#buildReport'` with the quoted literal path, such as `'./app/(finance)/reports/[id]/bills.mts#buildReport'`. Keep the single quotes. Run the edited command once in place of the sample. If setup fails, stop and ask before trying another path.

Run `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --init --postgres --report './bills.mts#buildReport'`.

Setup copies the query without loading it or connecting to PostgreSQL. Review the new files. With permission, run `node postgres-worker/server/report.mjs`. It loads your code. Expect `loaded` and the schema from `server/job.json`. On a schema mismatch here or at pickup, stop.

Follow [Use your own tables](https://github.com/primitivesystemsdev/examples/blob/85e38840bd8394b1715c454681bde6f91a7f6b3e/examples/postgres-report/README.md#use-your-own-tables) for the generated schema, dedicated pool and read-only snapshot. Ask before execution. A service pass can claim any eligible report in this queue. For Next.js, [connect the billing actions](https://github.com/primitivesystemsdev/examples/blob/2e5bc1ac6f277d4f7b2f4aa63c8741778927cd04/examples/next-postgres/bills/README.md#connect-an-approved-billing-statement) to this worker. Skip the monthly setup below.

### Generate one worker

**Monthly orders only.** Using create-t3-app with NextAuth, Drizzle and a `src/app/` directory? Follow the [T3 test app](https://github.com/primitivesystemsdev/examples/blob/503fce7264a70ebcbb3bd9dbe4972d5ca449b528/examples/t3-postgres/README.md) instead of the table below. It uses a separate route with a per-user grant. Skip setup if a queue already exists. Ask before installing packages, changing a database or running code.

If `postgres-worker/` exists, inspect it and skip generation. Ask before downloads, writes or execution. Run **one** setup from the trusted app root or an empty private folder for the standalone trial. For standalone only, an already installed [gh-first-worker v1.10.0 through v1.22.0](#check-the-extension) can run `gh first-worker postgres` instead of npm.

| Project | npm 11 |
| --- | --- |
| [Next.js 16 App Router](https://github.com/primitivesystemsdev/examples/blob/503fce7264a70ebcbb3bd9dbe4972d5ca449b528/examples/next-postgres/README.md#add-one-app-router-route), TypeScript, root `app/`, Node runtime | `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --init --postgres --nextjs` |
| [TanStack Start](https://github.com/primitivesystemsdev/examples/blob/503fce7264a70ebcbb3bd9dbe4972d5ca449b528/examples/tanstack-postgres/README.md#add-one-server-route), React, `src/routes/`, Node 24.24+ on 24.x | `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --init --postgres --tanstack` |
| Standalone | `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.92.1 --init --postgres` |

Review the generated files. With permission, run `node --test postgres-worker/server/route.test.mjs` offline. Expect two passing tests.

### Connect one app route

Keep `postgres-worker/` at the app root. Its templates are inactive. Follow the guide linked in your row, skipping generation. Check for `pg` and development types `@types/pg`. Ask before installs or edits. Stop on file or route conflicts. These examples assume no base path, rewrites or trailing slash.

**Already have a `/reports` page?** Keep it. For a new installation only, reserve `/api/reports` and its children instead. Follow **Keep an existing reports page** in `postgres-worker/server/route.md` before copying. Set the app client's `reportPath` to `"/api/reports"`, adjust the route imports and pass `reportPath` to `handleReportRequest`. Stop if the path is taken or the templates lack `reportPath` support. Use only one route below.

- Next.js — in `postgres-worker/nextjs/`, map `route.ts.template` to `app/reports/[[...path]]/route.ts` or `app/api/reports/[[...path]]/route.ts`, `client.ts.template` to `lib/order-report.ts` and optionally `NovemberReport.tsx.template` to `app/NovemberReport.tsx`. Use `lib/report-access.ts` for server access.
- Start — in `postgres-worker/tanstack/`, map `route.ts.template` to `src/routes/reports.$.ts` or `src/routes/api.reports.$.ts` and `client.ts.template` to `src/lib/order-report.ts`. Use `src/lib/report-access.server.ts` for server access.

Before activating the route, provide `authorizedReportOwner`, trusted `reportOrigin` and the primary `pool` on the server. Keep credentials there. Recheck the session and report permission on every request. Never take the owner from the caller. Build and type-check the app. Save the approved ID and month server-side before sending. HTTP 202 means pending.

### Run once or keep polling

The three npm setups above add `postgres-worker/server/SERVICE.md` and `service.mjs` without connecting to PostgreSQL. For gh or older copies, follow their own guide instead. Older workers may ignore flags.

Follow `SERVICE.md` to add `pool.mjs` with a dedicated `pool` on the same primary. Ask for permission to pick up **any eligible report**. Ask separately before scheduling. For a trial, confirm `pending` on a disposable database with no other jobs or workers.

Can the report wait until the next cron run? From the project root in a separate terminal, run `node postgres-worker/server/service.mjs --once`. It makes one claim attempt and closes its pool. Both `idle` and `succeeded` exit 0. [Confirm the original request](#use-existing-postgresql) even after an error. Never resubmit.

For faster pickup, follow the [polling steps](https://github.com/primitivesystemsdev/examples/blob/aaf89829689c6b8a8d23f7aaa6992e5ea81f04ca/examples/postgres-service/SERVICE.md#check-pickup-with-sample-orders) in `SERVICE.md` instead.

### Standalone PostgreSQL trial

From the setup folder, follow **From the ZIP** in `postgres-worker/server/README.md`. Skip download and extraction. Ask before installing `pg` or creating a disposable local PostgreSQL 17 database. For a new trial, save November’s request once and confirm it in a fresh process. On `pending`, ask before running the demo worker or [one pass with the npm starter](#run-once-or-keep-polling). Choose one. Expect two exceptions among five orders.

When adapting the query, keep the owner filter and test synthetic orders with the actual driver. Default `pg` parsers give numbers for `integer[]` and strings for `bigint[]`. Convert strings exactly and reject unsafe amounts before summing. Two payments of 3,000 cents must cover 6,000 cents exactly.

## FastAPI or Django

**Already submitted a FastAPI invoice report?** Skip setup and pickup. Ask before reading the original URL with GET as the original owner, from the original app and database. [Match the saved ID, revision and input digest](https://github.com/primitivesystemsdev/examples/blob/6cdbca399261ebd15e180f1d6adec24918782b22/python/postgres_reports/README.md#submit-once-and-check-the-result) before using the result. Stop if missing or different. Never repeat the submission to check it.

- Full Stack FastAPI Template — `GET /api/v1/reports/march`. The template's SQLite example uses the same URL with a different store, so a 404 from one says nothing about the other.
- Other FastAPI apps with PostgreSQL — use the app's own route, for example `GET /api/reports/march`.

For a new report, decide whether the callback can be lost when the app exits. If it can, consider `BackgroundTasks`. To keep an approved report through a redeploy, save it before returning 202 and run a separate worker. Choose one path.

| App | Start here |
| --- | --- |
| Full Stack FastAPI Template with its PostgreSQL and sign-in | [Template-only ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/fastapi-template-reports-691756d6). It uses the template's `CurrentUser` and takes amounts only from a server-side approval. The POST has no body. |
| Other FastAPI app with PostgreSQL and no shared disk | [Python worker ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/fastapi-postgres-worker-e0ca0c25). It calculates from approved input and lacks the template adapter. |
| One machine with a persistent disk | [SQLite restart test](https://github.com/primitivesystemsdev/examples/blob/622cf6ce66734eadaa80f57eabc036e1dc14bde5/skills/first-fastapi-worker/SKILL.md#start-an-editable-app). [View the FastAPI replay](https://primitivesystemsdev.github.io/examples/fastapi/). |

For the template ZIP, ask before downloading. Continue only if its SHA-256 matches.

```text
efa8093893b24998c40e616f5378baa9cd68d4a13e97f493a14586804a6d2f32
```

Extract it into an empty folder. Before running anything, read the included README and `python/postgres_reports/full_stack/check.py` inside `fastapi-template-reports/`. The check needs a clean copy of the [template backend at 7578e890](https://github.com/fastapi/full-stack-fastapi-template/tree/7578e890e346fad139e34ce8900fd6b72ef7ccb1/backend) with its synced Python 3.14 environment.

Ask before running the README's check, and only against a **disposable development database**. Have the user set `TEST_REPORT_DSN` privately to a plain `postgresql://` URL. The test role must be able to create schemas. The check creates and drops one schema.

The check discards the reply, finds the pending receipt after the approval is revoked, then reads the completed result of two invoices. Another user gets 404. It uses synthetic users and starts no web server. The user's own deployment, redeploy and data are untested. Ask again before applying migrations or mounting the adapter in a development app.

For Django, check the configured task backend. `ImmediateBackend` runs the task in the caller. For a report that must wait for a successful commit, [test the handoff](https://github.com/primitivesystemsdev/examples/blob/622cf6ce66734eadaa80f57eabc036e1dc14bde5/skills/first-django-worker/SKILL.md).
