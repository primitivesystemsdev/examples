# Compare a saved TypeScript result with Primitive

Already tried to submit? [Read the original records](../examples/bring-a-job/TERMINAL.md#read-the-original-records) and stop. A missing reply can hide an accepted run.

**Have a pure TypeScript report, a synthetic sample and a known answer but no queue?** [Check a month-end invoice report before choosing a queue](standalone-report.md) locally with First Worker 0.104.0. You don't need a queue, worker or receipt, so skip the commands here. Only `--compare-job` runs the calculation. There, `matchesSavedResult: true` means it matched your supplied answer for that input, not a job or hosted run.

[Start with a local worker](first-worker.md#try-the-report-in-your-app) if you need the app’s imports or files. For a standalone report, [try a 120-second comparison](#try-your-90-second-report-on-primitive) or use the 30-second example below. Either comparison can stop before an upload.

## From a local match to a development run

Keep the saved input and stage together. Get separate approvals for deployment and for sending input and spending credit.

### Take the finished calculation to a serverless app

If your host discards files between requests, keep the SQLite queue on your development machine. Check whether a standalone job can reproduce one saved result before you upload code or pay for a run. You can use the npm commands below without cloning this repository.

**Did [Worker Planner](../plugins/worker-planner/README.md#choose-where-a-report-runs) or `--where` suggest `compare_hosted`?** Use a small, non-sensitive snapshot. If the function needs live data or you're unsure of the size or sensitivity, [test database pickup](worker-placement.md#will-the-job-finish-if-the-customer-never-retries).

- **Already tried saving?** [Check the original request](first-worker.md#did-my-request-save) first. Use your saved ID and exact file. The npm app example uses `report-1`. The latency example uses `sample-1`. Never switch IDs to match a command.
- **Have a function but no queue?** Know the answer? [Check it without a queue](standalone-report.md). Otherwise, ask for `exampleFor: "typescript_function"` with the same facts if the planner lists it. Omit `includeExample`. You can also [check a synthetic sample](../examples/first-worker-package/README.md#will-the-hosted-trial-accept-this-sample) and [review the function](../examples/first-worker-package/README.md#try-your-function-before-choosing-a-queue) directly. Ask before downloading the CLI. Get separate approval before running the function. The temporary `try-1` can't be recovered or staged. If you need a receipt, [save a fresh result](../examples/first-worker-package/README.md#run-a-function-from-your-app) and stop at the first `report-1` result.
- **Ready to compare?** Keep the same ID and input. For a 90-second report, [allow 120 seconds and check the cost of one attempt](#try-your-90-second-report-on-primitive). For a short calculation, [use 30 seconds](../examples/first-worker-package/README.md#take-a-finished-calculation-to-a-serverless-app). Review all three staged files before comparing. Stop after the local check. Even a match can carry a [`hostedTrialIssue`](#if-a-match-shows-hostedtrialissue).

**Check the price without running a job.** If you use MCPM, `mcpm search 'background worker' --table` finds [Primitive Systems Docs](mcp-clients.md). If your client is connected, ask with sample numbers only.

> Can the job fetch data over HTTPS? Check `job_limits`, then call `estimate_job` with `{"timeoutSeconds":120,"maxAttempts":1,"attemptSeconds":[90]}`.

The job can’t call external APIs. Pass a snapshot or choose a worker with network access. For 90 seconds including launch, expect to use $0.009 of a $0.018 hold before credits and tax. The lookup itself reserves and charges nothing.

**Already matched with a 120-second timeout?** Keep the original stage and input. Skip the 30-second commands below and [continue from the match](#compare-one-hosted-answer).

**Does the calculation take 30 seconds or more?** For a 45-second report, [stage it with a longer timeout](../examples/first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds) in a fresh folder. Use that guide through the preview. If you saved `sample-1`, replace `report-1` with `sample-1` in the staging command and set `local_id=sample-1` in the [terminal guide](../examples/bring-a-job/TERMINAL.md#save-the-answer). If the calculation finishes comfortably within 30 seconds, follow the commands below.

- `--timeout-ms` limits the local worker. It doesn’t carry over to the staged job.
- `--timeout-seconds` sets the staged job’s limit. Above 30, use the same value to stage, compare and check the preview. Changing a staged file invalidates the comparison.
- `--max-credit-micro-usd` checks the estimate for one run. The longer preview requires it. This local check can’t set an account spending limit.

**Already used TanStack Intent or the HTTP demo?** [Compare the saved `route-demo-1` forecast](../examples/bring-a-job/README.md#compare-a-forecast-saved-through-http). Skip the `demo-1` exercise below.

No calculation yet? [Run the stock forecast](../examples/first-worker-package/README.md#forecast-stock-for-a-serverless-app) with `--init --forecast`. Expect 623 stockouts in 10,000 simulated months. To stage it from the folder that contains `forecast-worker/`, replace the `npx` command in the staging block with `(cd ./forecast-worker && npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --stage-job demo-1 measure "$stage" < sample.json)`. Keep the `&&` after it. For the comparison, read `./forecast-worker/sample.json`. If each block runs in a fresh shell, print `$scratch` after staging and set `scratch` and `stage` to the same paths before each later block.

**Finished the invoice example?** From the folder that contains `invoice-worker/`, [stage and compare `demo-1`](../examples/first-worker-package/README.md#compare-the-invoice-before-choosing-a-host) with the original `sample.json`. If the comparison runs in a fresh shell, return to `invoice-worker/` and restore `scratch` and `stage` first. After a match, you can [check the cost](#check-the-cost-before-uploading-a-job) in the same shell.

For your own function, start with a completed synthetic request in a trusted `first-job/` directory. If the result is in `first-job-v2/`, [use the named worker steps](worker-function.md#stage-and-compare-a-named-worker) instead. Both queues can hold `sample-1`, and the commands below read only `first-job/`. Run these commands from its parent. Keep the original worker, source and exact input bytes. Staging runs the worker’s read-only `confirm` command, available since 0.11.0. If you use separate state, mount the original queue first.

Use a named export from one self-contained `.ts` or `.mts` file and a [small JSON object](../examples/bring-a-job/README.md#check-the-bundle) or top-level array. An array can hold 1–1,000 values of one type, either at the top level or in a field. Use numbers, strings of 1–100 UTF-16 code units, booleans or flat records with matching field names and types. For example, every item in `{"parcels":[{"grams":350},{"grams":420}]}` needs just one numeric `grams` field. Staging doesn't support `.mjs` entries or the generated CSV worker. [Check the entry](worker-function.md#can-the-function-run-on-its-own) before staging. Keep calculations that need other files or packages in the app's environment. For a different request, replace `sample-1` with its ID and `measure` with an unused job name.

**Passing a list of short strings or booleans?** [Compare a warehouse pick list](../examples/bring-a-job/README.md#compare-a-warehouse-pick-list) with the CLI from this checkout or use the npm commands below with your saved request. This needs first-worker 0.43.0 or later. With [gh-first-worker v1.16.0](https://github.com/primitivesystemsdev/gh-first-worker/blob/5701a76f890b3eee8258caf7f1d187d234d20de0/README.md#compare-a-warehouse-pick-list) or later you can stage the original list offline. Use npm with older extension versions.

For the 30-second path, stage the job in Bash or Zsh with npm 11. The review copy keeps your exact source bytes in `jobs/calculation.ts` inside an ESM package. The calculation runs in the comparison step.

The hosted limit of 256 KiB includes the `{"input":…}` wrapper and the `items` field added for a top-level array. Starting in 0.15.1, `--stage-job` checks the serialized request before writing any files. If it is too large, save a smaller sample under a new ID. Keep the original bytes for the original request.

**Passing a date range?** An object field can hold a flat record, as in `{"period":{"from":"2026-11-01","to":"2026-12-01"}}`. First Worker 0.47.0 can save this input but can’t stage it. Keep your original worker. Use the npm commands below with the saved ID and unchanged file. Skip setup and submission.

If your installed gh-first-worker supports your input, [stage and compare with GitHub CLI](#stage-and-compare-with-github-cli) instead.

#### Compare sample-1 locally

Use the ID you saved. Replace `sample-1` below with `report-1` if that was your request. For the [latency report](worker-function.md#start-a-report-inside-your-app-without-cloning), stay in the original `latency-report/` with `first-job/`, `report.mts` and `sample.json`. Use Bash or Zsh and npm 11 with permission to download First Worker. The first command checks the input and the export saved in `first-job/job.json` against the completed request. It makes a copy for review without rerunning the report. Leave `report.mts` where it is.

```sh
umask 077
scratch=$(mktemp -d "${TMPDIR:-/tmp}/bring-job.XXXXXXXX") &&
stage="$scratch/review" &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --stage-job sample-1 measure "$stage" < sample.json &&
cat "$stage/jobs/"*
```

**Stop on any error. Read all three files.** Check for secrets, network calls and file access. The next command runs the staged calculation with your normal permissions. Continue in the same terminal only if you trust all of it.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --compare-job "$stage" < sample.json
```

For the default name, expect `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. If you chose a different name, require that exact `job` instead. Stop on any error or [`hostedTrialIssue`](#if-a-match-shows-hostedtrialissue). This comparison stops at 30 seconds. If you hit that limit, skip the preview. [Stage it again with a longer limit](../examples/first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds) in a fresh path. To stay within 30 seconds, finish a smaller synthetic input locally under a new ID, then stage that request.

For the latency report, a match means the staged code reproduced the saved answer locally. Nothing was uploaded. Stop here or [check the cost of one attempt](#check-the-cost-before-uploading-a-job) with this stage. Keep `sample-1` as the local ID.

#### If a match shows hostedTrialIssue

With first-worker 0.71.0 or [gh-first-worker v1.17.0](https://github.com/primitivesystemsdev/gh-first-worker/releases/tag/v1.17.0), a match still exits 0. If the JSON includes `hostedTrialIssue`, stop before building or uploading.

- For `null-result`, return a value such as `{ found: false }`.
- For `artifact-reference`, rename an ordinary top-level `artifactId` label to `sourceId`. Keep real files out of this trial.

Keep the saved job. Make the change in [a worker with an unused name](worker-function.md#run-an-edited-or-second-function), then [compare a fresh sample](worker-function.md#stage-and-compare-a-named-worker).

#### Stage and compare with GitHub CLI

**Lost the staging reply?** [Check the existing directory](#did-github-cli-finish-staging) before running anything from it.

These commands use the 30-second default. For a 45-second report, [choose a longer timeout before staging](#take-the-finished-calculation-to-a-serverless-app).

Use macOS or Linux with gh-first-worker [v1.6.0](https://github.com/primitivesystemsdev/gh-first-worker/blob/d155df1eab39871637c40c7fc1c470c2c4e9fbb5/README.md#try-a-finished-report-as-a-primitive-job), [v1.7.0](https://github.com/primitivesystemsdev/gh-first-worker/blob/c5898314fbe5a21f2b78366edaea517e7485e34d/README.md#try-a-finished-report-as-a-primitive-job) or later. Start after `sample-1` succeeds. By default staging reads `first-job/`. For `first-job-v2/` on v1.8.0 or later, add `--name v2` immediately after `"$stage"` on the `stage` line only. For a named worker on older versions, [use the npm steps](worker-function.md#stage-and-compare-a-named-worker).

Your working directory needs the original worker and `sample.json` with the exact bytes you saved. The worker must be one you trust and include `confirm`. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x, and check the [source and input limits](#take-the-finished-calculation-to-a-serverless-app) first.

```sh
gh first-worker --help
```

Look for `stage`, `compare` and `check-preview`. If they're missing, leave your version in place and use the npm commands above. For a new install, [review v1.37.0](worker-function.md#try-your-function-before-setup). Keep the printed temporary path private so you can check the same copy after an interruption.

Staging runs your worker's `confirm` command. Comparing runs the calculation. Both run locally with your permissions, without a sandbox. No Primitive account or npm download is needed for these two steps. Start in Bash or Zsh.

```sh
umask 077
scratch=$(mktemp -d "${TMPDIR:-/tmp}/bring-job.XXXXXXXX") &&
stage="$scratch/review" &&
printf '%s\n' "$scratch" &&
gh first-worker stage sample-1 measure "$stage" < sample.json &&
cat "$stage/package.json" "$stage/comparison.json" "$stage/jobs/"*
```

##### Compare the staged job

**Stop and read every file.** If you trust the code, compare it in the same terminal.

```sh
gh first-worker compare "$stage" < sample.json
```

Expect `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. Stop on any error or [`hostedTrialIssue`](#if-a-match-shows-hostedtrialissue). With older versions, check the saved answer for those cases yourself. Keep this terminal open and leave the staged files unchanged for the cost check below. That step still needs the standalone CLI and an npm download for the builder.

#### Did GitHub CLI finish staging?

Wait for staging to stop. From the original trusted app, use the private folder printed before the interruption. If you closed the terminal, set `scratch` to that exact path and run `stage="${scratch:?}/review"`. Stop if you can’t identify it or `gh first-worker --help` lacks `check-stage`.

With [v1.37.0](https://github.com/primitivesystemsdev/gh-first-worker/blob/e17e8036a2c1b5e43f90048767ea944c71c13bcb/README.md#did-staging-finish), change only `stage` to `check-stage` in the original command. Keep the ID, job name, input bytes and any `--name` and `--timeout-seconds` options.

```sh
gh first-worker check-stage sample-1 measure "${stage:?}" < sample.json
```

This runs the original worker’s `confirm` and checks all five files without running the copy. Stop on any error or mismatch. A match can’t tell you who created the files or whether imports work. Read the files. If you trust them, run only the [compare command](#compare-the-staged-job).

### Check the cost before uploading a job

These commands use the 30-second default. For a 120-second match, [continue with your existing stage](../examples/bring-a-job/TERMINAL.md#start-with-the-local-match).

Stay in the same terminal. Use Node 24.24+ on 24.x, npm 11 and the [verified CLI 0.2.0](https://primitivesystems.dev/docs/install) installed in a separate project. Replace the example CLI path below. The npm command downloads the builder and its platform binary. Review those packages before you proceed. Validation and the dry run build locally.

Use the job name from the comparison. For example, if `sample-1` matched as `latency`, both commands need `jobs/latency.ts`. The block reads that path from the staged name and refuses to replace saved previews. If both previews already exist for this match, skip to the limit check.

```sh
cli=/absolute/path/to/cli-project/node_modules/.bin/primitivectl
(
  set -C
  unset CDPATH
  test -x "$cli" && test "${stage:?}" = "${scratch:?}/review" || exit 1
  entry=$(node --input-type=module -e '
    import { readFileSync } from "node:fs";
    const { name } = JSON.parse(readFileSync(process.argv[1], "utf8"));
    if (typeof name !== "string" || !/^[a-z][a-z0-9-]{0,30}$/.test(name) || name === "calculation") process.exit(1);
    console.log("jobs/" + name + ".ts");
  ' "$stage/comparison.json") || exit 1
  test -f "$stage/$entry" || exit 1
  npm install --prefix "$stage" --workspaces=false --ignore-scripts --include=optional --no-save --package-lock=false esbuild@0.28.2 &&
  (cd "$stage" && "$cli" validate "$entry" --json) > "$scratch/validate.json" &&
  (cd "$stage" && "$cli" deploy --dry-run "$entry" --json) > "$scratch/preview.json"
)
```

Stop on any error. Keep the stage and the two JSON files together and private. To check the reservation for one run, choose a limit in microdollars. This example sets it to one US cent.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.71.0 --check-preview "$stage" "$scratch/validate.json" "$scratch/preview.json" --max-credit-micro-usd 10000
```

With gh-first-worker v1.6.0 or later, you can replace that npm command with this one after validation and the dry run succeed. It makes the same checks offline without running the report.

```sh
gh first-worker check-preview "$stage" "$scratch/validate.json" "$scratch/preview.json" --max-credit-micro-usd 10000
```

In our [stock forecast](../examples/first-worker-package/README.md#forecast-stock-for-a-serverless-app) test the preview reserved 9,000 microdollars. A limit of `9000` passed. Changing just the limit to `8999` stopped the check. Use the estimate from your files. A failed check can also mean a changed file, price revision or reservation. Read the message before changing the limit.

The [bundle check](../examples/bring-a-job/README.md#check-the-bundle) expects the original 30-second job with one attempt. The two saved estimates must agree on a 90-second reservation and show no added cost to deploy. The check reads local records. It cannot check a live balance, enforce a spending limit on the service or authorize an upload.

### Try your 90-second report on Primitive

Run the same report twice on your development machine. Save your function’s answer, then check that the reviewed Primitive job reproduces it. No account, upload or credit needed.

**Resuming?** After any submission attempt, [read the original records](../examples/bring-a-job/TERMINAL.md#read-the-original-records) only. Lost the upload reply? [Check deployment history and the active version](../examples/bring-a-job/TERMINAL.md#check-an-interrupted-upload). Already matched locally at 120 seconds? [Keep that stage](#compare-one-hosted-answer). Tried staging? [Check the existing copy](#check-the-existing-stage). Tried saving? Skip setup and use `confirm` below.

Use a named export from one `.ts` or `.mts` file without runtime imports, network, database or file access. Prepare a [synthetic `sample.json`](../examples/bring-a-job/README.md#input-and-result-limits) your function accepts. Keep the wrapped input within 256 KiB and the non-null inline JSON answer within 64 KiB.

**Check the sample and export.** Start in your app package on private persistent disk. Use Bash or Zsh on macOS or Linux, Node 24.24+ on 24.x or 26.15.1+ on 26.x and npm 11. Get approval for downloads. Set `entry` to your function. Keep the path quoted, especially in Next.js route folders. These checks run no app code and create no queue.

```sh
entry='./src/report.mts#buildReport'
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.102.0 --check-stage-input < sample.json &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.102.0 --check-entry "$entry"
```

Stop unless both exit 0 with `"ok":true` and [`Static ESM link passed`](worker-function.md#can-the-function-run-on-its-own). Keep lists unchanged even for `"inputEnvelope":"items"`. If a millisecond timestamp [exceeds the input limits](../examples/first-worker-package/README.md#will-the-hosted-trial-accept-this-sample), try an ISO string only if the function accepts it. Changed a saved sample? Use a new file and ID.

**Save one answer.** Stop if `first-job/` exists. With approval, create it in this shell. Skip the printed `demo-1` example.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.102.0 --init --from "${entry:?}"
```

Review `first-job/job.json` and your source for `import()`, `require()` and side effects. Get approval to load the module. This runs top-level code with your permissions.

```sh
node first-job/worker.mjs check-module
```

Only after `{"status":"loaded"}` and exit 0, save once with approval.

```sh
node first-job/worker.mjs request report-1 < sample.json
```

**Check the save**, even after a lost reply. Never resubmit to check. Keep the original trusted worker, disk, ID and exact input bytes. Replace `first-job/`, `report-1` and `sample.json` throughout if different.

```sh
node first-job/worker.mjs confirm report-1 < sample.json
```

Check the ID and `status`. [Stop on error, wrong ID, missing status or `conflict`](first-worker.md#did-my-request-save), even at exit 0. For `succeeded`, skip to `result-checked`. For `pending`, run with your permissions only after approval and with no active worker.

```sh
node first-job/worker.mjs work-checked report-1 --timeout-ms 120000 < sample.json
```

After an error, timeout or lost reply, return to `confirm`. Once you see `succeeded`, check the saved answer against what you expect.

```sh
node first-job/worker.mjs result-checked report-1 < sample.json
```

Stop on error or an unexpected answer.

**Preview the staged files.** If staging may have started, [check the existing copy](#check-the-existing-stage) instead. Otherwise, stay in the trusted app with the original trusted worker and input. Use a worker generated by 0.20.0 or later. For `first-job-v2/`, insert `--name v2` before `--timeout-seconds` when planning, staging and checking. This runs the worker's `confirm` and `result-checked`, checks the entry for static runtime imports and checks that the saved answer can be returned inline. It doesn't run the calculation, create review files or upload anything. npm may download and cache the package.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.102.0 --plan-stage report-1 measure --timeout-seconds 120 < sample.json
```

Expect exit 0 and one JSON line with `"stop":true`, `"stagingAuthorized":false`, `"submissionAuthorized":false` and `"timeoutSeconds":120`. It also lists `inlineBytes` and each planned file's path, size and SHA-256. On error, keep the original request and don't resubmit. Check the ID and exact input bytes. If the entry needs runtime imports or the answer can't be returned inline, keep the report on your local worker.

Stop and review the plan. It doesn't compare staged code or approve staging, deployment, sending input or spending credit. Get approval before staging.

**Stage the job.** Use a private persistent directory outside Git and synced storage in place of `$HOME` if needed. Keep the printed path. If staging may have started, skip this block.

```sh
umask 077
local_id=report-1
scratch=$(mktemp -d "${HOME:?}/measure.XXXXXXXX") &&
printf 'Keep this scratch directory: %s\n' "$scratch" &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.102.0 --stage-job "${local_id:?}" measure "$scratch/review" --timeout-seconds 120 < sample.json
```

#### Check the existing stage

Already matched locally? [Keep that result](#compare-one-hosted-answer). Already built? Keep the build and check the original records. This file check works only before building.

Stay in the app package. After an interruption, wait for staging to stop. Restore `scratch` to the printed path and `local_id` to the original ID (`report-1` here, `demo-1` in the [printed steps](worker-placement.md#where-should-a-90-second-report-run)). Stop if unsure. Keep any `--name v2` and the original input file. This check runs no staged code.

```sh
stage= &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.102.0 --check-stage "${local_id:?}" measure "${scratch:?}/review" --timeout-seconds 120 < sample.json &&
cat "$scratch/review/jobs/"* &&
stage="$scratch/review"
```

**Stop unless all five files match and `from` names the right worker.** Matching contents alone can’t identify the request. Read all three job files. Check for 120 seconds and one attempt. Get separate approval to run the reviewed copy with your permissions in this shell.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.102.0 --compare-job "${stage:?}" --timeout-seconds 120 < sample.json
```

Expect `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. Stop on any error or [`hostedTrialIssue`](#if-a-match-shows-hostedtrialissue). A match verifies one answer locally. Nothing was uploaded. You can stop here.

#### Compare one hosted answer

Require `matchesSavedResult: true` at 120 seconds and no `hostedTrialIssue`. Keep the same shell, stage and input. If you need the offline estimate, run only the **build** block in the [120-second guide](../examples/first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds). At `usage-usd-1`, one attempt reserves 180 seconds, or $0.018. This sets no spending cap.

Stop here unless you want a paid run. [Get the terminal helper and save the answer](../examples/bring-a-job/TERMINAL.md#get-the-terminal-helper) before signing in. Set `worker`, `local_id` and `input_file` to the originals. Use a [development project with TypeScript deployments enabled](#check-a-development-project-before-uploading) and workspace credit. Get approval to deploy, then separate approval to send the input and spend credit.

After any submission attempt, [read the same run](../examples/bring-a-job/TERMINAL.md#read-the-original-records). Only `matched` confirms the answer. Never resubmit to check.

### Decide whether to move this calculation

**Already tried to submit?** Wait for the writer to stop. Set `records` to the original private folder and [check the approved review digest](../examples/first-worker-package/README.md#recover-a-saved-run-id-after-a-lost-reply) using First Worker 0.71.0 with `--expect-review`. Stop on mismatch. Older `gh first-worker inspect-trial "$records"` commands check the folder alone. An accepted receipt confirms only a private run ID. [Read the original records](../examples/bring-a-job/TERMINAL.md#read-the-original-records) and require `matched` to verify the answer.

A match covers this input on your machine. A hosted job starts with a new request and never reads your SQLite queue. Before uploading anything, [simulate a lost reply with your saved answer](../examples/bring-a-job/README.md#rehearse-a-lost-reply-offline) or [test the server-side handoff](../examples/bring-a-job/README.md#did-the-deployed-calculation-match) with simulated responses first. Before you [connect the app](../examples/bring-a-job/README.md#connect-the-app), check four things.

- The staged job defaults to 30 seconds and one attempt. The local worker accepts up to 256 KiB each way. Staging checks that the saved result fits in 64 KiB of UTF-8 JSON. For a hosted run, keep the request including its `input` wrapper within 256 KiB. For longer work, use a development project and [stage again with `--timeout-seconds`](../examples/first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds), up to [one hour per attempt](worker-placement.md#choose-where-the-job-runs).
- The parser and schema come from one sample. Tighten both for your real inputs. Test valid and invalid inputs and validate again after editing.
- A hosted job can’t call an API or query your database. Read the data in your app and send only the fields the calculation needs. If the local input is a top-level array, the hosted job takes it as `items`. The invoice becomes `{"items":[50,75,125]}` and the function still receives `[50,75,125]`.
- Get approval to upload the code and set the active version. Ask separately before sending input or spending workspace credit on [one development run from the terminal](../examples/bring-a-job/TERMINAL.md).

#### Check a development project before uploading

The local match and [cost check](#check-the-cost-before-uploading-a-job) need no account. You can stop there. For one hosted run, review [pricing](https://primitivesystems.dev/pricing) and [limits](https://primitivesystems.dev/limits) first.

1. Use your verified account or [sign up](https://primitivesystems.dev/signup) and verify your email. In the [console](https://primitivesystems.dev/console), create or select an empty project and choose **development**. A **Saved trial** is read-only.
2. Only the workspace owner can open **Settings**. Under **Projects**, look for “TypeScript deployments enabled for this workspace.” Adding credit won’t unlock a CSV-only workspace. Check that the project is active and enough credit is available. Copy **Workspace ID** at the top and **Project ID** under **Projects**.
3. Keep the original stage. Skip the quickstart’s report starter. The [terminal guide](../examples/bring-a-job/TERMINAL.md#check-the-destination-before-you-deploy) uses a separate `read,deploy` CLI grant. The first offline preview can pass with no destination. Before uploading, [check the fresh development preview](../examples/first-worker-package/README.md#check-which-project-would-receive-the-job) with npm first-worker 0.71.0 or gh-first-worker v1.12.2. Pass `--development-project` last, after the credit limit.
4. Only after approval to spend credit, have the owner choose **Read and run** under **Settings → API keys → Key permissions** in development and select **Issue key**. Sign in again if prompted. Use **Read only** to check the result. Keep keys out of chat, logs and client code.

To write the adapter yourself, [compare the same function with an SDK job](../examples/own-function/README.md#compare-the-same-report-with-the-typescript-sdk). Check its parser, cancellation and output locally, then verify the bundle before deciding whether to deploy it.

---

[First worker guide](first-worker.md) · [Check a saved request](first-worker.md#did-my-request-save)
