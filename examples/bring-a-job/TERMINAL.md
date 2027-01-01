# Does the hosted job return the same answer?

Start with a finished TypeScript calculation. Use the result you already saved as the test for one development run. You can do this without cloning the examples repository.

**Already tried to submit, even if you got no reply?** [Read the original records](#read-the-original-records). Don't submit again. If you lost an upload reply **before any run attempt**, [check the recorded version](#check-an-interrupted-upload).

**Only the terminal review reply went missing?** If you never tried to submit, [recover the saved review](#recover-the-terminal-review). Skip setup and deployment.

## Start with the local match

Already matched your own job? Keep that stage. Before installing the builder, [check the saved answer with Node alone](README.md#check-the-input-and-result) or [rehearse a lost reply offline](README.md#rehearse-a-lost-reply-offline) with the same sample. If you need the offline build and preview check, use the [30-second default](../first-worker-package/README.md#check-a-30-second-job-locally) or the build step for [longer jobs](../first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds). Use your staged entry in place of `jobs/measure.ts` and keep the original timeout. This example uses `measure` at 120 seconds with one attempt.

Continue only after `matchesSavedResult` is `true` for your job and the offline previews match the three staged files. Keep the same app, saved request, input bytes, `validate.json` and verified [CLI 0.2.0](https://primitivesystems.dev/docs/install). Keep `stage` at `$scratch/review` through deployment.

Use synthetic data. Both the original input and the wrapped request must fit in 256 KiB. The answer must be non-null inline JSON up to 64 KiB with no artifact reference. Anyone who can read the project may see run details.

You'll need Bash or Zsh on macOS or Linux, Node 24.24 or newer on 24.x, one operator and a private persistent disk. For the hosted steps you'll need a verified account and workspace credit. Pick an empty development project with code deployment enabled. The [free CSV example](https://primitivesystems.dev/try) runs a preset job. A claimed trial stays read-only.

Run one block at a time in a private terminal with tracing off. Stop on unexpected output or errors. These instructions were tested offline with a real CLI preview and simulated service replies. A local match doesn't guarantee a hosted match or a finish within the staged timeout.

### Reuse the npm forecast

Use this after a successful [npm CLI forecast preview](README.md#check-the-npm-forecast) for `demo-1` in `review/`. Skip it for other jobs.

**Already tried to upload or submit, or unsure?** Stop. Check the active version in the project after a possible upload. After any submission attempt, [read the original records](#read-the-original-records).

**Have an approved copy of First Worker 0.81.0?** In Bash or Zsh, set `first` to its absolute path. Keep the quotes in case the path has spaces. Skip the two install blocks.

```sh
first="/absolute/path/to/node_modules/.bin/primitive-first-worker"
```

**Used npx for the forecast?** It may have left you without a local command. Make an empty private folder outside the app and the stage. Keep it off synced drives. This first step works offline.

```sh
unset first first_home
first_home=$(mktemp -d "${HOME:?}/first-worker.XXXXXXXX") &&
first_home=$(cd "$first_home" && pwd -P) &&
printf '%s\n' "$first_home"
```

**Get permission before the next block.** It uses npm 11 to download the pinned package without running install scripts. It sets `first` only if the install succeeds.

```sh
(
  cd "${first_home:?}" || exit 1
  contents=$(ls -A) && [ -z "$contents" ] && npm --version | grep -q '^11\.' ||
    { echo 'Stop. Use the new empty folder and npm 11.' >&2; exit 1; }
  npm install --prefix "$first_home" --global=false --workspaces=false --ignore-scripts --no-save --package-lock=false --no-audit --no-fund --fetch-retries=0 @primitivesystemsdev/first-worker@0.81.0
) &&
first="$first_home/node_modules/.bin/primitive-first-worker"
```

If the install fails, stop and keep the folder. Don't rerun the block. After it succeeds, save the printed folder path. In a new shell, set `first` as you would for an approved copy.

**With either copy**, set the absolute path to the original private forecast folder. Use directories without symlinks. The following checks work offline.

```sh
forecast="/absolute/path/to/forecast-worker"
test -x "${first:?}" &&
test "$(node -p 'require(process.argv[1]).version' "${first%/.bin/*}/@primitivesystemsdev/first-worker/package.json")" = 0.81.0 &&
ls -l "${forecast:?}"
```

Stop if any step fails or the folder is empty. Look for `validate.json` and `preview.json` next to `review/`.

- **Both present.** If you used `mode=terminal` or already copied the files, skip the copy and run the recheck below.
- **Neither present.** If you used `mode=check`, copy the files once from the folder printed by that check.
- **Partial, empty or unexpected files.** Stop and keep the originals. Don’t combine previews from different checks.

**Only for `mode=check`.** Replace `bundle-check.XXXXXXXX` with that exact folder name.

```sh
(
  previews="${forecast:?}/bundle-check.XXXXXXXX"
  umask 077
  set -C
  [ -d "$previews" ] && [ ! -L "$previews" ] && cd "$forecast" || exit 1
  for file in validate.json preview.json; do
    [ -f "$previews/$file" ] && [ ! -L "$previews/$file" ] && [ -s "$previews/$file" ] &&
      [ ! -e "$file" ] && [ ! -L "$file" ] ||
      { echo "Stop. Check $file in both folders." >&2; exit 1; }
  done
  "${first:?}" --check-preview "$forecast/review" "$previews/validate.json" "$previews/preview.json" &&
  cat "$previews/validate.json" > validate.json &&
  cat "$previews/preview.json" > preview.json
)
```

**Recheck the saved previews in either layout.** Run this from the same shell.

```sh
cd "${forecast:?}" &&
scratch=$(pwd -P) &&
stage="$scratch/review" &&
(
  for file in validate.json preview.json; do
    [ -f "$file" ] && [ ! -L "$file" ] && [ -s "$file" ] ||
      { echo "Stop. $file is missing, empty or a link." >&2; exit 1; }
  done
  "${first:?}" --check-preview "$stage" "$scratch/validate.json" "$scratch/preview.json"
)
```

Expect exit 0 and `Both offline previews match the 3 staged files for measure.` A match checks local files only. Get separate approval for uploading code and running a job.

Stay in this folder and shell. The original `demo-1` result has 623 stockouts in 10,000 simulated months.

## Get the terminal helper

**Using the [Next.js actions](../next-hosted-report/README.md#prepare-your-report-once)?** For a matched stage of 30 to 120 seconds, skip this download. [Save the answer](#save-the-answer) with `trial=''`. After an approved deployment, return to the app guide. Never submit from both places.

With permission, download the [eleven-file archive](https://github.com/primitivesystemsdev/examples/releases/tag/hosted-trial-893f532f). It includes SDK 0.2.3, a lost-reply rehearsal and the [review recovery steps](RECOVER-REVIEW.md). The reader can show the verified charge with the answer. Expect `OK` before extraction. Stop on any error. If the directory exists, use a fresh path for `tools` and the same path wherever you see `$HOME/hosted-trial-tools-893f532f` below. Keep each folder intact.

```sh
(
  umask 077
  tools="$HOME/hosted-trial-tools-893f532f"
  zip="$tools/hosted-trial-runtime.zip"
  mkdir -m 700 "$tools" &&
  curl -qfsSL --proto '=https' --proto-redir '=https' -o "$zip" 'https://github.com/primitivesystemsdev/examples/releases/download/hosted-trial-893f532f/hosted-trial-runtime.zip' &&
  printf '%s  %s\n' 4e5b43ad33d0383d6b77884281c19a8574ca33a5edfc6c091240cfc01165d7c7 "$zip" | shasum -a 256 -c - &&
  unzip -q "$zip" -d "$tools"
)
```

For the file list and individual hashes, see [SOURCES.json](https://github.com/primitivesystemsdev/examples/releases/download/hosted-trial-893f532f/SOURCES.json) (SHA-256 `a9253ccf10d0da711737353302a96a071b32e31865188fa47a7ab189063400ed`).

Already have the [49893afe ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/hosted-trial-49893afe) (SHA-256 `f1f46d95269ffdf91873475a23d9d6ba7501345357ad857e2108de6f3ea3ab41`)? Keep using it to read your original records. It lacks the new preflight hints. Never submit again to get a hint.

## Save the answer

From the app root in the same shell, edit this block once. For the Next.js actions, replace the entire `trial=...` line with `trial=''`. Use your original worker, ID and input bytes, even for a top-level list. For `--name v2`, set `worker="$app/first-job-v2/worker.mjs"`. The comparison doesn't store the request ID. Pick your own credit limit in whole micro-USD before checking the estimate. For example, a 30-second job at the saved rate needs 9,000.

**Keep the ID you checked.** If you already set `local_id` in this shell, confirm it matches the original request. Otherwise set it before the block below.

- Used the steps printed by `--init --from`? Stay in your app and set `local_id=demo-1`. The npm forecast and invoice also use `demo-1` from `forecast-worker/` and `invoice-worker/`.
- Followed [Check the module and save one report](../first-worker-package/README.md#check-the-module-and-save-one-report)? Set `local_id=report-1`.
- Used another ID? Set `local_id` to that exact value. If unsure, stop and check your original receipt. Never try another ID to make a check pass.

Set the CLI path and a new private records path outside Git and synced folders, with no symlinks. Keep the absolute paths, including `$scratch`, for recovery. No account, project or key is needed yet.

```sh
umask 077
set +x
unset JOBS_API_KEY job_name job_seconds job_cost reviewed_files
app=$(pwd -P)
worker="$app/first-job/worker.mjs"
input_file="$app/sample.json"
max_credit=18000
cli='/absolute/path/to/node_modules/.bin/primitivectl'
trial="$HOME/hosted-trial-tools-893f532f/hosted-trial/examples/bring-a-job/terminal.mjs"
records="$HOME/measure-trial"
```

Read the saved answer without running the calculation again. Two exports can agree on one sample. The first check compares your worker’s recorded source hash and named export with the staged source and wrapper, even after the build adds files. On a failed read, check the original ID, worker and input file. Don't save a new request. If the records directory already exists, stop and check what's in it.

```sh
(
  set -eC
  test -n "${local_id:-}" || { echo "Stop. Set local_id from your original request." >&2; exit 1; }
  test -x "$cli"
  test -z "${trial?}" || test -f "$trial"
  test -f "$worker"
  test "$stage" = "${scratch:?}/review"
  test -s "$stage/comparison.json"
  test -s "$scratch/validate.json"
  test -s "$scratch/preview.json"
  node -e '
    const {readFileSync, lstatSync} = require("node:fs")
    const {dirname, join} = require("node:path")
    const {hash} = require("node:crypto")
    const [worker, stage] = process.argv.slice(1)
    const read = path => {
      if (!lstatSync(path).isFile()) process.exit(1)
      return readFileSync(path)
    }
    try {
      if (!lstatSync(stage).isDirectory() || !lstatSync(join(stage, "jobs")).isDirectory()) process.exit(1)
      const {spec, sha256} = JSON.parse(read(join(dirname(worker), "job.json")))
      const proof = JSON.parse(read(join(stage, "comparison.json")))
      const fn = spec.split("#")[1]
      if (!fn || typeof proof.name !== "string" || !/^[a-z][a-z0-9-]{0,30}$/.test(proof.name) || proof.sourceSha256 !== sha256) process.exit(1)
      const entry = read(join(stage, "jobs", proof.name + ".ts"))
      if (hash("sha256", read(join(stage, "jobs/calculation.ts"))) !== sha256 ||
          hash("sha256", entry) !== proof.entrySha256 ||
          !entry.toString().startsWith(`import { ${fn} as calculate } from "./calculation.ts";\n`)) process.exit(1)
    } catch { process.exit(1) }
  ' "$worker" "$stage" || { echo 'Stop. Check the original worker, export and stage.' >&2; exit 1; }
  answer=$(node "$worker" result-checked "${local_id:?}" < "${input_file:?}") || exit 1
  mkdir -m 700 "${records:?}" || exit 1
  cp "$stage/comparison.json" "$records/"
  printf '%s\n' "$answer" > "$records/result.json"
  shasum -a 256 "${input_file:?}" "$stage/comparison.json"
)
```

Keep both hashes and the original worker. From the app root, choose one copy of First Worker for this check and the later npm destination check.

- **`first` passed the [0.81.0 check](#reuse-the-npm-forecast).** Run both blocks as written. They need no download.
- **Already have 0.61.1 or 0.81.0 installed?** Set `first` to the quoted absolute path to its `node_modules/.bin/primitive-first-worker`.
- **No installed copy?** With permission and npm 11, replace `"${first:?}"` in both blocks with `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.61.1`.

Check the original input, saved answer, stage and both offline previews. The last flag applies only when `trial` names the terminal helper. Stop unless the job, timeout and estimate match your review. This reads local files and grants no approval.

```sh
unset job_name job_seconds job_cost reviewed_files
matched=$("${first:?}" --trial-settings \
  "${scratch:?}" "${records:?}" "${input_file:?}" \
  --max-credit-micro-usd "${max_credit:?}" ${trial:+--terminal}) &&
reviewed_files=$(shasum -a 256 "${input_file:?}" "${stage:?}/comparison.json" "${records:?}/result.json") &&
IFS=' ' read -r job_name job_seconds job_cost <<< "$matched" &&
printf '%s, %s seconds, %s micro-USD of credit\n' "$job_name" "$job_seconds" "$job_cost"
```

**Using the Next.js actions with `trial=''`?** Stop on any error. If all checks passed, keep these records and [check the destination](#check-the-destination-before-you-deploy).

**Did the terminal check reject `result.json`?** Keep the file. The helper needs the saved bytes with at most one final newline. Even pretty-printing changes them. After any possible submission, [read the original records](#read-the-original-records) only.

**Terminal only.** Before any upload, use the verified ZIP in the same shell to check the worker’s answer against the stage. This stays offline and doesn't print the answer or run the calculation again.

```sh
(
  set +x
  unset JOBS_API_KEY
  if [ -z "${trial?}" ]; then
    : "${reviewed_files:?Stop. Check the saved answer and estimate first.}"
    echo 'Next.js actions selected. Skip the terminal helper.'
    exit 0
  fi
  set -o pipefail
  helper="${trial:?}"
  node "${worker:?}" result-checked "${local_id:?}" < "${input_file:?}" |
    node "${helper%/*}/check-answer.mjs" "${stage:?}" "${input_file:?}"
)
```

Stop on error. Exit 0 with `"mode":"local"` confirms the saved answer matches the stage. It leaves `result.json` unchanged. If the estimate passed, keep these records and continue. If the terminal check rejected `result.json` before any upload attempt, change only `records` to an unused path and repeat from “Read the saved answer” through the estimate.

## Check the destination before you deploy

First [save and check the answer](#save-the-answer). Keep the original `$scratch/preview.json`. It can pass the local checks even if it has no destination.

You can stop at the estimate. For a hosted run, review [pricing](https://primitivesystems.dev/pricing) and [limits](https://primitivesystems.dev/limits). If you choose to proceed, use your verified account or [sign up](https://primitivesystems.dev/signup) and verify your email. Follow only the project setup step in the [quickstart](https://primitivesystems.dev/docs).

Use an empty development project with deployment enabled and enough workspace credit. Copy both IDs from Settings and choose an unused profile name. Save these values for recovery. Never paste a key into this block.

```sh
upload_profile=measure-upload
export JOBS_API_URL=https://primitivesystems.dev JOBS_ENVIRONMENT=development
export JOBS_WORKSPACE_ID='WORKSPACE_ID' JOBS_PROJECT_ID='PROJECT_ID'
```

The next three blocks contact Primitive. Use a fresh [CLI profile](https://primitivesystems.dev/docs/cli) for this upload. The default login lacks `deploy`. Keep the same shell, profile, session and stage through activation.

```sh
test -n "${job_name:?}" && test -n "${job_seconds:?}" &&
"$cli" login --profile "${upload_profile:?}" --project "${JOBS_PROJECT_ID:?}" --environment development --scopes read,deploy --json
```

A pending login exits 1. Check the project, environment and scopes at [Connect your CLI](https://primitivesystems.dev/device) before approving the `userCode` you just received. Replace `OP_ID` with the returned `operationId`. Resume only that pending operation. Stop on denial or expiry.

```sh
"$cli" resume OP_ID --profile "${upload_profile:?}" --wait 90 --json
```

Wait for `approved`. If still pending, resume the same operation. The next block checks the connected profile against **both** IDs before creating a development preview. The preview alone can omit the workspace. No run key is needed.

```sh
(
  set -eC
  set -o pipefail
  unset JOBS_API_KEY
  test "${JOBS_API_URL:?}" = https://primitivesystems.dev
  test "${JOBS_ENVIRONMENT:?}" = development
  "${cli:?}" doctor --connect --profile "${upload_profile:?}" --json |
    node -e '
      function stop(message) { console.error("Stop before preview. " + message); process.exit(1) }
      const { JOBS_WORKSPACE_ID: workspace, JOBS_PROJECT_ID: project } = process.env
      let d
      try { d = JSON.parse(require("node:fs").readFileSync(0, "utf8")) }
      catch { stop("Check the CLI connection.") }
      if (d?.schemaVersion !== 1 || d.operation !== "doctor" || d.version !== "0.2.0" ||
          d.status !== "ok" || d.mode !== "hosted" || d.backend !== "aws" ||
          d.baseUrl !== "https://primitivesystems.dev" || d.environment !== "development" ||
          d.scope?.backend !== "aws" || d.scope.environment !== "development")
        stop("Check the signed CLI and development profile.")
      if (!/^ws_[a-f0-9]{32}$/.test(workspace) || !/^prj_[a-f0-9]{32}$/.test(project) ||
          d.workspaceId !== workspace || d.projectId !== project || d.scope.projectId !== project)
        stop("Check the workspace and project IDs in Settings.")
      function timestamp(s) {
        if (typeof s !== "string" || !/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(s)) return NaN
        const day = s.slice(0, 10)
        return Number.isFinite(Date.parse(s)) && new Date(day).toISOString().startsWith(day) ? Date.parse(s) : NaN
      }
      const now = Date.now()
      if (!Array.isArray(d.scopes) || d.scopes.length !== 2 ||
          !d.scopes.includes("read") || !d.scopes.includes("deploy") ||
          !(timestamp(d.observedAt) <= now && (d.expiresAt === null || timestamp(d.expiresAt) > now)))
        stop("Use an active grant with only read and deploy.")
    ' || exit 1
  cd "${stage:?}"
  "$cli" deploy --dry-run "jobs/${job_name:?}.ts" --profile "${upload_profile:?}" --project "${JOBS_PROJECT_ID:?}" --json > "${records:?}/preview.json" &&
    printf '%s\n' "Development profile matched. Preview saved."
)
```

Stop unless you see `Development profile matched. Preview saved.` Keep any partial file. Back in the app, choose **one** check. Keep `--development-project` last. If your version rejects the flag, stop. Only the deploy preview needs a destination. The earlier validation can have a blank target.

With GitHub CLI, use your installed gh-first-worker if it supports `--development-project` (v1.12.0 or later). You can keep [v1.12.2](https://github.com/primitivesystemsdev/gh-first-worker/releases/tag/v1.12.2). For a new install, [review the latest release](https://github.com/primitivesystemsdev/gh-first-worker/releases/latest) and pin its tag.

```sh
cmp "$stage/comparison.json" "$records/comparison.json" &&
gh first-worker check-preview "$stage" "$scratch/validate.json" "$records/preview.json" --timeout-seconds "${job_seconds:?}" --max-credit-micro-usd "${max_credit:?}" --development-project "${JOBS_PROJECT_ID:?}"
```

Or use the same First Worker copy as before, from the app root. If you chose npx, replace `"${first:?}"` again.

```sh
cmp "$stage/comparison.json" "$records/comparison.json" &&
"${first:?}" --check-preview "$stage" "$scratch/validate.json" "$records/preview.json" --timeout-seconds "${job_seconds:?}" --max-credit-micro-usd "${max_credit:?}" --development-project "${JOBS_PROJECT_ID:?}"
```

Expect exit 0 and `The saved preview targets the specified development project.` on stderr. Stop if either is missing. The check reads saved files. It can't confirm account access, plan expiry, current pricing or balance.

Open `$records/preview.json`. Check that `expiresAt` is still in the future. Confirm the project, bundle digest, job name, timeout, one attempt and the exact estimate. Inspect all three source files for secrets. At `usage-usd-1`, the 120-second example reserves 180 seconds and 18,000 micro-USD (1.8 US cents). The check sets no spending cap.

**Get approval to upload this bundle and make it active.** Activation changes the default version for new requests. Replace `PLAN_ID` with the approved `planId` from `$records/preview.json`. Use it once from this stage before `expiresAt` (15 minutes). The block rechecks your input, answer, destination, plan ID and expiry before opening a deployment receipt. The CLI checks its private plan again.

If the plan expires **before any upload attempt**, leave its records intact. In the same shell change only `records` to an unused path, for example `records="$HOME/measure-trial-2"`. Repeat [Save the answer](#save-the-answer) from “Read the saved answer” through the estimate. With the same verified session and stage, repeat the development dry run and destination check. Get approval for the new plan ID.

```sh
(
  set -eC
  approved_plan='PLAN_ID'
  cmp "${stage:?}/comparison.json" "${records:?}/comparison.json" || exit 1
  test "${reviewed_files:?}" = "$(shasum -a 256 "${input_file:?}" "$stage/comparison.json" "$records/result.json")" ||
    { echo 'Stop. The reviewed files changed.' >&2; exit 1; }
  node -e '
    const { planId, expiresAt, target } = require(process.argv[1])
    const expiry = Date.parse(expiresAt)
    if (planId !== process.argv[2] || !(expiry > Date.now()) || new Date(expiry).toISOString() !== expiresAt ||
        target?.projectId !== process.argv[3] || target.environment !== "development" ||
        target.baseUrl !== "https://primitivesystems.dev") process.exit(1)
  ' "$records/preview.json" "$approved_plan" "${JOBS_PROJECT_ID:?}" ||
    { echo 'Stop before upload. Check the approved plan ID, destination and expiry.' >&2; exit 1; }
  cd "${stage:?}"
  "$cli" deploy --apply "$approved_plan" --profile "${upload_profile:?}" --json > "$records/deployed.json"
)
```

If the upload fails or you’re unsure whether it went through, stop and [check the recorded version](#check-an-interrupted-upload). Don't repeat the upload to recreate a file.

## Review one run

Open `$records/deployed.json`. Check for `active` with the same plan, digest and project. Save the version ID. Compare the two hashes below with your original review. Stop on any change.

```sh
(
  unset JOBS_API_KEY
  cmp "$stage/comparison.json" "$records/comparison.json" &&
  shasum -a 256 "${input_file:?}" "$stage/comparison.json"
)
```

**Selected the Next.js actions with `trial=''`?** Stop here and [save the review in the app](../next-hosted-report/README.md#deploy-and-save-the-review). Resume at `schema.sql` with the existing deployment receipt. Pass `"$input_file"` to `prepare.mjs`. Skip terminal review and submission.

Prepare the local record without sending input.

```sh
(unset JOBS_API_KEY && node "${trial:?}" review "$records" "$local_id" < "${input_file:?}")
```

### Recover the terminal review

If `review` exited without showing its answer and you never tried to submit, [read the saved review offline with `--review`](RECOVER-REVIEW.md). If submission might have started, [read the original records](#read-the-original-records) instead.

The [55f3ed59 ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/hosted-trial-55f3ed59) (SHA-256 `4df900401c9664598fd34cdb3303cf06f91ae45c16917ac8dcf6469795627357`) lacks `--review`. To recover from that version, run only the [download block](#get-the-terminal-helper) in a fresh tools folder. In the original shell set `trial="$HOME/hosted-trial-tools-893f532f/hosted-trial/examples/bring-a-job/terminal.mjs"` or use your verified path. Keep `records`, both development IDs, the local ID, hashes and input unchanged.

### Check the review before submitting

Expect `prepared`. Check the IDs, version, digest, input and result hashes and estimate. Save the full `records` path and `reviewSha256` together in your private approval notes. Keep `trial.sqlite` with the original records. It holds the idempotency key. The helper checks price, available credit and the active version before submitting. Price and version can still change after those checks. Stop if you need a hard cap or version guarantee.

Stay in the same shell. The block below checks the files against the hashes saved before upload. This matters for older downloads that can submit even when the local answer has gone missing. If the paths, hashes or answer are unavailable, stop.

**Ask separately before sending this input and spending credit on one run.** After approval, use a development **Read and run** key from this project’s Settings. Inject it as `JOBS_API_KEY` through your secret manager in a private shell with tracing off. Replace `REVIEW_SHA256` with the exact approved `reviewSha256`. Submit once.

```sh
test -f "${records:?}/result.json" && test ! -L "$records/result.json" &&
current_files=$(unset JOBS_API_KEY && shasum -a 256 "${input_file:?}" "${stage:?}/comparison.json" "$records/result.json") &&
test "$current_files" = "${reviewed_files:?}" &&
node -e 'if (!process.env.JOBS_API_KEY?.trim()) { console.error("Helper not started. Export a nonempty JOBS_API_KEY."); process.exit(1) }' &&
node "${trial:?}" submit "$records" --use-credit 'REVIEW_SHA256' < "$input_file"
```

`Helper not started` means this block stopped before any submission attempt. If the helper has never run `submit` for this review, stay in the same shell. Run `export JOBS_API_KEY` if the key is already set, or inject it again. If the approval still applies, continue with this block.

Clear the write key immediately with `unset JOBS_API_KEY`. Keep the `runId` private if you see `accepted`. The answer may still be pending. After any attempt, including an error or lost reply, use only the read steps below.

**Got `blocked` from `submit`?** This attempt stopped before sending the run. An earlier one may still have spent credit. [Read the original records](#read-the-original-records) first. A lost reply leaves the outcome uncertain. If in doubt, check Runs for the original request. Don't submit again.

Some blocks include a `reason` and a `next` check. The hint never authorizes a retry. With plain `blocked`, check the approved digest and exact input bytes too.

| `reason` | What to check |
| --- | --- |
| `sdk` | Does the SDK support `runs.snapshot`? |
| `development-key` | Development environment, workspace, project and expiry |
| `key-scopes` | Exactly **Read and run** for submission |
| `estimate` | Same reserved seconds and no more than the approved credit limit |
| `workspace-credit` | Available workspace seconds must cover the full reservation |
| `project-limit` | Remaining project seconds must also cover it |
| `active-version` | Active version, bundle digest, timeout and attempts against the review |

A separate `saved-result` reason means the helper couldn't verify the original `result.json`. Keep the receipt and any existing file intact.

## Read the original records

Wait for the writer to stop. Keep `trial.sqlite` and `result.json` together in the original private folder on the same machine and user account, without symlinks. You don't need the app or stage. Never submit from a backup.

Keep `records` from submission. In a new shell, restore the exact path from your private notes. For example, if you [changed folders](#check-the-destination-before-you-deploy) to `measure-trial-2`, restore `records="$HOME/measure-trial-2"` instead of resetting to `measure-trial`. Check the path before continuing.

```sh
set +x
unset JOBS_API_KEY
printf 'Reading %s\n' "${records:?Set records to the original submission folder first.}"
```

**Check the receipt offline.** The [hosted-trial-7958fa36 download](https://github.com/primitivesystemsdev/examples/releases/tag/hosted-trial-7958fa36) can print a `runId` from an incomplete receipt. Check the folder before using the helper. No project IDs or key needed. Stay in this shell. A successful check saves the path and SHA-256 of `trial.sqlite` in `checked_ledger`. This keeps a later read from reporting a match for another request in the same project.

**Have the original approval?** Replace `REVIEW_SHA256` with the approved `reviewSha256` (64 lowercase hex characters) from your notes. Use npm 11 in a trusted directory with Node 24.24+ on 24.x or 26.15.1+ on 26.x. npm may download the package. Inspection is local. Use the pinned npm version below for `--expect-review`. It checks the review before showing an ID.

```sh
unset JOBS_API_KEY checked_ledger
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.69.0 --inspect-trial "${records:?}" --expect-review 'REVIEW_SHA256' &&
  checked_ledger=$(shasum -a 256 "$records/trial.sqlite")
```

**Lost the digest?** Only if you know the original folder, omit `--expect-review 'REVIEW_SHA256'` from the npm command or use [gh-first-worker](https://github.com/primitivesystemsdev/gh-first-worker/releases/latest) v1.12.0 or later as shown below. These path-only checks can't confirm the review. Compare the ID with the one you saved or reconcile in Runs before continuing. Two folders can both say `accepted`.

```sh
unset JOBS_API_KEY checked_ledger
gh first-worker inspect-trial "${records:?}" &&
  checked_ledger=$(shasum -a 256 "$records/trial.sqlite")
```

- Exit 0 with `recordedStatus` of `accepted` recovers a private `runId`. The `hostedResult` is still `unverified`. Once you've identified the request, keep the same folder and use the read step below.
- Review mismatch? Check the original path and approval notes. Never drop the check to get past a mismatch.
- For `prepared`, `unknown`, missing or damaged records or any doubt about the request, stop and check Runs. An npm error before JSON tells you nothing about the run. Never submit again to check, even if Runs is empty.

**Missing the charge on an accepted run?** If you used the [68df1997 ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/hosted-trial-68df1997), you can read the same records with the new one. After the offline check, run only the [download block](#get-the-terminal-helper) in a fresh tools directory. Come back here. Leave the old tools and records in place. Skip setup, deployment and submission.

**Read with the terminal helper.** Keep `records` from the first block in this section. Use your actual verified reader path for `trial` (including an existing `hosted-trial-tools-55f3ed59` folder) and restore both development IDs. Skip login and keep the write key unset.

```sh
unset JOBS_API_KEY
trial="$HOME/hosted-trial-tools-893f532f/hosted-trial/examples/bring-a-job/terminal.mjs"
export JOBS_API_URL=https://primitivesystems.dev JOBS_ENVIRONMENT=development
export JOBS_WORKSPACE_ID='WORKSPACE_ID' JOBS_PROJECT_ID='PROJECT_ID'
primitive_check_original_trial() (
  unset JOBS_API_KEY
  file="${records:?}/trial.sqlite"
  test -n "${checked_ledger:-}" && test -f "$file" && test ! -L "$file" &&
    current=$(shasum -a 256 "$file") && test "$current" = "$checked_ledger" ||
    { echo "Stop. Recheck the original receipt offline before reading." >&2; exit 1; }
)
```

```sh
primitive_check_original_trial && node "${trial:?}" read "$records"
```

If the receipt check stops, clear the key. Confirm the original folder and repeat the offline inspection with the original approval. Never submit again to check.

The keyless read is offline. Expect exit 1 and read the JSON. A saved `runId` appears beside `unverified` for an accepted request. If the helper prints an ID that the offline lookup didn't confirm, stop and check Runs. No JSON? Check the paths, IDs and Node version, then reconcile the original request in Runs.

To verify an accepted run, inject a development **Read** key for this project as `JOBS_API_KEY` with tracing off. Run **only** this block.

```sh
node -e 'if (!process.env.JOBS_API_KEY?.trim()) { console.error("Helper not started. Export a nonempty JOBS_API_KEY."); process.exit(1) }' &&
primitive_check_original_trial && node "${trial:?}" read "$records"
```

If you see `Helper not started`, make the read key available to Node in the same shell and repeat this read block. Only `matched` exits zero. This means the helper verified the run evidence and the answer matched the saved result. Clear the read key when finished.

| Status | What to do |
| --- | --- |
| `pending` | Read again later. |
| `unverified` | Check access, the saved answer and content expiry. A run ID alone doesn't prove a match. |
| `prepared` | The ledger holds a review. If a submit might still be running, wait and read again. If you may have tried to submit, check Runs before making any decision. |
| `unknown` | Check Runs before doing anything else. A `reconcileId` is only a lead. |
| `failed` or `different` | Inspect the run and compare the version and input. Any new run needs a separate decision. |

**Check the charge.** The [new ZIP](#get-the-terminal-helper) and [checkout helper](README.md#test-one-hosted-run-from-the-terminal) return `verifiedCostMicroUsd` alongside `matched` or `different`. A different answer can still cost credit. Compare the amount with the review’s `maxCreditMicroUsd`. Older downloads can omit the charge. If it’s missing, check the same run in Runs. Keep the answer file intact. After a match, [estimate a month of runs](https://primitivesystemsdev.github.io/examples/cost/) or [use Node offline](../../docs/compare.md#compare-a-month-of-charges-with-overlapping-holds). Copy only the two amounts. Leave the receipt, run ID and keys in the private folder.

If the helper reports `"reason":"saved-result"`, it couldn't verify the local answer. On an accepted run, `verifiedCostMicroUsd` means the charge passed the evidence checks. The answer is still unverified. Older downloads can stop without JSON. Keep the receipt. Never submit again to recover a file.

## Restore a missing local answer

Use this only after the [offline check](#read-the-original-records) found an **accepted** run in the original terminal records and `result.json` is missing. Stop all writers first. If the file exists, keep it and investigate the mismatch. If you lost the worker or its saved result, you can still check the run and charge above.

The [verified ZIP](#get-the-terminal-helper) includes the [recovery script](restore-answer.mjs). If you already have it, set `restore` to the path in that verified folder.

```sh
set +x
unset JOBS_API_KEY
restore="$HOME/hosted-trial-tools-893f532f/hosted-trial/examples/bring-a-job/restore-answer.mjs"
```

**Only for older copies without that file.** Set `restore` to the absolute path in a reviewed checkout or, with permission, download just the script before opening your app. Stop on a failed download or checksum.

```sh
set +x
unset JOBS_API_KEY
restore=$(
  set -eC
  umask 077
  dir=$(mktemp -d "$HOME/answer-tools.XXXXXXXX") || exit 1
  file="$dir/restore-answer.mjs"
  curl -qfsS --proto '=https' 'https://raw.githubusercontent.com/primitivesystemsdev/examples/main/examples/bring-a-job/restore-answer.mjs' > "$file" || exit 1
  printf '%s  %s\n' 55aa43a97e4a608f1e6357a25dc3115be14937b9903f7d8ec03e3f64e32bb689 "$file" | shasum -a 256 -c - >&2 || exit 1
  printf '%s\n' "$file"
) || unset restore
```

Return to the trusted app root. Set `worker`, `local_id` and `input_file` to the [same values you saved](#save-the-answer). Keep `records` pointed at the original private folder under the same OS account. The next block runs offline. It reads the worker's existing answer without running the calculation again.

```sh
(
  set +x
  umask 077
  unset JOBS_API_KEY
  answer=$(node "${worker:?}" result-checked "${local_id:?}" < "${input_file:?}") || exit 1
  printf '%s\n' "$answer" | node "${restore:?}" "${records:?}" "${input_file:?}"
)
```

Expect `{"mode":"local","status":"restored","hostedResult":"unverified"}`. The script checks the exact input and answer against the accepted review, then creates a private `result.json` without replacing an existing file. The receipt doesn't identify the local worker request. Use your original ID even if another request returned the same value.

Repeat only the [read check](#read-the-original-records) with a development Read key to compare the hosted answer. If anything fails, keep the original records and reconcile the request in Runs.

## Check an interrupted upload

Only use this **before any run attempt**. Wait for the CLI to exit. If `trial.sqlite` already exists, [read the original records](#read-the-original-records) instead. A lost terminal reply can leave a complete `deployed.json` in the original records folder. If the original shell, review hashes, receipt or approved plan ID is missing, stop and reconcile in deployment history. Two uploads can have the same digest. Never reconstruct a receipt from the jobs list or repeat the upload to get one.

With permission to read the project, keep the original shell, records and upload profile. Replace `PLAN_ID` with the ID you approved. This reads the project's current job list and checks the saved receipt without uploading, activating or running anything.

```sh
(
  set +x
  unset JOBS_API_KEY
  set -o pipefail
  test "${JOBS_API_URL:?}" = https://primitivesystems.dev &&
  test ! -L "${records:?}" && test ! -e "$records/trial.sqlite" && test ! -L "$records/trial.sqlite" &&
  test -f "$records/preview.json" && test ! -L "$records/preview.json" &&
  test -f "$records/deployed.json" && test -s "$records/deployed.json" && test ! -L "$records/deployed.json" &&
  "${cli:?}" jobs --profile "${upload_profile:?}" --project "${JOBS_PROJECT_ID:?}" --environment development --json |
  node -e '
    const {ok} = require("node:assert/strict"), fs = require("node:fs")
    const [dir, plan, project, profile] = process.argv.slice(1)
    const read = file => JSON.parse(fs.readFileSync(file, "utf8"))
    try {
      const p = read(dir + "/preview.json"), d = read(dir + "/deployed.json"), list = read(0)
      ok(/^plan_[a-f0-9]{32}$/.test(plan) && p.planId === plan && d.planId === plan)
      ok(p.schemaVersion === 1 && p.mode === "offline" && p.backend === "local-process")
      ok(typeof p.name === "string" && /^[a-z][a-z0-9-]{0,30}$/.test(p.name) && typeof p.digest === "string" && /^[a-f0-9]{64}$/.test(p.digest))
      ok(Number.isInteger(p.timeoutSeconds) && p.timeoutSeconds >= 30 && p.timeoutSeconds <= 3600)
      ok(p.operation === "deploy" && p.status === "preview" && p.maxAttempts === 1)
      ok(d.operation === "deploy" && d.status === "active" && typeof d.versionId === "string" && /^ver_[a-f0-9]{32}$/.test(d.versionId))
      ok(p.target.baseUrl === "https://primitivesystems.dev" && d.scope.baseUrl === p.target.baseUrl)
      ok(p.target.projectId === project && p.target.environment === "development")
      for (const r of [d, list]) {
        ok(r.schemaVersion === 1 && r.mode === "hosted" && r.backend === "aws")
        ok(r.scope.backend === "aws" && r.scope.projectId === project && r.scope.environment === "development" && r.scope.profile === profile)
      }
      ok(list.operation === "jobs" && list.status === "read" && !list.nextCursor)
      const jobs = list.items.filter(j => j.name === p.name)
      ok(d.name === p.name && d.digest === p.digest && jobs.length === 1 && jobs[0].activeVersionId === d.versionId)
      const active = jobs[0].versions.filter(v => v.active === true)
      ok(active.length === 1 && active[0].id === d.versionId && active[0].digest === p.digest &&
        active[0].timeoutSeconds === p.timeoutSeconds && active[0].maxAttempts === 1)
    } catch { process.exit(1) }
  ' "$records" 'PLAN_ID' "$JOBS_PROJECT_ID" "$upload_profile" &&
  echo 'The recorded version is active.'
)
```

Only exit 0 with `The recorded version is active.` confirms that exact version at the time of the check. Continue at [Review one run](#review-one-run) with the original files and separate approval. On any other result, including an empty or partial file, stop and check deployment history. If you might have submitted, [read the original records](#read-the-original-records) instead.
