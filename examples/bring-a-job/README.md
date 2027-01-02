# Take a saved TypeScript calculation to a serverless app

If your web host discards local files between requests, keep the SQLite queue off that host. Start on the machine where a trusted `first-job/` request succeeded. Stage a standalone job and check its answer against the saved result before considering a paid run.

**No queue and nothing submitted?** [Check a month-end invoice report before choosing a queue](../../docs/standalone-report.md). It totals two open invoices, 1200 and 345 cents, and ignores a paid one. Skip the worker commands here. The local check needs no queue or receipt.

Need a first calculation? [Compare approved orders across two months](ORDERS.md) and recover the same report after closing the terminal. Or [plan the next eight weekends](WEEKENDS.md) from a shop’s synthetic SQLite sales and check how many cases cover 95% of the simulations.

Would this block a request? [Time six panels and a 5,400-panel batch](SHEETS.md) against your own budget. Compare sheet prices after cuts and delivery, then check the saved answer in a worker.

Already matched your function? [Check the saved answer](#check-the-input-and-result) or [rehearse a lost reply offline](#rehearse-a-lost-reply-offline) before installing the builder or signing up.

Starting with Django instead? [Compare an invoice match with the saved Django task](../django-match/README.md)
using the same local replay and bundle checks.

## Compare a forecast saved through HTTP

**Does your own report take over 30 seconds?** If it already finished locally, skip this forecast. Keep the original worker, request ID and input bytes. [Stage a fresh copy with a longer timeout](#check-a-job-that-takes-over-30-seconds).

Finished the [package skill](../first-worker-package/README.md#try-the-packaged-guide-with-tanstack-intent) or [local HTTP example](../first-worker-package/README.md#return-202-for-your-own-function)? The handler saved `route-demo-1`. Compare that calculation with a standalone copy on the same machine. Skip the separate npm CLI (`demo-1`) and Hono setups.

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x and Bash or Zsh. From the original private project folder containing `forecast-worker/`, check the answer against the unchanged input. Keep the project out of Git.

```sh
unset forecast first
folder=$(cd ./forecast-worker && pwd -P) &&
answer=$(node "$folder/first-job/worker.mjs" result-checked route-demo-1 < "$folder/sample.json") &&
printf '%s\n' "$folder" "$answer" &&
test "$answer" = '{"trials":10000,"stockouts":623,"totalShortfall":9774}' &&
forecast="$folder"
```

Expect the path and the exact answer above. On any error or a different answer, stop and keep the files. Don't save the request again.

Keep the printed path and use the same shell. Another app can have the same ID and input but a different answer.

**Installed First Worker.** Resolve it from the original app, including in a workspace. For an earlier guide (0.23.0, 0.24.0, 0.25.0 or 0.45.0), substitute the exact version you reviewed. Stop on error. Keep your installation.

```sh
unset first
manifest=$(cd "${forecast:?}/.." && node --no-global-search-paths -p 'require.resolve("@primitivesystemsdev/first-worker/package.json")') &&
test "$(node -p 'require(process.argv[1]).version' "$manifest")" = 0.49.0 &&
test -x "${manifest%/*}/examples/first-worker.mjs" &&
first="${manifest%/*}/examples/first-worker.mjs"
```

**HTTP example without a local install.** Skip the block above. Replace `"${first:?}"` in both commands below with `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.45.0`. Use npm 11 and get permission first. It may download and run the CLI.

```sh
(cd "${forecast:?}" &&
  "${first:?}" --stage-job route-demo-1 measure review < sample.json &&
  cat review/jobs/*)
```

This creates `forecast-worker/review/` locally. It uploads nothing. If the directory already exists, stop and inspect it. Keep it in place. The optional Next.js example expects this exact path.

**Stop and read all three files.** The next command runs this code with your permissions. Continue only if you trust every line and have permission to run it.

```sh
(cd "${forecast:?}" && "${first:?}" --compare-job review < sample.json)
```

Expect `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. Stop on any error or [`hostedTrialIssue`](../../docs/first-worker.md#if-a-match-shows-hostedtrialissue). Keep `comparison.json` private.

This forecast keeps its 30-second limit. Stop here for a local comparison. To estimate one hosted run, [check the bundle](#check-the-npm-forecast) from the same folder after approving the downloads. The dry run leaves the job on your machine.

## Try it locally

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. In Bash or Zsh, start at the root of this checkout. Keep the same shell and stop on any error. The comparison needs no packages or account.

```sh
bring="$PWD/examples/bring-a-job"
```

Already have an app? Change to its root and skip this block. Otherwise use the [sample calculation](../own-function/src/report.ts).

```sh
umask 077
app=$(mktemp -d "${TMPDIR:-/tmp}/bring-demo.XXXXXXXX") &&
cp "$bring/../own-function/src/report.ts" "$bring/../own-function/sample.json" "$app/" &&
cd "$app" &&
node "$bring/../first-worker.mjs" --init --from ./report.ts#buildReport &&
node first-job/worker.mjs request sample-1 < sample.json &&
node first-job/worker.mjs work-next --id sample-1
```

## Check the entry

If the local calculation uses a helper file or package, staging only copies the entry. From the app root, you can check a named export for static imports and re-exports without running your source. This optional step uses Node’s experimental VM modules.

```sh
node "$bring/../first-worker.mjs" --check-entry
```

With no argument this checks the source against `first-job/job.json`. For `first-job-v2/`, use the saved label so the check catches edits to the original file.

```sh
node "$bring/../first-worker.mjs" --check-entry --name v2
```

Before setup or when trying a separate file, use `--check-entry './src/report.mts#buildReport'`. A path checks the file alone. It can pass even if a saved worker needs an earlier version. In a CommonJS app, use `.mts` for TypeScript with ESM exports.

A successful link says nothing about dynamic imports, `require()`, whether the export is callable or what it does. Review the source. If it uses runtime imports, keep the original code and queue intact. Try a self-contained copy in a new file before setting up a separate worker with an unused label.

If your job needs a helper, you can keep it local and [check a rule at pickup](#check-a-helper-at-pickup).

## Stage and compare

Replace `sample-1`, `measure` and `sample.json` with your completed ID, an unused job name and the original synthetic JSON file. Use a lowercase letter followed by up to 30 lowercase letters, digits or hyphens. The name `calculation` is reserved for your source file. The worker needs the read-only `confirm` command. Keep its original state folder mounted if you use separate state.

Start in your app root. Choose the queue that saved the request. Two queues can hold the same ID and input but different answers.

The commands use the [checkout](#try-it-locally). Already have a CLI? Replace `node "$bring/stage.mjs"` and `node "$bring/replay.mjs"` with the matching commands below. Keep the arguments and input unchanged. If an input field holds a record such as `period`, use the checkout or the 0.60.0 row. For npx, use npm 11 and approve the download first.

| Tool | Stage | Compare |
| --- | --- | --- |
| First Worker 0.43.0 or 0.44.0, installed | `./node_modules/.bin/primitive-first-worker --stage-job` | `./node_modules/.bin/primitive-first-worker --compare-job` |
| First Worker 0.60.0 with npx | `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.60.0 --stage-job` | `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.60.0 --compare-job` |
| gh-first-worker 1.16.0 | `gh first-worker stage` | `gh first-worker compare` |

**Default worker** (`first-job/`)

```sh
umask 077
scratch=$(mktemp -d "${TMPDIR:-/tmp}/bring-job.XXXXXXXX") &&
stage="$scratch/review" &&
node "$bring/stage.mjs" sample-1 measure "$stage" < sample.json &&
cat "$stage/jobs/"*
```

**Named worker** (`first-job-v2/`). For the [revised report](../../docs/first-worker.md#run-an-edited-or-second-function), use the label from setup.

```sh
umask 077
scratch=$(mktemp -d "${TMPDIR:-/tmp}/bring-job.XXXXXXXX") &&
stage="$scratch/review" &&
node "$bring/stage.mjs" sample-1 measure "$stage" --name v2 < sample.json &&
cat "$stage/jobs/"*
```

### Review and compare

Stop on any error. Only staging needs the queue label. The comparison reads the staged files and the same original input.

Review the entire copied file, wrapper and schema. Use a **pure, self-contained** named export from one `.ts` or `.mts` file. The review copy keeps the original bytes in `jobs/calculation.ts` under an ESM package. No imports, secrets, side effects, logs, network or filesystem access. Staging checks the source digest and receipt. It cannot audit the source. Only run trusted code. The local comparison has your filesystem permissions.

```sh
node "$bring/replay.mjs" "$stage" < sample.json
```

Expect `matchesSavedResult: true` and your staged job name in `job`. This runs the staged job once, checks its parser preserved the input and compares the serialized result digest. It creates no request. Keep `comparison.json` private. A changed file or input needs a fresh comparison.

## Check the bundle

Run the build with Node 24.24+ on 24.x and npm 11, even if you staged on Node 26. Use the [verified CLI 0.2.0](https://primitivesystems.dev/docs/install) from a separate project. The [plain job export](../../docs/validate-typescript.md) needs no SDK import.

Using a repository checkout? [Check your own stage](#check-your-own-stage). For a function you staged directly with npx, use the [npm build commands](../first-worker-package/README.md#take-a-finished-calculation-to-a-serverless-app).

### Check the npm forecast

**No shared disk?** [Rehearse a lost reply offline](#rehearse-a-lost-reply-offline) with the saved forecast before installing build tools or choosing a host.

Using Next.js? [Read the saved answer in your local app](FORECAST.md#try-the-route-locally-before-deploying) before installing build tools or connecting a hosted job.

Start here after the [package skill or HTTP example](#compare-a-forecast-saved-through-http) matches `route-demo-1`, the [npm CLI forecast](../first-worker-package/README.md#forecast-stock-for-a-serverless-app) matches `demo-1` or the [Hono example](../hono-forecast/SERVERLESS.md#compare-the-calculation-locally) matches its saved approval. Use Bash or Zsh. Keep `forecast` from above. If starting here or reopening a terminal, set `forecast="/absolute/path/to/forecast-worker"` to the original directory you checked. If you staged under another name, change the `stage` line in both blocks.

Use Node 24.24+ on 24.x and npm 11. Skip the first block if the stage already resolves `esbuild@0.28.2` with its platform binary. Otherwise get permission to install them in the stage.

```sh
(
stage="${forecast:?}/review"
[ -f "$stage/comparison.json" ] || { echo "Finish the local comparison first." >&2; exit 1; }
npm install --prefix "$stage" --workspaces=false --ignore-scripts --include=optional --no-save --package-lock=false esbuild@0.28.2
)
```

Stop on any error. Set `cli` below to the absolute path to [verified CLI 0.2.0](https://primitivesystems.dev/docs/install). Keep `"${first:?}"` for the 0.49.0 installation resolved above or set `first` to the absolute path of your installed 0.50.0 executable. Otherwise replace it with `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.25.0` after approving the download. Both builds run locally.

**Already tried to submit this forecast?** [Read the original records](TERMINAL.md#read-the-original-records) instead. Don't start a new trial.

**No app server?** If the npm CLI forecast matched `demo-1`, change `mode=check` to `mode=terminal` to save both previews where `--trial-settings` can read them. Use a private `forecast-worker/` with the original `review/` stage and no existing previews beside it. This step needs no account or key.

To check against a one-cent budget, append `--max-credit-micro-usd 10000` to the `--check-preview` command before its final `&&`. This checks the saved estimate. It cannot cap spending or tell you your balance. [Review the input limits](#check-the-input-and-result) before going further.

```sh
(
set +x
unset JOBS_API_KEY
mode=check
cli="/absolute/path/to/node_modules/.bin/primitivectl"
stage="${forecast:?}/review"
umask 077
[ -f "$stage/comparison.json" ] || { echo "Finish the local comparison first." >&2; exit 1; }
[ -x "$cli" ] || { echo "Set cli to the absolute path of primitivectl 0.2.0." >&2; exit 1; }
case "$mode" in
  check) out=$(mktemp -d "$forecast/bundle-check.XXXXXXXX") || exit 1 ;;
  terminal)
    [ "$stage" = "$forecast/review" ] && [ ! -L "$forecast" ] && [ ! -L "$stage" ] ||
      { echo "Use the original forecast-worker and review folders without links." >&2; exit 1; }
    out="$forecast"
    for file in "$out/validate.json" "$out/preview.json"; do
      [ ! -e "$file" ] && [ ! -L "$file" ] ||
        { echo "Stop. Check the existing preview files first." >&2; exit 1; }
    done ;;
  *) echo "Choose check or terminal." >&2; exit 1 ;;
esac
set -C
validation=$(cd "$stage" && "$cli" validate jobs/measure.ts --json) ||
  { echo "Validation failed. Check the three job files and the builder." >&2; exit 1; }
preview=$(cd "$stage" && "$cli" deploy --dry-run jobs/measure.ts --json) ||
  { echo "Local deploy preview failed. Stop before deployment." >&2; exit 1; }
printf '%s\n' "$validation" > "$out/validate.json" &&
printf '%s\n' "$preview" > "$out/preview.json" &&
"${first:?}" --check-preview "$stage" "$out/validate.json" "$out/preview.json" &&
printf 'Previews saved in %s\n' "$out"
)
```

Expect `Both offline previews match the 3 staged files for measure.` Keep the files out of Git. `terminal` saves both files beside `review/` before checking them. Stop on any error, even if both files exist. Use `check` for repeat checks in a fresh folder.

**After a successful terminal check**, use the same shell to point First Worker at the original folder. Skip this step for `check`.

```sh
cd "${forecast:?}" &&
scratch=$(pwd -P) &&
stage="$scratch/review"
```

Continue with the [terminal helper](TERMINAL.md#get-the-terminal-helper) using `local_id=demo-1` and the same `sample.json`. This reuses both offline previews and your saved answer.

**Nothing is deployed.** `deploy --dry-run` builds a local preview without uploading code or using an account. Get separate approval to deploy. Choose either the terminal or [your app](#connect-the-app) for submission, never both.

### Check your own stage

Continue in the shell where you set `scratch` and `stage`. Set `cli` to the absolute `node_modules/.bin/primitivectl` path of CLI 0.2.0. The npm command downloads the builder and its platform binary. Only proceed if approved.

This block uses `$bring` from [Try it locally](#try-it-locally). Use a fresh scratch directory for each stage and stop on any error.

```sh
(
umask 077
set -C
[ -x "${cli:?}" ] && [ "${stage:?}" = "${scratch:?}/review" ] &&
  [ -f "$stage/comparison.json" ] ||
  { echo "Check the CLI and original stage." >&2; exit 1; }
for output in validate.json preview.json; do
  [ ! -e "$scratch/$output" ] && [ ! -L "$scratch/$output" ] ||
    { echo "Keep the existing preview files. Use a fresh stage." >&2; exit 1; }
done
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
node "$bring/check-preview.mjs" "$stage" "$scratch/validate.json" "$scratch/preview.json"
)
```

Both CLI commands build offline. The last command compares the bundle size and hashes between the two previews. It also checks the bytes of your staged job’s `.ts` and `.json` files and `jobs/calculation.ts` against the saved comparison. A match tells you the local builds agree. Ignore both plan IDs. Nothing was uploaded, and this check says nothing about the target account or cost.

To check whether one run fits your budget, set a limit in microdollars. This example uses 10,000, or one US cent. For the synthetic forecast with no target set, CLI 0.2.0 estimated zero extra cost to deploy and a hold of 9,000 microdollars for one run. The 90 reserved seconds include overhead. The check fails if the saved estimates disagree or the hold exceeds your limit. Review the job settings before going further. These estimates can go stale. The check reads local files only. It sets no spending cap and approves no run.

```sh
node "$bring/check-preview.mjs" "$stage" "$scratch/validate.json" "$scratch/preview.json" --max-credit-micro-usd 10000
```

### Check a job that takes over 30 seconds

This example allows 120 seconds and one attempt for a development project job, never the free trial. Everything here stays offline apart from the approved npm download. No checkout? Follow the [npm steps](../first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds) from the app root.

With First Worker `0.45.0` installed in that app, you can stage and compare offline. If an input field holds a record such as `period`, use the checkout commands below instead. In the npm steps, start those two lines with `./node_modules/.bin/primitive-first-worker --stage-job` and `./node_modules/.bin/primitive-first-worker --compare-job`. Keep the remaining arguments, including `--timeout-seconds 120` on both. Stop on any error or `hostedTrialIssue` before building or uploading.

`--timeout-seconds` takes a whole number from 30 to 3600, in digits with no leading zero. Above 30, pass the same value to all three commands. Leave the flag out for existing 30-second stages. To change a limit, stage again in a fresh path.

From the app root, use `$bring` from [Try it locally](#try-it-locally) and replace `sample-1` with your completed ID and `measure` with your job name. For a named worker, put `--name v2` before `--timeout-seconds` on the staging line only, using the label from setup.

```sh
umask 077
scratch=$(mktemp -d "${TMPDIR:-/tmp}/bring-job.XXXXXXXX") &&
stage="$scratch/review" &&
node "$bring/../first-worker.mjs" --stage-job sample-1 measure "$stage" --timeout-seconds 120 < sample.json &&
cat "$stage/jobs/"*
```

Stop and review all three files. The comparison runs the calculation again with your permissions.

```sh
node "$bring/../first-worker.mjs" --compare-job "$stage" --timeout-seconds 120 < sample.json
```

After a match, [check the saved answer](#check-the-input-and-result), then set `cli` as in [Check your own stage](#check-your-own-stage). Get permission for the esbuild download, then build and check both previews.

```sh
(
umask 077
set -C
[ -x "${cli:?}" ] && [ "${stage:?}" = "${scratch:?}/review" ] &&
  [ -f "$stage/comparison.json" ] ||
  { echo "Check the CLI and original stage." >&2; exit 1; }
for output in validate.json preview.json; do
  [ ! -e "$scratch/$output" ] && [ ! -L "$scratch/$output" ] ||
    { echo "Keep the existing preview files. Use a fresh stage." >&2; exit 1; }
done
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
node "$bring/../first-worker.mjs" --check-preview "$stage" "$scratch/validate.json" "$scratch/preview.json" --timeout-seconds 120 --max-credit-micro-usd 18000
)
```

Above 30 seconds, `--check-preview` requires both flags in this order. At price revision `usage-usd-1`, the offline estimate for one run is 180 reserved seconds and 18,000 micro-USD. A lower limit fails the check. Passing sets no spending cap, approves no deployment or run and does not show that a hosted run will finish in time.

### Check the input and result

**Already tried to submit?** Check the original request in your app or [read the terminal records](TERMINAL.md#read-the-original-records). Don't switch paths or submit again.

The local comparison can match a `null` result or a top-level file reference (a truthy `artifactId`). Neither is an inline answer this trial can check. After `matchesSavedResult: true`, you can check the saved answer offline with Node alone. Review [check-answer.mjs](check-answer.mjs) and set `check` to its path. You can save just this file outside the stage.

In Bash or Zsh from your app root, use the original worker (for example, `first-job-v2/worker.mjs`), ID, synthetic input and `stage` directory. If needed, set `stage` to the folder containing `comparison.json`. That file doesn't record the ID.

**Use the ID from the command that staged the job.** For example, `--stage-job report-1 measure` used `report-1`. Set `local_id` in the block below to match.

| Where you started | Directory | `local_id` in the example |
| --- | --- | --- |
| [Your own function with npm](../first-worker-package/README.md#create-the-worker) | Your app root | `report-1` |
| [Source checkout](#try-it-locally) | Your app root | `sample-1` |
| [npm invoice](../first-worker-package/README.md#compare-the-invoice-before-choosing-a-host) | `invoice-worker/` | `demo-1` |
| [npm CLI forecast](../first-worker-package/README.md#forecast-stock-for-a-serverless-app) | `forecast-worker/` | `demo-1` |
| [HTTP forecast](#compare-a-forecast-saved-through-http) | `forecast-worker/` | `route-demo-1` |

**Not sure which request you saved?** Check the original queue first. For the npm example, run `node first-job/worker.mjs confirm report-1 < sample.json`. Substitute your own ID and input. If you used `--name v2`, use `first-job-v2/worker.mjs` here and below.

Read the status. Only continue with `succeeded` for the ID you staged. A different input can return `conflict` with exit code zero. On `conflict`, `pending` or an error, stop and check the worker directory, ID and input against your original command. Keep the stage. Don't submit a new request.

```sh
(
  set -o pipefail
  check="/absolute/path/to/check-answer.mjs"
  worker=first-job/worker.mjs
  local_id=sample-1
  input_file=sample.json
  node "$worker" result-checked "$local_id" < "$input_file" |
    node "$check" "${stage:?Set stage to the compared folder}" "$input_file"
)
```

Expect a single JSON line with the job name, byte count, timeout and `nextjsTimeoutSupported`. The check compares your files, input and answer with `comparison.json` without running your function. It assumes you trust the comparison file. Only an exit code of zero from the whole pipeline counts. Stop on error. To change the return type, keep the original queue and try a separate worker with a fresh sample.

Keep jobs that need live data or persistent disk with your app. For a self-contained calculation, check the [30-second estimate](../first-worker-package/README.md#check-a-30-second-job-locally) or use just the [longer job build step](../first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds) if you haven't already. Use the printed job name in place of `measure` and the same timeout.

**Choose one path.** With `nextjsTimeoutSupported: true` (30–120 seconds), you can [use the Next.js actions](../next-hosted-report/README.md#prepare-your-report-once). The [terminal](TERMINAL.md) supports 30–3,600 seconds. A local match cannot guarantee completion within that limit. A hosted run needs workspace credit and separate approvals for deployment and submission.

#### Rehearse a lost reply offline

After `matchesSavedResult: true`, try both outcomes with your own **synthetic** sample before installing the builder. If you already tried a real submission, [read the original records](TERMINAL.md#read-the-original-records) instead.

Use Bash or Zsh on macOS or Linux and Node 24.24+ on 24.x or 26.15.1+ on 26.x. The [terminal helper ZIP](TERMINAL.md#get-the-terminal-helper) includes [check-answer.mjs](check-answer.mjs). Download and verify it once, outside the app and stage. If your copy has no `check-answer.mjs`, get the new ZIP in a fresh directory and update `check` below. Keep your old files.

Use the folder you compared. The npm CLI invoice and forecast both use `demo-1`. Expect `"job":"measure"` and `"timeoutSeconds":30` for those two samples. For other jobs, check the original name and timeout. Stop on a mismatch.

- **Invoice** — Stay in `invoice-worker/` with `stage` still pointing at `$scratch/review`. If you reopened the terminal, set `stage` to that exact directory. A `review/` inside `invoice-worker/` can belong to a different job.
- **Forecast** — From `forecast-worker/`, set `stage="$PWD/review"` if you compared the default copy. For [the HTTP example](#compare-a-forecast-saved-through-http), change `local_id` below to `route-demo-1`. The [restart example](../../worker-pilot/where/README.md#no-shared-disk-in-production) uses that same ID with a 120-second limit.
- **Your own report** — From the app root, use the directory you compared for `stage`. Change `local_id=demo-1` below to `local_id=report-1` for the npm example or `local_id=sample-1` for the source checkout. For another ID, use the one you staged. If you used `--name v2`, set `worker=first-job-v2/worker.mjs`.

If you see `No saved request has this ID`, stop and [confirm the original request](#check-the-input-and-result). Keep the same queue, ID, input and stage.

```sh
(
  set -o pipefail
  unset JOBS_API_KEY
  check="$HOME/hosted-trial-tools-893f532f/hosted-trial/examples/bring-a-job/check-answer.mjs"
  worker=first-job/worker.mjs
  local_id=demo-1
  input_file=sample.json
  : "${stage:?Set stage to the original compared folder}"
  node "$worker" result-checked "$local_id" < "$input_file" |
    node "$check" "$stage" "$input_file" --rehearse
)
```

Look for `simulationOnly: true` and one simulated run in each disposable ledger. With a saved receipt, reopening shows `unverified` until you check the hosted answer. With a lost reply, it shows `unknown`. For a real lost reply, [read the original records](TERMINAL.md#read-the-original-records) and reconcile that request. Never resubmit to find out.

This checks the original files and saved answer, then substitutes a local fixture for the SDK. It doesn't run your calculation, contact a service, read real trial records or approve anything. To continue, [check the forecast bundle](#check-the-npm-forecast) or [start with your own local match](TERMINAL.md#start-with-the-local-match). The terminal trial needs a private disk for the operator’s records, a verified account, workspace credit and separate approvals for uploading code and spending credit.

#### Input and result limits

By default, a staged job allows 30 seconds and one attempt. Local replay allows 256 KiB each way. Staging counts the UTF-8 bytes in the serialized JSON request, including its `input` wrapper. A sample can fit locally and exceed the hosted limit of 256 KiB. In that case, run a smaller sample with a new ID.

The trial needs non-null inline JSON up to 64 KiB. Staging checks only the size on the receipt. If the worker omits it, use a current worker for a fresh sample in a separate app.

For an object, supply 1–16 required fields. Use ASCII field names starting with a letter and up to 39 more letters, digits or underscores. Use booleans, strings of 1–100 UTF-16 code units (`value.length` in JavaScript) or numbers from −1 billion to 1 billion.

A field can also hold a single flat record, as in `{"period":{"from":"2026-11-01","to":"2026-12-01"}}`. Use the same field and value limits inside the record. Keep arrays and other objects outside the record. First Worker 0.47.0 and earlier cannot stage this shape, even if the request is already saved. Don't save it again. From your original app root, use [the checkout or 0.60.0 commands](#stage-and-compare) with the same worker, input bytes and completed request ID. Don't use `try-1` from a temporary trial. That queue is discarded.

An array field can hold 1–1,000 numbers, short strings, booleans or matching flat records. Use one type per list and the limits above. First Worker 0.42.1 and earlier only stage lists of numbers or records. For `{"parcels":[{"grams":350,"fragile":false}]}`, every parcel must have exactly `grams` and `fragile` with those types. Each record follows the same field and value limits. No nested arrays or objects inside a record. The CLI reads a manifest up to 64 KiB. The service requires the compact JSON input schema to be smaller than 64 KiB.

Starting with first-worker 0.25.0, you can also pass a [top-level list](../first-worker-package/README.md#compare-the-invoice-before-choosing-a-host) with the same array limits. [Try it with SKU codes](#compare-a-warehouse-pick-list) using this checkout. Stage and compare with the original bytes. For `[50,75,125]`, the hosted request contains `{"input":{"items":[50,75,125]}}`. Both wrappers count toward 256 KiB. The job unwraps the list before calling your function. If you started with an object, such as `{"items":[50,75,125]}`, the function still receives that object.

**One sample cannot define your API.** Before accepting real application inputs, tighten both `input.parse` and `inputSchema` and test valid and invalid inputs. For this report, set both numeric minima to zero and require a nonblank region. Adapt the [local test](../../docs/validate-typescript.md#check-the-calculation) to the edited job and validate again. The original comparison covers only the unchanged files.

## Connect the app

To see a hosted retry without creating an account, try the [free CSV example](https://primitivesystems.dev/try). It runs a preset export. Your staged code and input stay local.

Running your own calculation needs workspace credit. Check [pricing](https://primitivesystems.dev/pricing) and [limits](https://primitivesystems.dev/limits) first. If you decide to proceed, use your verified account or [sign up](https://primitivesystems.dev/signup) and verify your email. Follow **Set up a project** in the [quickstart](https://primitivesystems.dev/docs). Select development and find the project ID in Settings.

For the npm forecast, the staged folder is `forecast-worker/review/` under your starting directory. The earlier blocks set `stage` only inside a subshell. Use the actual folder path when working in a new shell.

1. Use a [server key with read scope](https://primitivesystems.dev/docs/v1) for the development project. [Check the target and estimate](../../docs/nextjs.md#check-cost-before-deployment) using your staged settings. For the unchanged forecast, send `{"timeoutSeconds":30,"maxAttempts":1}`. For the 120-second example, send `{"timeoutSeconds":120,"maxAttempts":1}`. The linked report example has different limits. Project readers can see run details. Use synthetic data.
2. For [one terminal trial](#test-one-hosted-run-from-the-terminal), save the local answer first. With permission to deploy, follow the [CLI guide](https://primitivesystems.dev/docs/cli) from the staged folder using `jobs/measure.ts`. Review the fresh deployment preview, target, files, settings and cost. Applying uploads code and sets the active version. Stop if the name is taken. Keep the deployed version ID and bundle digest. Wait to start a run.
3. **Choose one way to submit.** Each path saves its own key. Sending the same input through a second path can start another billable run.

   - **Next.js forecast** — [Save the trial](FORECAST.md#save-the-trial) in the app’s shared database.
   - **Another staged calculation** — [Test one run from the terminal](#test-one-hosted-run-from-the-terminal) or [use your server’s store](#did-the-deployed-calculation-match).
   - **Your own integration** — use the [server-side submission pattern](../../docs/nextjs.md#submit-and-recover). Save the owner, target, input and idempotency key durably. Keep the read/run credential on the server. Only after approval to spend, call `jobs.runs.create("measure", { input, idempotencyKey })` and save the run ID before returning 202.

### Did the deployed calculation match?

**Already submitted from your app or the CLI?** Check that run ID with read access. The helpers below can’t adopt an existing run. If you lost the reply, keep the original owner, target, input and key for reconciliation. Skip `prepare` and `submit` while the outcome is unknown.

For a Next.js app, [save a forecast and check it after a restart](FORECAST.md).
The route uses a shared database and returns the original counts only after a match.

Use [the server helper](hosted.mjs) for one already reviewed, deployed synthetic trial with **unchanged** staged files, one attempt and a non-null inline JSON answer. The limit is 30 seconds unless you set `timeoutSeconds` as shown below. If you edited the job or limits, stop here. This comparison only covers the version you reviewed against the saved files.

For a top-level list, use the matching versions of `hosted.mjs` and `../check-job-input.mjs`. Keep the original list in `originalBytes`. Check for `inputEnvelope: "items"` in the comparison and in the prepared review. Approval covers that mapping and the hash of the original bytes. The helper wraps the list once when submitting.

Use `buildId` or `sourceId` for an external reference. The SDK treats a nonempty top-level `artifactId` as a file to check, and this helper only compares inline results. For a saved file, [select the returned artifact](https://github.com/primitivesystemsdev/typescript-sdk#which-file-is-the-report).

Try the [test](hosted.check.mjs) from a clean checkout on Node 24.24+ (24.x). Approve the npm download first. It uses the real worker and SDK with simulated HTTP. No account or credit is needed.

```sh
(cd examples/bring-a-job &&
  npm install --prefix . --workspaces=false --ignore-scripts --no-save --package-lock=false @primitivesystemsdev/sdk@0.2.3 &&
  node --test hosted.check.mjs)
