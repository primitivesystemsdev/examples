---
name: first-typescript-worker
license: MIT
description: Try a first background worker for a long-running TypeScript function. Recover one saved request and compare a standalone copy locally, even for a serverless app with no worker host.
---

# Try a first worker for a TypeScript function

If a report takes 90 seconds and the route gets ten, can the app read everything up front?

- Keep a queue that already meets the deadline.
- For live queries, private records or network calls, consider PostgreSQL and a worker you run. Stop this exercise.
- For a pure calculation on a small, non-sensitive JSON snapshot, rehearse on your development machine. If you have no worker host, a Primitive hosted job is an option for code that runs without internet access.

Use private persistent storage on your development machine. A serverless route’s temporary disk can lose the SQLite queue.

## Already saved, or not sure?

**Possible hosted launch?** Stop and check the original receipt and run records. Never resubmit. Local files can’t confirm a launch.

Skip setup. Check `pwd -P` in the trusted package on the original disk. Keep the worker, code and input bytes unchanged. If `first-job/requests.sqlite` is missing, stop and preserve any sidecars.

Use the same CLI version that saved the request. For a different ID, follow the original `first-job/README.md`.

- **0.94.0**. Use that guide for an existing copy. This version has no `--plan-stage`.
- **0.84.0**. Follow its original guide through `result-checked` and stop.

Stop if the version is uncertain. Never start over or switch CLI versions to recover.

```sh
node first-job/worker.mjs confirm report-1 < worker-sample.json
```

Read `id` and `status` even on exit 0. Never resubmit or create a queue to check.

