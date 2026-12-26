# Finish a Node.js report after closing the terminal

**Have your own JavaScript or TypeScript function?** [Run your report with npm](#run-your-own-report-with-npm) without cloning this repository or downloading the ZIP.

Save 20 synthetic response times, exit the caller and let a second process compute the 95th percentile. The answer is **260 ms**. This calculation is small enough to run inline. The example lets you see what survives a restart before moving a slower job to a worker.

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and one persistent disk. The [download](https://github.com/primitivesystemsdev/examples/releases/tag/report-worker-10069f7c) includes the client, worker and TypeScript function. No npm install, server or account is needed.

**Already saved a request with the ZIP?** Skip the download and setup. [Check the original request](#reopen-the-request) in its original folder.

## Get the example

Review the [16 source files](https://github.com/primitivesystemsdev/examples/blob/10069f7c4478f71013dc72fae579f4f49a486a70/registry.json) under `report-worker` and the [build script](https://github.com/primitivesystemsdev/examples/blob/10069f7c4478f71013dc72fae579f4f49a486a70/examples/own-function/bundle_report.py). In Bash or Zsh, start in an empty private folder outside your app. These commands download the 85 KiB ZIP, check it and unpack it.

```sh
(
  set -eu
  umask 077
  mkdir report-demo
  cd report-demo
  curl -qfsSL --proto '=https' --proto-redir '=https' \
    'https://github.com/primitivesystemsdev/examples/releases/download/report-worker-10069f7c/report-worker.zip' -o report-worker.zip
  printf '%s  report-worker.zip\n' 1d237ebfccbb9eda40f8d8f84ebb81dd36dd3cb38010b1bc78e8eea8b6c4fa10 | shasum -a 256 -c -
  unzip -qn report-worker.zip
  pwd -P
)
```

Stop on any error. Look for `report-worker.zip: OK` and note the printed path. The shell stays in the starting folder. At the printed path you should see the ZIP and the `report-worker` directory beside it. Review `report-worker/README.md`, `report-worker/report.mts` and `report-worker/first-job/job.json` before running code.

## Save one request

From the starting folder, change to the directory containing `report-worker/` and save the sample once.

```sh
cd report-demo &&
node report-worker/report-demo.mjs request
```

Close the terminal. If you missed the reply, leave the files in place and continue with the check below.

## Reopen the request

Open a terminal at the printed path, next to `report-worker/`. Check the saved job against the original sample.

```sh
node report-worker/report-demo.mjs confirm
```

- If it’s pending, run the worker below.
- If the report finished, skip to the download.
- If the check fails, stop. Check the original path, queue and unchanged `sample.json`. [Recover the first request](INSTALL.md#if-a-step-fails) before trying anything else.

```sh
node report-worker/report-demo.mjs work
```

Once it finishes, read the result.

```sh
node report-worker/report-demo.mjs download
```

```json
{"region":"São Paulo","requests":20,"p95Ms":260,"overBudget":2}
```

Two requests exceeded 200 ms. The 19th sorted value gives the nearest-rank p95.

For an app, [accept a new request](INSTALL.md#connect-your-app) or [use input already approved on the server](INSTALL.md#serve-an-approved-report). Keep SQLite and its sidecar files private. A new download starts with an empty queue.

## Run your own report with npm

**Already sent `demo-1`?** [Check it](#check-your-report) in the original folder. For a new report, skip the ZIP. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x, npm 11 and Bash or Zsh. npm may download the CLI. No account or server is needed. Stop on errors.

**Does your web host discard local files?** Skip the preset below. [Run the sample](#choose-your-function) on a development machine with a persistent disk and Node 24.24+ on 24.x. Keep the queue there, then [compare the same report](#compare-the-saved-report-before-deploying) before choosing a host.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.38.0 --where --demo
```

Expect `"path":"local_worker"` for the sample 90-second report. The report must finish after the tab closes. The app has no queue yet and can share its machine's private, persistent disk with a worker. The demo uses [preset answers](../first-worker-package/README.md#where-should-a-90-second-report-run). It can't check your disk.

### Choose your function

**Have a report already?** Skip the next block. Work in its package with a small synthetic `sample.json` it accepts. Replace `./report.mts#buildReport` at setup with your file and named export, such as `./src/latency.mjs#summarize`. Node must load the module directly. Export a function that takes one JSON value and returns a JSON value or a promise for one. Keep each under 256 KiB.

**Starting from scratch?** Try this in a private directory. A count this small can stay inline in a real app. To try your own calculation, replace the function and sample before setup.

```sh
mkdir -m 700 report-trial &&
cd ./report-trial &&
printf '%s\n' '{"budgetMs":200,"durationsMs":[120,200,260,2140]}' > sample.json &&
cat > report.mts <<'TS'
export function buildReport(input: { budgetMs: number, durationsMs: number[] }) {
  return { overBudget: input.durationsMs.filter(ms => ms > input.budgetMs).length }
}
TS
```

Start in the folder containing `sample.json` with no `first-job/` directory. Save the path printed at the end.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.38.0 --init --from './report.mts#buildReport' &&
pwd -P
```

Follow these steps once. Setup also prints them. Review `first-job/job.json`, your code and its imports. The check runs top-level code with your permissions. Keep emails, payments and other side effects out of the calculation. A crash can repeat work.

```sh
node first-job/worker.mjs check-module
```

After `{"status":"loaded"}` and exit code 0, save one request.

```sh
node first-job/worker.mjs request demo-1 < sample.json
```

Expect `pending` for `demo-1`. Close the terminal. If the reply goes missing, check the save without submitting again.

### Check your report

Reopen the printed folder with the same queue, code and input bytes, including line endings. Check the saved ID without running the calculation.

```sh
node first-job/worker.mjs confirm demo-1 < sample.json
```

- For `demo-1` with `pending`, run the next command only if no worker is processing it.
- For `demo-1` with `succeeded`, skip to `result-checked`.
- [Stop on a mismatch or error](../../docs/first-worker.md#did-my-request-save), including `conflict` with exit code 0.

```sh
node first-job/worker.mjs work-checked demo-1 < sample.json
```

After an interruption, go back to `confirm`. Once `demo-1` has succeeded, read the saved answer as often as needed.

```sh
node first-job/worker.mjs result-checked demo-1 < sample.json
```

Expect `{"overBudget":2}` for this sample. Only 260 and 2,140 ms exceed 200 ms. Use a new ID for new input and [a new worker for edited code](../../docs/first-worker.md#run-an-edited-or-second-function).

## Compare the saved report before deploying

Use the npm example above with its original `first-job/`, `report.mts` and `sample.json`. This path needs a self-contained TypeScript function, synthetic input and a non-null JSON answer up to 64 KiB. A hosted job can't query your app. The sample finishes quickly. To try a report that usually takes 90 seconds, allow 120 seconds and one attempt.

After `result-checked` succeeds, stay in the same folder. With Node 24.24+ on 24.x and npm 11, stage the saved `demo-1` without submitting it again. npm may download the CLI.

```sh
umask 077
scratch=$(mktemp -d "${TMPDIR:-/tmp}/bring-job.XXXXXXXX") &&
stage="$scratch/review" &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.38.0 --stage-job demo-1 measure "$stage" --timeout-seconds 120 < sample.json &&
cat "$stage/jobs/"*
```

Stop on errors. Review all three files. The next command runs the calculation again locally with your permissions.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.38.0 --compare-job "$stage" --timeout-seconds 120 < sample.json
```

Expect `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. Nothing has been uploaded.

For one optional run in a private development project, stay in this shell and resume at “For the build” in the [120-second guide](../first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds). Keep this stage. When saving the local answer, set `local_id=demo-1` instead of `report-1`. You need a verified account and separate approvals to upload code and spend workspace credit. If a submission may already have reached the service, [check the original records](../bring-a-job/TERMINAL.md#read-the-original-records) before taking any other action.
