# Check a build report before choosing a worker host

Keep the three-file example local. If your serverless Fastify host loses
local files, keep the original queue on its persistent machine. [Time your
calculation](../first-worker-package/README.md#try-your-function-before-choosing-a-queue)
on representative synthetic data. Consider a separate host only when the
calculation itself outlasts the request budget and can run again without
side effects or access to the build workspace.

**Already tried a hosted run?** [Read the original records](../bring-a-job/TERMINAL.md#read-the-original-records).
Never submit again to recover a reply.

## Prepare a different request

Finish [the approved build](README.md#save-an-approved-build-report) or its [standalone ZIP](https://github.com/primitivesystemsdev/examples/releases/tag/approved-build-ee2c25ce) first.
Its `sizes.json` uses filenames as keys. Staging requires simple field
names, so keep `build-1` intact. This exercise puts filenames in a `label`
field and asks for separate approval to save a list. It uses the same
calculation and checks the full answer, including filenames.

In Bash or Zsh, pick the copy you have. Keep this shell open and stop on
any error. Reuse the completed `build-1` in its original directory.

**Checkout.** From `examples/fastify-report`, set
`recipe=$(pwd -P)` and `checker="$recipe/../bring-a-job/check-answer.mjs"`.

**Standalone ZIP.** With permission, download just [stage-build.mjs](stage-build.mjs)
into a fresh folder. Expect `OK` and inspect the script before running it.
The checker path below uses the terminal helper ZIP later.

```sh
recipe=$(
  dir=$(mktemp -d "$HOME/build-recipe.XXXXXXXX") || exit 1
  file="$dir/stage-build.mjs"
  curl -qfsS --proto '=https' -o "$file" \
    https://raw.githubusercontent.com/primitivesystemsdev/examples/main/examples/fastify-report/stage-build.mjs &&
  printf '%s  %s\n' 60a4652d87c0be7d4ec3fa07d3b7aa29770c1581306dd6aad4db4893fe37ef09 "$file" | shasum -a 256 -c - >&2 &&
  printf '%s\n' "$dir"
) &&
checker="$HOME/hosted-trial-tools-893f532f/hosted-trial/examples/bring-a-job/check-answer.mjs"
```

**Either path.** Review the files. These commands use First Worker 0.77.0
offline without a key. Adjust the directory if you extracted elsewhere.

```sh
set -o pipefail
cd "$HOME/approved-build" &&
node first-job/worker.mjs confirm build-1 < sizes.json |
  node "${recipe:?}/stage-build.mjs" prepare
```

Inspect `build-list/report.mts` and `build-list/sample.json`. Only the
shipped synthetic files qualify. For a new, approved local request, run once.

```sh
cd build-list &&
node ../node_modules/.bin/primitive-first-worker --init --from './report.mts#compareAssets' &&
node first-job/worker.mjs request report-1 < sample.json
```

**Lost a reply to either save or pickup?** From `$HOME/approved-build/build-list`,
run `node first-job/worker.mjs confirm report-1 < sample.json`. For
`succeeded`, skip pickup. For `pending` with no active worker, run one pass.
Otherwise stop and check the original directory, ID and input.

```sh
node first-job/worker.mjs work-checked report-1 < sample.json
```

## Review one offline comparison

Only after `succeeded`, choose whether to stage this calculation. Stay in
`build-list/`. Skip the first command if `review/` already exists.

```sh
node ../node_modules/.bin/primitive-first-worker --stage-job report-1 measure review < sample.json
```

Before any build, verify the copy and compare its saved result digest with
the original receipt. Inspect the calculation, wrapper and schema. The
wrapper accepts the list under `items`. Keep using the original list bytes.

```sh
node ../node_modules/.bin/primitive-first-worker --check-stage report-1 measure review < sample.json &&
(cd .. && node first-job/worker.mjs confirm build-1 < sizes.json |
  node "${recipe:?}/stage-build.mjs" check) &&
cat review/jobs/*
```

Only if you trust the staged code, run it locally with your permissions.
Expect `{"mode":"local","matchesSavedResult":true,"job":"measure"}`.

```sh
node ../node_modules/.bin/primitive-first-worker --compare-job review < sample.json
```

After that exact match, rehearse a lost reply with a simulated service.
This reads the saved result without running the calculation again.
If you started with the standalone ZIP, first [get the terminal helper](../bring-a-job/TERMINAL.md#get-the-terminal-helper)
with permission. Run only its download block. Reuse the verified copy for
any later trial. Adjust `checker` if you chose a different tools path.

```sh
(
  unset JOBS_API_KEY
  node first-job/worker.mjs result-checked report-1 < sample.json |
    node "${checker:?}" review sample.json --rehearse
)
```

Expect `simulationOnly: true`. A saved receipt reopens as `unverified`
and a lost reply as `unknown`. No job left this machine.

## Before an optional hosted trial

For a separately approved development trial, keep `build-list/` as your
app root. Set `scratch=$(pwd -P)` and `stage="$scratch/review"` there.
The [30-second preview](../first-worker-package/README.md#check-a-30-second-job-locally)
needs approved downloads and Node 24.24+ on 24.x. After both previews
match, the [terminal guide](../bring-a-job/TERMINAL.md#start-with-the-local-match)
uses `measure`, `report-1`, `first-job/` and `sample.json` here. Keep
the 30-second limit. Deployment and a run need separate approval. A run
can reserve workspace credit. Keep real manifests and filenames out.

Use the original `sample.json` array as input. The helper wraps it under
`items`. On [readback](../bring-a-job/TERMINAL.md#read-the-original-records),
`matched` checks both entries in `largestIncreases` (including `café.css`)
as well as the 800-byte total.
A saved ID or a matching total alone can't verify the report.