```

Before approving a run, [check the SDK in the app](../next-hosted-report/README.md#check-the-app-sdk-before-signing-up) to make sure `hosted.mjs` can read the result. The npm SDK 0.2.0 can submit a job but lacks `runs.snapshot`. The helper now returns `blocked` before claiming a request if that method is missing. For an existing receipt, keep the same record, switch to 0.2.3 and call only `trial.check`.

Authorize the owner before every call. Use immutable server records for the development target and a stable request ID. The [test store](hosted.check.mjs) demonstrates atomic insert and update. On serverless hosts use a shared durable database. Keep the exact original input Buffer and parsed local `worker.mjs result` privately, preserving JSON key order. Read `comparison` and the checked offline deployment `preview` from the saved JSON files.

```js
import { stagedRun } from "./hosted.mjs"

const trial = stagedRun(store, ownerId, requestId, {
  workspaceId, projectId, versionId, name: "measure", digest, maxCreditMicroUsd,
})
const review = await trial.prepare({ comparison, preview, originalBytes, savedResult })
```

For the 120-second example, add `timeoutSeconds: 120` to the target and set `maxCreditMicroUsd: 18000`. The helper checks both against the saved offline preview. Omit `timeoutSeconds` for existing 30-second jobs. The Next.js forecast stays at 30 seconds.

Use the deployed bundle digest and your approved credit limit in microdollars. Preparation saves a unique key and hashes without sending anything. Only after explicit spending approval for `review.reviewSha256`, call `await trial.submit(runKey, approvedSha256, originalBytes)` with the original bytes and a server key scoped to `read` and `run`. Version and price can change after preflight. This cannot enforce a spending cap or pin a version at submission.

To explain a refusal to the operator, pass `{ explainBlocked: true }` as the fourth argument to that same `submit` call. If a preflight check blocks it, `reason` and `next` can tell you what to check. For example, `project-limit` means the project has fewer seconds left than the reservation requires, even if the workspace has credit. Keep these details on the server. After any attempt, check the original request. Never submit to get a diagnosis.

**Did the app stop before approval?** Reopen the saved review from a server with read access to the original store. Authenticate the owner again and load the original target and sample from trusted records.

```ts
const reader = stagedRun({ get: (owner, id) => store.get(owner, id) }, ownerId, requestId, target)
const reopened = await reader.recover({ comparison, preview, originalBytes, savedResult })
```

This reads the prepared receipt and recomputes the review locally. It needs no API key. If the receipt or sample differs, stop and reconcile the original request. If submission might already have started, use `check` instead. The [TypeScript checks](hosted.types.mts) cover which operations a reader can use.

After a restart, recreate `trial` with the original identifiers, credit limit and any `timeoutSeconds` you set. Pass the saved local answer to `await trial.check(readKey, savedResult)` with read access. Check again later for `pending`. This helper commits an `unknown` state before sending. If it stays there, reconcile manually. Never submit again to recover a missing receipt. Only `matched` confirms the verified JSON value. Hosted object key order can differ.

On `matched` or `different`, `trial.check` also returns `verifiedCostMicroUsd`, the settled charge in millionths of a US dollar. Compare it with your reviewed `maxCreditMicroUsd`. A different answer can still cost credit. If the amount is missing, the charge is unverified. Keep billing details on the server.

SDK 0.2.3 reads the run once. The helper checks the receipt, fetches evidence for that snapshot and checks the deadline again. For `unverified`, check the project, read access, saved result and expiry. Retry only the read. An expired result can no longer produce a match.

### Test one hosted run from the terminal

Staged a 120-second job with npm or GitHub CLI? [Use the terminal download](TERMINAL.md) without a checkout or a separate SDK install. [Recover a lost reply](TERMINAL.md#read-the-original-records) from the original records.

Use [terminal.mjs](terminal.mjs) for one operator on a Mac or Linux machine with private persistent storage. It supplies the SDK helper’s store and compares the hosted answer with your saved result. **Already submitted or unsure?** [Check that run](#did-the-deployed-calculation-match). Starting another trial can spend credit twice.

Use Node 24.24+ on 24.x and the [checkout with SDK 0.2.3](#did-the-deployed-calculation-match). Rehearse offline with simulated HTTP using `(cd "$bring" && node --test --test-name-pattern="one terminal trial" hosted.check.mjs)`.

Start before [deployment](#connect-the-app), after both previews match the unchanged [synthetic sample](#try-it-locally). Use the original app directory, `bring`, `stage` and input. Keep the records outside Git. They include your local answer and will hold the idempotency key. Stop on any error.

```sh
unset JOBS_API_KEY
umask 077
records="$HOME/measure-trial"
local_id=sample-1
mkdir -m 700 "$records" &&
cp "$stage/comparison.json" "$records/" &&
node first-job/worker.mjs result-checked "$local_id" < sample.json > "$records/result.json"
```

For the [npm invoice](../first-worker-package/README.md#compare-the-invoice-before-choosing-a-host), run the block in `invoice-worker/` with `local_id=demo-1`. Keep the original list. Expect `inputEnvelope` to be `items` on review.

In [step 2](#connect-the-app), export `JOBS_WORKSPACE_ID` and `JOBS_PROJECT_ID` from development Settings. With permission, sign in for deployment using the [CLI guide](https://primitivesystems.dev/docs/cli). Keep the same credential, profile and staged folder for preview and apply. If you named the profile, add `--profile NAME` to both commands.

Use the absolute [CLI 0.2.0 path](#check-your-own-stage) in `cli`. The earlier bundle check can pass with an empty destination. Save a fresh preview.

```sh
export JOBS_API_URL=https://primitivesystems.dev JOBS_ENVIRONMENT=development
(cd "$stage" && set -C && "$cli" deploy --dry-run jobs/measure.ts --project "${JOBS_PROJECT_ID:?}" --json > "$records/preview.json")
```

Check `target` for the exact URL, project ID and `development`. Review the bundle and cost. Only after upload approval, use this preview’s `planId` within 15 minutes. Save the matching `deploy --apply PLAN_ID --json` output as `$records/deployed.json`. Never repeat a deployment to recreate these files.

Prepare locally without an API key.

```sh
unset JOBS_API_KEY
node "$bring/terminal.mjs" review "$records" "$local_id" < sample.json
```

Check the destination, version, bundle digest, ID, input and result hashes and reservation. The 30-second sample reserves 90 seconds and up to 9,000 micro-USD at the saved rate. Price and active version can change after live checks. Stop if you need a hard cap or version guarantee.

**Only after explicit approval to spend that credit**, inject a development **Read and run** key as `JOBS_API_KEY` in a private shell with tracing off. Replace `REVIEW_SHA256` with the approved `reviewSha256`. Submit once.

```sh
node "$bring/terminal.mjs" submit "$records" --use-credit REVIEW_SHA256 < sample.json
```

Keep the run ID if you get one. For `blocked`, the checkout helper can include a `next` step. Check the original records below before acting on it. A blocked attempt says nothing about other attempts. Switch to a development **Read** key for that project. After a restart, restore the original paths and IDs. After any submission, including a lost reply, use only this command.

```sh
node "$bring/terminal.mjs" read "$records"
```

Only `matched` exits zero on read. For `pending`, read later. Without a key you can recover a prepared review or an accepted run ID offline. For `unverified`, check access, the saved result and content expiry. For `unknown`, preserve the directory and reconcile in Runs. Any `reconcileId` is an unconfirmed lead. Never submit from a backup or start over after losing the ledger.

## Compare a warehouse pick list

How much backtracking could you avoid by grouping picks by aisle? Each SKU starts with its aisle letter. The packing desk is one space before aisle A. [The calculation](pick-route.mts) counts spaces crossed along the front corridor, including the return to the desk. It ignores travel within each aisle.

Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. From the root of this reviewed checkout, use one Bash or Zsh session. Stop on any error. These commands create an empty private folder and add five synthetic picks. No install or account is needed.

```sh
umask 077
cli="$PWD/examples/first-worker.mjs"
app=$(mktemp -d "${TMPDIR:-/tmp}/picks.XXXXXXXX") &&
cp examples/bring-a-job/pick-route.mts "$app/" &&
cd "$app" &&
printf '%s\n' '["C05","A12","C04","D08","A12"]' > picks.json &&
node "$cli" --init --from './pick-route.mts#pickRoute' &&
cat first-job/job.json pick-route.mts
```

Review the code and check that `job.json` names `./pick-route.mts#pickRoute`. Use only `pick-1` here. Skip the generic `demo-1` commands printed by setup.

