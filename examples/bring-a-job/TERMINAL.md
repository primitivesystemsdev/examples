# Does the hosted job return the same answer?

Start with a finished TypeScript calculation. Use the result you already saved as the test for one development run. You can do this without cloning the examples repository.

**Already tried to submit, even if you got no reply?** [Read the original records](#read-the-original-records). A second submission can spend credit twice.

## Start with the local match

Follow [stage a job that takes over 30 seconds](../first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds) through validation and the preview check. In the offline test, `report-1` took about 45 seconds locally. We picked 120 seconds and one attempt for `measure`. If you've already staged and compared with GitHub CLI at 120 seconds, keep that stage and start at the build step in the linked guide.

In the setup shell, `stage` is `$scratch/review`. Use the same app, saved request, input bytes, stage, `validate.json` and verified [CLI 0.2.0](https://primitivesystems.dev/docs/install). Keep the temporary stage available through deployment. Use synthetic data and a non-null inline JSON answer up to 64 KiB with no artifact reference. Anyone who can read this project may see run details.

You'll need Bash or Zsh on macOS or Linux, Node 24.24 or newer on 24.x, one operator and a private persistent disk. For the hosted steps you'll need a verified account, a development project and workspace credit. The [free CSV example](https://primitivesystems.dev/try) runs a preset job. It can't run your code.

These instructions were tested offline with a real CLI preview and simulated service replies. A local match doesn't guarantee a hosted match or a finish within 120 seconds.

## Get the terminal helper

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

From the app root in the same shell, set the CLI path and the IDs from development Settings. Adjust `worker` and `local_id` if you used a named worker or another request. Keep `records` outside Git and synced folders. Save the absolute paths and IDs for recovery. Never put a key in this block.

```sh
umask 077
unset JOBS_API_KEY
app=$(pwd -P)
worker="$app/first-job/worker.mjs"
local_id=report-1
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
  test -f "$trial"
  test -f "$worker"
  test "$stage" = "${scratch:?}/review"
  test -f "$scratch/validate.json"
  mkdir -m 700 "$records"
  cp "$stage/comparison.json" "$records/"
  node "$worker" result-checked "$local_id" < "$app/sample.json" > "$records/result.json"
  shasum -a 256 "$app/sample.json" "$stage/comparison.json"
)
```

Check the input hash against `inputSha256` in `comparison.json`. Keep both hashes with your review. Use the original bytes even for a top-level list.

## Check the destination before you deploy

Sign in with the [CLI](https://primitivesystems.dev/docs/cli) for the intended development project. Keep the same profile and credentials through apply. If using a named profile, pass `--profile NAME` on both deploy commands. Keep the earlier `$scratch/preview.json` intact.

```sh
(
  set -eC
  cd "$stage"
  "$cli" deploy --dry-run jobs/measure.ts --project "${JOBS_PROJECT_ID:?}" --json > "$records/preview.json"
)
```

Check the saved files again from the app. The npm command may download first-worker 0.36.0. If using gh-first-worker v1.11.0, replace `npx` through `--check-preview` on the second line with `gh first-worker check-preview`.

```sh
cmp "$stage/comparison.json" "$records/comparison.json" &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.36.0 --check-preview "$stage" "$scratch/validate.json" "$records/preview.json" --timeout-seconds 120 --max-credit-micro-usd 18000
```

**Check the destination yourself.** The bundle check can pass with an empty destination. Open `$records/preview.json` and check these fields against your project.

- `target.baseUrl` is `https://primitivesystems.dev`, `target.environment` is `development` and `target.projectId` is your exact ID.
- The name is `measure`. Pick an empty development project so this won't replace a job.
- There is one attempt and a 120-second timeout. At `usage-usd-1` the estimate includes 60 seconds for startup, or 180 reserved seconds and 18,000 micro-USD (1.8 US cents). The check doesn't cap spending.

**Get approval to upload this bundle and make it active.** Use this preview's `planId` once within 15 minutes. Stop if it expired. If you lose the reply or the command fails, check the active version in the project. Don't repeat the upload to recreate a file.

```sh
(cd "$stage" && set -C && "$cli" deploy --apply 'PLAN_ID' --json > "$records/deployed.json")
```

## Review one run

Check that the reply is active for the same plan, digest and project. Compare the two hashes with your original review. Stop on any change. This step prepares a local record without sending input.

```sh
(
  unset JOBS_API_KEY
  cmp "$stage/comparison.json" "$records/comparison.json" &&
  shasum -a 256 "$app/sample.json" "$stage/comparison.json"
)
```

```sh
(unset JOBS_API_KEY && node "$trial" review "$records" "$local_id" < "$app/sample.json")
```

Expect `prepared`. Check the IDs, version, digest, input and result hashes and estimate. Keep `trial.sqlite` with the original records. It holds the idempotency key. The price and active version can still change after the live checks. Stop if you need a hard cap or version guarantee.

**Ask separately before sending this input and spending credit on one run.** After approval, inject a development **Read and run** key for this project as `JOBS_API_KEY` through your secret manager in a private shell with tracing off. Replace `REVIEW_SHA256` with the exact approved `reviewSha256`. Submit once.

```sh
node "$trial" submit "$records" --use-credit 'REVIEW_SHA256' < "$app/sample.json"
```

Keep the `runId` if you see `accepted`. The answer may still be pending. After any attempt, including an error or lost reply, use only the read command below.

## Read the original records

On the same machine and user account, restore `trial`, `records`, both IDs, URL and environment from [your settings](#save-the-answer). Keep the original directory, including `trial.sqlite` and `result.json`. If the ledger is missing, stop and check Runs. Never submit from a backup.

Run `unset JOBS_API_KEY` to clear the write key. With `JOBS_API_KEY` unset, the command can recover a prepared review or show an unverified saved run ID offline. To verify a result, inject a development **Read** key for the same project as `JOBS_API_KEY` with tracing off.

```sh
(
  if node "$trial" read "$records"; then
    echo 'The hosted answer matches the saved answer.'
  else
    code=$?
    echo 'Check the status and keep the original records.' >&2
    exit "$code"
  fi
)
```

Only `matched` exits zero. Read the JSON even on exit 1.

| Status | What to do |
| --- | --- |
| `pending` | Read again later. |
| `unverified` | Check access, the saved answer and content expiry. A run ID alone doesn't prove a match. |
| `prepared` | The ledger holds a review. If a submit might still be running, wait and read again. |
| `unknown` | Check Runs before doing anything else. A `reconcileId` is only a lead. |
| `failed` or `different` | Inspect the run and compare the version and input. Any new run needs a separate decision. |

An error can't tell you whether a submission reached the service. Keep the records and reconcile in Runs.
