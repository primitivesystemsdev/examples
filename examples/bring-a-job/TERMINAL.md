# Does the hosted job return the same answer?

Start with a finished TypeScript calculation. Use the result you already saved as the test for one development run. You can do this without cloning the examples repository.

**Already tried to submit, even if you got no reply?** [Read the original records](#read-the-original-records). Don't submit again. If you lost an upload reply, check the active version in the project before doing anything else.

## Start with the local match

Already matched your own job? Keep that stage. If you need the offline build and preview check, use the [30-second default](../first-worker-package/README.md#check-a-30-second-job-locally) or the build step for [longer jobs](../first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds). Use your staged entry in place of `jobs/measure.ts` and keep the original timeout. This example uses `measure` at 120 seconds with one attempt.

Continue only after `matchesSavedResult` is `true` for your job and the offline previews match the three staged files. Keep the same app, saved request, input bytes, `validate.json` and verified [CLI 0.2.0](https://primitivesystems.dev/docs/install). Keep `stage` at `$scratch/review` through deployment.

Use synthetic data. Both the original input and the wrapped request must fit in 256 KiB. The answer must be non-null inline JSON up to 64 KiB with no artifact reference. Anyone who can read the project may see run details.

You'll need Bash or Zsh on macOS or Linux, Node 24.24 or newer on 24.x, one operator and a private persistent disk. For the hosted steps you'll need a verified account and workspace credit. Pick an empty development project with code deployment enabled. The [free CSV example](https://primitivesystems.dev/try) runs a preset job. A claimed trial stays read-only.

Run one block at a time in a private terminal with tracing off. Stop on unexpected output or errors. These instructions were tested offline with a real CLI preview and simulated service replies. A local match doesn't guarantee a hosted match or a finish within the staged timeout.

## Get the terminal helper

**Using the [Next.js actions](../next-hosted-report/README.md#prepare-your-report-once)?** For a matched stage of 30 to 120 seconds, skip this download. [Save the answer](#save-the-answer) with `trial=''`. After an approved deployment, return to the app guide. Never submit from both places.

With permission, download the [eight-file archive](https://github.com/primitivesystemsdev/examples/releases/tag/hosted-trial-7958fa36). It includes SDK 0.2.3. Expect `OK` before extraction. Keep the folder intact. Stop on any error.

```sh
(
  umask 077
  tools="$HOME/hosted-trial-tools"
  zip="$tools/hosted-trial-runtime.zip"
  mkdir -m 700 "$tools" &&
  curl -qfsSL --proto '=https' --proto-redir '=https' -o "$zip" 'https://github.com/primitivesystemsdev/examples/releases/download/hosted-trial-7958fa36/hosted-trial-runtime.zip' &&
  printf '%s  %s\n' 66fdd7c4527ea6f04cd1da170051e56d488c6d055f2cc7cf69f98f49f8449fda "$zip" | shasum -a 256 -c - &&
  unzip -q "$zip" -d "$tools"
)
```

## Save the answer

From the app root in the same shell, edit this block once. Use your original worker, ID and input bytes, even for a top-level list. For `--name v2`, set `worker="$app/first-job-v2/worker.mjs"`. The comparison doesn't store the request ID. Pick your own credit limit in whole micro-USD before checking the estimate. For example, a 30-second job at the saved rate needs 9,000.

Set the CLI path, development Settings IDs, an unused upload profile and a new private records path outside Git and synced folders, with no symlinks. Keep these values and the absolute paths for recovery, including `$scratch`. Never put a key in this block.

```sh
umask 077
set +x
unset JOBS_API_KEY job_name job_seconds job_cost
app=$(pwd -P)
worker="$app/first-job/worker.mjs"
local_id=report-1
input_file="$app/sample.json"
max_credit=18000
upload_profile=measure-upload
cli='/absolute/path/to/node_modules/.bin/primitivectl'
trial="$HOME/hosted-trial-tools/hosted-trial/examples/bring-a-job/terminal.mjs"
records="$HOME/measure-trial"
export JOBS_API_URL=https://primitivesystems.dev JOBS_ENVIRONMENT=development
export JOBS_WORKSPACE_ID='WORKSPACE_ID' JOBS_PROJECT_ID='PROJECT_ID'
```

Read the saved answer without running the calculation again. If the records directory already exists, stop and check what's in it.

```sh
(
  set -eC
  test -x "$cli"
  test -z "${trial?}" || test -f "$trial"
  test -f "$worker"
  test "$stage" = "${scratch:?}/review"
  test -f "$scratch/validate.json"
  mkdir -m 700 "$records"
  cp "$stage/comparison.json" "$records/"
  node "$worker" result-checked "$local_id" < "${input_file:?}" > "$records/result.json"
  shasum -a 256 "${input_file:?}" "$stage/comparison.json"
)
```

Keep both hashes. Run this read-only check in the same shell. It verifies the original input bytes and saved answer, then reads the job name and timeout. Stop unless it prints the job, timeout and estimate you expected.

```sh
unset job_name job_seconds job_cost
matched=$(
  node --input-type=module - "${records:?}" "${input_file:?}" "${scratch:?}" "${max_credit:?}" "${trial?}" <<'NODE'
import { ok } from "node:assert/strict";
import { hash } from "node:crypto";
import { readFileSync as read } from "node:fs";
const [dir, input, scratch, limit, trial] = process.argv.slice(2);
try {
  const bytes = read(dir + "/comparison.json");
  ok(bytes.equals(read(scratch + "/review/comparison.json")));
  const saved = JSON.parse(bytes);
  const answer = JSON.parse(read(dir + "/result.json"));
  const v = JSON.parse(read(scratch + "/validate.json"));
  const { name, timeoutSeconds: seconds, maxCreditMicroUsd: cost } = v;
  ok(v.schemaVersion === 1 && v.operation === "validate" && v.status === "preview" && v.mode === "offline" && v.backend === "local-process");
  ok(typeof name === "string" && name === saved.name && /^[a-z][a-z0-9-]{0,30}$/.test(name) && name !== "calculation");
  ok(v.entry === "jobs/" + name + ".ts" && v.maxAttempts === 1);
  const manifest = read(scratch + "/review/jobs/" + name + ".json");
  ok(hash("sha256", manifest) === saved.manifestSha256 && JSON.parse(manifest).timeoutSeconds === seconds);
  ok(Number.isInteger(seconds) && seconds >= 30 && seconds <= (trial ? 3600 : 120));
  ok(v.priceRevision === "usage-usd-1" && v.maxIncrementalMicroUsd === 0 &&
    v.reservedSeconds === seconds + 60 && cost === v.reservedSeconds * 100);
  ok(/^[1-9][0-9]*$/.test(limit) && Number.isSafeInteger(+limit) && cost <= +limit);
  ok(hash("sha256", read(input)) === saved.inputSha256 && answer != null && !answer.artifactId);
  const json = JSON.stringify(answer);
  ok(Buffer.byteLength(json) <= 65536 && hash("sha256", json) === saved.resultSha256);
  console.log(name, seconds, cost);
} catch {
  console.error("Stop. Check the stage, input, saved result, timeout and credit limit.");
  process.exitCode = 1;
}
NODE
) &&
IFS=' ' read -r job_name job_seconds job_cost <<< "$matched" &&
printf '%s, %s seconds, %s micro-USD of credit\n' "$job_name" "$job_seconds" "$job_cost"
```

## Check the destination before you deploy

First [save and check the answer](#save-the-answer). Keep the original `$scratch/preview.json`. It can pass the local checks even if it has no destination.

The next two blocks contact Primitive. Use a fresh [CLI profile](https://primitivesystems.dev/docs/cli) for this upload. The default login lacks `deploy`. Keep the same profile, session and stage through activation.

```sh
test -n "${job_name:?}" && test -n "${job_seconds:?}" &&
"$cli" login --profile "${upload_profile:?}" --project "${JOBS_PROJECT_ID:?}" --environment development --scopes read,deploy --json
```

A pending login exits 1. Check the project, environment and scopes at [Connect your CLI](https://primitivesystems.dev/device) before approving the `userCode` you just received. Replace `OP_ID` with the returned `operationId`. Resume only that pending operation. Stop on denial or expiry.

```sh
"$cli" resume OP_ID --profile "${upload_profile:?}" --wait 90 --json &&
"$cli" doctor --connect --profile "${upload_profile:?}" --json
```

Expect `approved` and then `ok`. If the operation is still pending, wait and resume the same ID. Compare the workspace and project IDs with development Settings. Confirm `development` and `https://primitivesystems.dev`. Stop on any mismatch.

```sh
(
  set -eC
  cd "${stage:?}"
  "$cli" deploy --dry-run "jobs/${job_name:?}.ts" --profile "${upload_profile:?}" --project "${JOBS_PROJECT_ID:?}" --json > "${records:?}/preview.json"
)
```

Back in the app, choose **one** check. Keep `--development-project` last. If your version rejects the flag, stop. Only the deploy preview needs a destination. The earlier validation can have a blank target.

With [gh-first-worker v1.12.2](https://github.com/primitivesystemsdev/gh-first-worker/releases/tag/v1.12.2) installed, run

```sh
cmp "$stage/comparison.json" "$records/comparison.json" &&
gh first-worker check-preview "$stage" "$scratch/validate.json" "$records/preview.json" --timeout-seconds "${job_seconds:?}" --max-credit-micro-usd "${max_credit:?}" --development-project "${JOBS_PROJECT_ID:?}"
```

Or use the installed npm CLI from the app root. If you use npm 11 without a local install, replace `./node_modules/.bin/primitive-first-worker` with `npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.38.0` only with permission to download it.

```sh
cmp "$stage/comparison.json" "$records/comparison.json" &&
./node_modules/.bin/primitive-first-worker --check-preview "$stage" "$scratch/validate.json" "$records/preview.json" --timeout-seconds "${job_seconds:?}" --max-credit-micro-usd "${max_credit:?}" --development-project "${JOBS_PROJECT_ID:?}"
```

Expect exit 0 and `The saved preview targets the specified development project.` on stderr. Stop if either is missing. The check reads saved files. It can't confirm account access, plan expiry, current pricing or balance.

Open `$records/preview.json`. Confirm the project, bundle digest, job name, timeout, one attempt and the exact estimate. Inspect all three source files for secrets. At `usage-usd-1`, the 120-second example reserves 180 seconds and 18,000 micro-USD (1.8 US cents). The check sets no spending cap.

**Get approval to upload this bundle and make it active.** Activation changes the default version for new requests. Replace `PLAN_ID` with the approved `planId` from `$records/preview.json`. Use it once from this stage before `expiresAt` (15 minutes). If it expires before you attempt an upload, keep these files and start at [Save the answer](#save-the-answer) with a fresh records path. Ignore the validation plan and any earlier preview.

```sh
(
  set -eC
  approved_plan='PLAN_ID'
  test "$approved_plan" = "$(node -p 'require(process.argv[1]).planId' "${records:?}/preview.json")" ||
    { echo 'Stop and check the approved deployment plan.' >&2; exit 1; }
  cd "${stage:?}"
  "$cli" deploy --apply "$approved_plan" --profile "${upload_profile:?}" --json > "$records/deployed.json"
)
```

If the command fails or you lose the reply, stop and check deployment history and the active version. Don't repeat the upload to recreate a file.

## Review one run

Open `$records/deployed.json`. Check for `active` with the same plan, digest and project. Save the version ID. Compare the two hashes below with your original review. Stop on any change.

```sh
(
  unset JOBS_API_KEY
  cmp "$stage/comparison.json" "$records/comparison.json" &&
  shasum -a 256 "${input_file:?}" "$stage/comparison.json"
)
```

**Using Next.js?** Stop here and [save the review in the app](../next-hosted-report/README.md#deploy-and-save-the-review). Resume at `schema.sql` with the existing deployment receipt. Pass `"$input_file"` to `prepare.mjs`. Skip terminal review and submission.

Prepare the local record without sending input.

```sh
(unset JOBS_API_KEY && node "${trial:?}" review "$records" "$local_id" < "${input_file:?}")
```

Expect `prepared`. Check the IDs, version, digest, input and result hashes and estimate. Keep `trial.sqlite` with the original records. It holds the idempotency key. The helper checks price, available credit and the active version before submitting. Price and version can still change after those checks. Stop if you need a hard cap or version guarantee.

**Ask separately before sending this input and spending credit on one run.** After approval, use a development **Read and run** key from this project’s Settings. Inject it as `JOBS_API_KEY` through your secret manager in a private shell with tracing off. Replace `REVIEW_SHA256` with the exact approved `reviewSha256`. Submit once.

```sh
node "${trial:?}" submit "$records" --use-credit 'REVIEW_SHA256' < "${input_file:?}"
```

Clear the write key immediately with `unset JOBS_API_KEY`. Keep the `runId` private if you see `accepted`. The answer may still be pending. After any attempt, including an error or lost reply, use only the read steps below.

## Read the original records

Wait for the writer to stop. Use the original private folder on the same machine and user account, without symlinks. You don't need the app or stage. If you used a different path, restore it below. Keep `trial.sqlite` and `result.json` together. Never submit from a backup.

```sh
set +x
unset JOBS_API_KEY
records="$HOME/measure-trial"
```

**Optional offline lookup.** Recover a saved run ID without setting up the helper or looking up the project IDs. Choose **one** command. Both read the original private folder and never submit or retry the job.

**Without GitHub CLI**, use npm 11 from a trusted directory, with Node 24.24+ on 24.x or 26.15.1+ on 26.x. npm may download the package on first use. The inspection is local and needs no login or key.

```sh
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.38.0 --inspect-trial "$records"
```

**With GitHub CLI**, use gh-first-worker v1.12.2 for a new installation. Existing v1.12.0 and v1.12.1 installations also support this check.

```sh
gh first-worker inspect-trial "$records"
```

Exit 0 means `recordedStatus` is `accepted` and a local `runId` was found. Keep it private. Even then, `hostedResult` is `unverified`. Exit 1 means `prepared`, `unknown` or unreadable records. An npm error before any JSON tells you nothing about the run. Don't submit again to check. If the ledger is missing or damaged, stop and check Runs. Don't reconstruct it or guess a run ID. An empty list in Runs isn't approval to submit.

**Read with the terminal helper.** You can skip GitHub CLI. Keep `records` from the first block in this section. Restore the original helper path and both IDs from [your settings](#save-the-answer). Keep the write key unset.

```sh
unset JOBS_API_KEY
trial="$HOME/hosted-trial-tools/hosted-trial/examples/bring-a-job/terminal.mjs"
export JOBS_API_URL=https://primitivesystems.dev JOBS_ENVIRONMENT=development
export JOBS_WORKSPACE_ID='WORKSPACE_ID' JOBS_PROJECT_ID='PROJECT_ID'
```

```sh
node "$trial" read "$records"
```

The keyless read is offline. Expect exit 1 and read the JSON. A saved `runId` appears beside `unverified` for an accepted request. No JSON? Check the paths, IDs and Node version, then reconcile the original request in Runs.

To verify an accepted run, inject a development **Read** key for this project as `JOBS_API_KEY` with tracing off. Repeat **only** `node "$trial" read "$records"`. Only `matched` exits zero. This means the helper verified the run evidence and the answer matched the saved result. Clear the read key when finished.

| Status | What to do |
| --- | --- |
| `pending` | Read again later. |
| `unverified` | Check access, the saved answer and content expiry. A run ID alone doesn't prove a match. |
| `prepared` | The ledger holds a review. If a submit might still be running, wait and read again. If you may have tried to submit, check Runs before making any decision. |
| `unknown` | Check Runs before doing anything else. A `reconcileId` is only a lead. |
| `failed` or `different` | Inspect the run and compare the version and input. Any new run needs a separate decision. |

Keep the original records until you have reconciled the request in Runs.