```sh
node first-job/worker.mjs check-module &&
node first-job/worker.mjs request pick-1 < picks.json
```

Expect `loaded`, then `pending`. The caller has exited. Run only that request in a separate process.

```sh
node first-job/worker.mjs work-checked pick-1 < picks.json
```

After `succeeded`, or if you missed the reply, read the saved answer. This command can't start work. If the job is still pending, check for an active worker before retrying pickup. Never repeat `request` to check progress.

```sh
node first-job/worker.mjs result-checked pick-1 < picks.json
```

Expect `{"lines":5,"asListed":12,"byAisle":8}`. Grouping saves four crossings on this list. Use the original `picks.json` twice below, including its final newline. The staged job unwraps the list for you.

```sh
node "$cli" --stage-job pick-1 picking review < picks.json &&
cat review/jobs/*
```

Read all three files. Only if you trust the code, run the standalone copy with your permissions.

```sh
node "$cli" --compare-job review < picks.json
```

Stop at `{"mode":"local","matchesSavedResult":true,"job":"picking"}`. You reproduced one saved answer locally. Nothing was uploaded.

## Check a helper at pickup

A 200 ms request meets a 200 ms budget. If a helper changes `>` to `>=` while a report waits, the module can still load and the saved request can still match. The sample would count three requests over budget instead of two.

