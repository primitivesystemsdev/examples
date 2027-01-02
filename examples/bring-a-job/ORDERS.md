# Did approved orders grow in November?

Compare October and November sales from a [fixed sample](november.json). Each period includes its first day and excludes the next period’s first day. No account is needed to compare the results locally.

**Already saved November or lost a reply?** If you tried a hosted run, [read the original records](TERMINAL.md#read-the-original-records) without submitting again. For a local report, including one from the installed `primitive-period-report` guide, skip setup and [check the original](#check-the-original).

From this [checkout](../..), use Bash or Zsh and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Stop on error.

```sh
first="$PWD/examples/first-worker.mjs"
files="$PWD/examples/bring-a-job"
```

No checkout? Save [orders.mts](orders.mts) and [november.json](november.json) together. Set `files` to their directory and `first` to your installed `node_modules/.bin/primitive-first-worker`. Use absolute paths. Check for “single flat record” in `node "$first" --help`. Versions through 0.47.0 can’t stage this input.

Use private, persistent storage. Keep the printed `first=…` line.

```sh
printf 'first=%q\n' "$first"
mkdir -m 700 "$HOME/november-orders" &&
cd "$HOME/november-orders" &&
cp "$files/orders.mts" "$files/november.json" . &&
node "$first" --init --from './orders.mts#compareOrders' &&
cat first-job/job.json orders.mts november.json
```

Review the code and export. Skip setup’s `demo-1` commands. Save once.

```sh
node first-job/worker.mjs request november < november.json
```

## Check the original

In a new terminal on the same disk, confirm the exact input bytes. Never repeat `request` to check progress.

```sh
cd "$HOME/november-orders" &&
node first-job/worker.mjs confirm november < november.json
```

Stop on error or `conflict`, even with exit code 0. Skip pickup for `succeeded`. For `pending`, check no worker is processing it before allowing this code to run with your permissions.

```sh
node first-job/worker.mjs work-checked november < november.json
```

After `succeeded`, read the saved answer.

```sh
node first-job/worker.mjs result-checked november < november.json
```

Expect `{"cents":1250,"previousCents":1000,"changeCents":250}`. November’s two approved orders total 1,050 + 200 cents. October’s total was 875 + 125.

## What if approval arrives later?

The 5,000-cent order from November 4 gets approved in December. The app still shows 1,250 cents with its original cutoff after a failed refresh. Only a successful new snapshot raises November’s total to 6,250.

Open another terminal at the checkout root. [Replay the lost reply and failed refresh](order-refresh.test.mjs) in a temporary directory without touching your saved report.

```sh
node --test examples/bring-a-job/order-refresh.test.mjs
```

In your app, read one consistent snapshot for the authorized shop. Store its period, UTC cutoff, unique ID and exact input bytes together **before** calling `requestJobChecked(id, bytes)` from `first-job/client.mjs`. A new cutoff gets a new ID.

After a lost reply, call `readJobStatusChecked(id, bytes)` with the saved row. Never rebuild it from today’s orders. Stop on `conflict` or `unknown`. A failed calculation can stay `pending`. For `succeeded`, save the answer only if `readJobResult(receipt)` verifies it. Show the newest successful cutoff for this shop and period, even if an older reply arrives last.

## Compare the finished report locally

If you saved the `first=…` line above, restore it and skip this block.

**Started with the installed `primitive-period-report` guide?** Return to the trusted app where you loaded the guide. The report folder can be outside that workspace. Keep the same installation.

Set `guide_version` to the exact First Worker version in the guide you used. The example uses `0.101.0`. If you used the Intent walkthrough at `0.80.0`, set `guide_version=0.80.0`. Keep the original pin for older guides too.

Keep `worker_install=app` for a package installed in the app. Use `worker_install=pi` only if you reviewed `pi install --local` in this same trusted project root, and run the block from that root.

This only finds the CLI. It leaves your saved worker and input alone. If you are unsure of either value or the check fails, stop. Never reinstall or rerun setup to recover a request.

```sh
unset first manifest
guide_version=0.101.0
worker_install=app
manifest="$(node --no-global-search-paths -e '
  const { resolve } = require("node:path")
  const pkg = "@primitivesystemsdev/first-worker"
  const [expected, install] = process.argv.slice(1)
  const exact = /^(?:0|[1-9][0-9]*)(?:[.](?:0|[1-9][0-9]*)){2}$/.test(expected)
  if (exact === false || (install !== "app" && install !== "pi")) {
    console.error("Stop. Set guide_version to an exact version and worker_install to app or pi.")
    process.exit(1)
  }
  const file = install === "pi"
    ? resolve(".pi/npm/node_modules", pkg, "package.json")
    : require.resolve(pkg + "/package.json")
  const { name, version } = require(file)
  if (name !== pkg || version !== expected) {
    console.error(`Stop. Expected ${pkg}@${expected}. Found ${name}@${version} at ${file}.`)
    process.exit(1)
  }
  console.log(file)
' -- "$guide_version" "$worker_install")" &&
test -x "${manifest%/*}/examples/first-worker.mjs" &&
first="${manifest%/*}/examples/first-worker.mjs"
```

With permission, return to the original report directory and stage a private copy. Stop if `review` exists or any command fails.

```sh
unset stage
cd "${HOME:?}/november-orders" &&
scratch=$(pwd -P) &&
node "${first:?}" --stage-job november measure "$scratch/review" --timeout-seconds 120 < november.json &&
cat "$scratch/review/jobs/"* &&
stage="$scratch/review"
```

Review all three files. Check for 120 seconds and one attempt before allowing the copy to run locally.

```sh
node "${first:?}" --compare-job "${stage:?}" --timeout-seconds 120 < november.json
```

Stop at `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. This checks one snapshot. A different period needs a new input file and ID.

## Optional offline build

Use Node 24.24+ on 24.x and npm 11 in the same shell. Keep `first`, `scratch` and `stage`. Set the absolute path to the [verified CLI 0.2.0](https://primitivesystems.dev/docs/install) below. Get permission to download esbuild and its platform binary. The two previews run locally. Nothing is deployed or uploaded.

```sh
(
cli="/absolute/path/to/node_modules/.bin/primitivectl"
umask 077
set -C
[ -x "$cli" ] || { echo "Set cli to your verified primitivectl path." >&2; exit 1; }
[ -n "$scratch" ] && [ "$stage" = "$scratch/review" ] && [ -f "$stage/comparison.json" ] ||
  { echo "Use the same shell as the stage and comparison." >&2; exit 1; }
npm install --prefix "$stage" --workspaces=false --ignore-scripts --include=optional --no-save --package-lock=false esbuild@0.28.2 &&
(cd "$stage" && "$cli" validate jobs/measure.ts --json > "$scratch/validate.json") &&
(cd "$stage" && "$cli" deploy --dry-run jobs/measure.ts --json > "$scratch/preview.json") &&
node "${first:?}" --check-preview "$stage" "$scratch/validate.json" "$scratch/preview.json" --timeout-seconds 120 --max-credit-micro-usd 18000
)
```

Stop unless the two previews match the three files for `measure`, with 120 seconds and one attempt. The example’s 18,000 micro-USD limit only checks the saved estimate. It grants no approval and sets no live spending cap.

If you later choose [one development run](TERMINAL.md#start-with-the-local-match), use `$HOME/november-orders` as the app root. Keep this stage. When saving the answer, set `local_id=november` and `input_file="$app/november.json"`. Use `node "$first"` in place of the First Worker `npx` prefix in both checks. Get separate approval to upload code and spend credit.