- `report-1` is `pending`. It may be running. Stop if you expected a staged copy. Go to step 5 only with approval and no active worker.
- `report-1` is `succeeded`. Read the answer with `result-checked` in step 5. If staging may have started, [verify the copy](#verify-the-copy) and stop. Recovery ends here. A new comparison is separate work.
- Stop on `conflict`, any error or a missing or different ID.

## Start fresh

Use macOS or Linux, Bash or Zsh, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Work in the package that owns the function. Stop if `first-job/` exists.

Get approval for the First Worker 0.102.0 download, writes and code execution. Run one block at a time. Check stderr and stop on errors, unexpected output or warnings, even on exit 0.

### 1. Choose the export and sample

Use an existing pure export or create this example in a private scratch directory. Never overwrite an app file.

```ts
// src/report.mts
export const buildReport = (cents: number[]) => ({
  count: cents.length,
  total: cents.reduce((sum, n) => sum + n, 0),
})
```

Use synthetic JSON with a known answer. The local entry, input and JSON result each have a 256 KiB limit. Use `.mts` in CommonJS, explicit file extensions and no `tsconfig` aliases.

```sh
(test ! -e worker-sample.json && test ! -L worker-sample.json && set -C && printf '%s' '[50,75,125]' > worker-sample.json)
```

Keep this file private and unchanged. Never use customer data.

### 2. Review without running it

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.102.0 --try-function './src/report.mts#buildReport' < worker-sample.json
```

Expect `"mode":"review"`, `entrySha256` and `"inputBytes":11`. The digest covers only the entry. Types, imports and the export are unchecked.

Read the entry and every import, including top-level code. Stop if any of it uses the network, files, secrets, logs, subprocesses or other side effects. Repeat this step after an edit.

### 3. Run and time it, if approved

This runs unsandboxed with the developer’s permissions.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.102.0 --try-function './src/report.mts#buildReport' --run-trusted --timing --timeout-ms 120000 < worker-sample.json
```

Expect `"after":"succeeded"`, `{"count":3,"total":250}` and `calculationMs`. The temporary queue is discarded. You can’t recover or stage `try-1`.

Use this sample to check the answer. Time a realistic synthetic input from another file before choosing infrastructure.

- **Stay inline** if it fits the request deadline under load and can stop with the request.
- **Use a worker thread** if it only blocks the event loop and can stop with the app.
- **Save a job** if it must finish after the caller leaves or the app restarts.

### 4. Save one job, if approved

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.102.0 --init --from './src/report.mts#buildReport'
```

Skip the printed `demo-1` steps. Review the new worker files before running them. Match the path, export and digest in `first-job/job.json` to step 2. Then check that the module loads, which runs its top-level code.

```sh
node first-job/worker.mjs check-module
```

Require `{"status":"loaded"}`. Record `pwd -P` and the CLI version, then save once.

```sh
node first-job/worker.mjs request report-1 < worker-sample.json
```

Expect `report-1` and `pending`. Close the terminal. In a new one, [confirm the save](#already-saved-or-not-sure) even if the reply was lost.

### 5. Finish the matching request

Only pick up a matching pending ID with approval, the reviewed build and no other worker running.

```sh
node first-job/worker.mjs work-checked report-1 --timeout-ms 120000 < worker-sample.json
```

Expect `report-1`, `succeeded` and 23 bytes. After a timeout, error or lost reply, confirm again before any retry. Read a completed answer directly.

```sh
node first-job/worker.mjs result-checked report-1 < worker-sample.json
```

Expect `{"count":3,"total":250}`. Keep the queue and input out of Git. Leave the worker, function and imports unchanged.

## Compare the saved answer locally

For this 0.102.0 example, stay in the original package with the cached CLI. Keep the completed `report-1` and exact array. Staging adds `items` for you. Skip setup, submission and pickup. No account needed.

**Already staged or unsure?** Go straight to [verify the copy](#verify-the-copy). Never plan or stage again to recover a reply.

Use one self-contained `.ts` or `.mts` file. Rule out dynamic imports and `require()` by hand.

### Plan a new copy

Only for a new comparison, after `result-checked` prints the saved answer. The cached CLI calls the trusted worker’s `confirm` and `result-checked` offline. It skips the calculation and leaves the app unchanged.

```sh
npx --offline --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.102.0 --plan-stage report-1 measure --timeout-seconds 120 < worker-sample.json
```

It checks the sample shape and the entry’s static imports. The saved answer must be canonical, non-null inline JSON of at most 64 KiB with no truthy top-level `artifactId`.

Expect one JSON line with `"schemaVersion":1`, `"stop":true`, `"stagingAuthorized":false`, `"submissionAuthorized":false`, `"inlineBytes":23` and `"timeoutSeconds":120`. `files` lists the `path`, `bytes` and `sha256` of five proposed files. The command creates no review directory.

Show the plan and stop. If the worker, input, source or answer changes, stop and review it again.

### Stage once

Staging checks static imports and calls the trusted worker’s `confirm` without rerunning the calculation. With separate approval to stage, make a private folder outside the app. Save the printed path before staging.

```sh
report_dir=$(mktemp -d "${HOME:?}/report.XXXXXXXX") && printf '%s\n' "$report_dir"
```

```sh
npx --offline --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.102.0 --stage-job report-1 measure "${report_dir:?}/review" --timeout-seconds 120 < worker-sample.json
```

Expect `Staged jobs/measure.ts locally from first-job/`. Stop on a partial write.

### Verify the copy

If the shell changed, restore `report_dir` to the exact printed path. Stop if the path is missing or uncertain. Use the CLI version that staged the copy. For an older CLI, follow its original guide instead. This runs the trusted worker’s read-only `confirm` without executing staged code.

```sh
npx --offline --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.102.0 --check-stage report-1 measure "${report_dir:?}/review" --timeout-seconds 120 < worker-sample.json
```

Require `Match. All 5 files have the expected contents for measure from first-job/`. A match verifies contents only. It can’t identify the staging run.

**Recovering a copy?** Stop here. Reuse recorded output and warnings for this exact copy. Without them, report only the file match. `comparison.json` exists before execution.

### Compare a new copy once

For a new comparison, read all five files you just verified. Check each path, byte count and SHA-256 against the plan. Stop on any difference.

```sh
cat "${report_dir:?}/review/"{package,comparison}.json "${report_dir:?}/review/jobs/"*
```

Check `calculation.ts`, the `measure.ts` wrapper and `measure.json` schema. Require `buildReport` imported as `calculate`, `calculate(input.items)`, 120 seconds and one attempt. With separate approval to execute, run the reviewed code again locally with your permissions.

```sh
npx --offline --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.102.0 --compare-job "${report_dir:?}/review" --timeout-seconds 120 < worker-sample.json
```

Keep the exit status, stdout and stderr privately outside `review/` with the path. Stop on any warning or `hostedTrialIssue`, even on exit 0. If the reply is lost, verify the copy and stop.

Expect `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. Stop after this one local match. No host was tested. Nothing was uploaded or deployed.