For a **new local queue**, put one small known example inside the entry that the worker pins. [guarded-report.mts](guarded-report.mts.template) calls the same helper with 199, 200 and 201 ms before passing it the queued input. If the count differs from one, the entry throws and the request stays pending. This runs on every calculation, including retries. Use a pure, deterministic helper.

From the root of this checkout, run `node --test examples/bring-a-job/guarded-report.test.mjs` to see the failure and recovery in a temporary copy. To try the published worker in a disposable app, review the entry and [report](../own-function/src/report.ts). Use Bash or Zsh with Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11.

```sh
umask 077
demo=$(mktemp -d "${TMPDIR:-/tmp}/budget.XXXXXXXX") &&
cp examples/own-function/src/report.ts examples/own-function/sample.json "$demo/" &&
cp examples/bring-a-job/guarded-report.mts.template "$demo/guarded-report.mts" &&
cd "$demo" &&
printf '%s\n' '{"type":"module"}' > package.json &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.16.0 --init --from ./guarded-report.mts#guardedReport --name budget &&
node first-job-budget/worker.mjs check-module &&
node guarded-report.mts
```

After `Budget check passed.`, save one request.

```sh
node first-job-budget/worker.mjs request report-1 < sample.json
```

On `pending`, pick up that ID from the same directory.

```sh
node first-job-budget/worker.mjs work-next --id report-1 &&
node first-job-budget/worker.mjs result report-1
```

Expect `"overBudget":2`. On failure, pause automatic restarts. With the worker stopped, run `node guarded-report.mts` to check the rule without opening the queue. Restore the reviewed code and dependencies. [Confirm the original request](../first-job.md#did-my-request-save) using `first-job-budget/worker.mjs`, `report-1` and the same bytes. Only retry pickup if it is still pending and approved. Never resubmit to recover it.

For your app, adapt the import, example and expected answer **before** setup. Keep the worker and app on one private persistent disk. The check only catches changes that affect that example. Keep dependencies fixed and leave existing queues on their original code. This entry imports a helper, so it cannot be staged.
