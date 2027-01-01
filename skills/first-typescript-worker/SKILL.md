---
name: first-typescript-worker
license: MIT
description: Decide whether a slow pure TypeScript function in an app with no queue needs a background worker. Time it on synthetic input, save one local job and recover the same ID after a lost reply.
---

# Try a first worker for a TypeScript function

Primitive Systems publishes this guide and the First Worker CLI. This exercise runs locally without an account.

Keep an existing queue if it meets the deadline. Stop here if the calculation needs live data or network access, or the app and worker can't share a private persistent disk.

## Already saved, or not sure?

Skip setup. Return to the trusted project on the original disk and check `pwd -P`. Keep the code and input unchanged. For the sample below, check the original ID. If `first-job/requests.sqlite` is missing, stop and keep any sidecars with the original database. For another ID or older worker, follow the saved `first-job/README.md`.

```sh
node first-job/worker.mjs confirm report-1 < worker-sample.json
```

Read `id` and `status`. Exit 0 alone is not a match.

- `pending` means it saved. Go to step 5 only with approval and no active worker.
- `succeeded` means it finished. Run only `result-checked` from step 5.
- `conflict`, another ID, a missing ID or any error means stop. Never resubmit, rerun setup or create a queue to check.

## Start fresh

Use macOS or Linux, Bash or Zsh, npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Work in the package that owns the function. Stop if `first-job/` exists.

The first npx call downloads the CLI. Stay within the developer’s approval for downloads, code execution, saving input and pickup. Run one block at a time. Stop on any nonzero exit or unexpected output.

### 1. Choose the export and sample

The commands assume this export in the app.

```ts
// src/report.mts
export const buildReport = (cents: number[]) => ({
  count: cents.length,
  total: cents.reduce((sum, n) => sum + n, 0),
})
```

Use the existing file and export, or create the example in a scratch directory. Never overwrite an app file. Use a small synthetic input and work out the answer by hand. The function takes one JSON value and returns JSON, up to 256 KiB each way. Use `.mts` in a CommonJS package. Relative imports need file extensions, and Node ignores `tsconfig` aliases.

```sh
(test ! -e worker-sample.json && test ! -L worker-sample.json && set -C && printf '%s' '[50,75,125]' > worker-sample.json)
```

Keep this file unchanged and private. Never use customer data.

### 2. Review without running it

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.84.0 --try-function './src/report.mts#buildReport' < worker-sample.json
```

Expect `"mode":"review"`, `entrySha256` and `"inputBytes":11`. This step doesn't import the function. The digest covers only the entry, and types, imports and the export are unchecked.

Read the entry and every import, including top-level code. Stop if any of it uses the network, files, secrets, logs, subprocesses or other side effects. Repeat this step after an edit.

### 3. Run and time it, if approved

This runs the code with the developer's permissions and no sandbox.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.84.0 --try-function './src/report.mts#buildReport' --run-trusted --timing --timeout-ms 120000 < worker-sample.json
```

Expect `"after":"succeeded"`, `{"count":3,"total":250}` and `calculationMs`. The queue is discarded, so `try-1` can't be recovered.

Use this small sample to check the answer. Time a realistic synthetic input from another file before choosing infrastructure.

- **Stay inline** if it fits the request deadline under load and can stop with the request.
- **Use a worker thread** if it only blocks the event loop and can stop with the app.
- **Save a job** if it must finish after the caller leaves or the app restarts.

### 4. Save one job, if approved

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.84.0 --init --from './src/report.mts#buildReport'
```

Skip the printed `demo-1` steps. Match the path, export and digest in `first-job/job.json` to step 2. Then check that the module loads, which runs its top-level code.

```sh
node first-job/worker.mjs check-module
```

Require `{"status":"loaded"}`. Record `pwd -P`, then save once.

```sh
node first-job/worker.mjs request report-1 < worker-sample.json
```

Expect `report-1` and `pending`. If the reply is lost, use `confirm` above. To rehearse that, close the terminal and confirm from a new one.

### 5. Finish the matching request

Only pick up a matching pending ID with approval, the reviewed build and no other worker running.

```sh
node first-job/worker.mjs work-checked report-1 --timeout-ms 120000 < worker-sample.json
```

For this example expect `succeeded` and 23 bytes. Then read the answer.

```sh
node first-job/worker.mjs result-checked report-1 < worker-sample.json
```

Expect `{"count":3,"total":250}`. After a timeout, error or lost reply, confirm again. Retry a `pending` job only once the earlier worker has stopped.

Keep `first-job/`, the function, its imports and the input unchanged for retries, and keep the queue out of Git. Finish pending work before editing the function.
