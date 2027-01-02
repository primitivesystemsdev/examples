# Will the same hosted job accept the next order?

Your TypeScript function works. Your web host can stop it when the request ends.
Before paying for a worker, run a second known answer
through the **same** Primitive job. Staging each order separately could give
you two different input schemas.

For example, a [shipping quote](../shipping-quote/README.md) can handle 20,000
items locally. Its staged parser accepts at most **1,000**. Even 1,001 one-gram
items that fit in one box can fail before the calculation starts.

**Already tried to submit a hosted job?** [Read the original records](../bring-a-job/TERMINAL.md#read-the-original-records).
Never submit again to check. For a local save, [confirm the original ID](#check-the-local-save).

For a quick offline rehearsal, review the [test](check.test.mjs) and run
`node --test examples/staged-cases/check.test.mjs` at the checkout root with
Node 24.24+ on 24.x or 26.15.1+ on 26.x on macOS or Linux. It saves one synthetic order in a
temporary directory, drops the reply, checks the tie and both size limits,
then simulates a lost hosted reply. It removes the temporary files.

## Have a compared stage?

From a reviewed checkout, set `check` to the absolute path of [check.mjs](check.mjs).
In your original private app folder, after [checking the stage and comparing the job](#stage-one-job),
pass the stage, original input and known answer, then one to eleven different input and answer pairs.

```sh
unset JOBS_API_KEY
node "${check:?}" --run-trusted review sample.json expected.json tie.json tie-expected.json
```

Use synthetic JSON and trusted code only. The checker verifies the first input
bytes and the compact JSON of the first answer against `comparison.json`.
Keep the original result's field order. It runs **only the extra cases**, each
in a fresh thread with the staged timeout and your local permissions. No sandbox.
It compares the returned JSON values, including array order, without printing them.
For a top-level array, pass the original array. The checker uses the stage's
`items` wrapper and counts the entire request against 256 KiB.

Exit 0 with `savedAnswerMatches: true` and `additionalMatches: 1` means the
saved answer and one extra case passed locally. Keep `comparisonSha256`
to identify this comparison during review. It doesn't identify the queue or
prove a hosted run. Stop on a mismatch. A case number starts at 1.

## Start with a new calculation

Use Bash or Zsh and Node 24.24+ on 24.x or 26.15.1+ on 26.x on macOS or Linux. Work on a private
persistent disk with hard links, outside Git and synced folders. Start at the
root of a trusted examples checkout. These steps use Node alone. No install,
account, upload or paid run. Keep the same shell and stop on errors.

```sh
umask 077
unset JOBS_API_KEY
examples="$(pwd -P)/examples"
first="$examples/first-worker.mjs"
check="$examples/staged-cases/check.mjs"
app=$(mktemp -d "${HOME:?}/quote-check.XXXXXXXX") &&
  cd "$app" && pwd -P &&
  cp "$examples/shipping-quote/quote.mts" "$examples/shipping-quote/expected.json" . &&
  cp "$examples/shipping-quote/order.json" sample.json &&
  cp "$examples/staged-cases/tie.json" "$examples/staged-cases/tie-expected.json" .
```

Keep the printed directory. To use your own function, start in a fresh private
folder with your own four JSON files. Use an independent expected answer from
your tests. Replace `./quote.mts#quote` with the named export of a standalone
`.mts` or `.ts` file. Review it for imports, secrets, logs and side effects.
Hosted jobs here have no network or filesystem access.

```sh
node "${first:?}" --check-entry './quote.mts#quote' &&
  node "$first" --check-stage-input < sample.json &&
  node "$first" --init --from './quote.mts#quote'
```

Inspect the generated worker and `first-job/job.json`. Only for a new local
request, save once. Skip the demo commands printed during setup.

```sh
node first-job/worker.mjs request parcel-4 < sample.json
```

### Check the local save

Even if the reply was lost, use the original folder, worker, disk, ID and
unchanged bytes. To restore `first` and `check` in a new shell, use the same
checkout paths above. Don't create another folder.

```sh
node first-job/worker.mjs confirm parcel-4 < sample.json
```

A conflict can exit zero. Stop on conflict, errors or uncertainty. Skip pickup
if already `succeeded`. Only for `pending` with no active worker and permission
to run the calculation, continue with

```sh
node first-job/worker.mjs work-checked parcel-4 --timeout-ms 120000 < sample.json
```

After a timeout or lost reply, confirm again. The result may already be saved.

### Stage one job

After success, set these variables in the original app directory.

```sh
scratch=$(pwd -P)
stage="$scratch/review"
local_id=parcel-4
```

Only for a new stage, run this once. If you already staged this request,
keep that review and skip creation.

```sh
node "${first:?}" --stage-job "$local_id" measure "$stage" --timeout-seconds 120 < sample.json
```

Read all three files under `review/jobs/` before proceeding. Check the source,
parser and manifest. The comparison runs the job locally again.

```sh
node "${first:?}" --check-stage "${local_id:?}" measure "${stage:?}" --timeout-seconds 120 < sample.json &&
  node "$first" --compare-job "$stage" --timeout-seconds 120 < sample.json
```

Require `matchesSavedResult: true` and no `hostedTrialIssue`. Now
[check both answers](#have-a-compared-stage). The original costs 178 cents
with cuts after items 2 and 4. In the second, both two-box plans cost six cents.
The tie-break picks `[1,3]`. An answer of `[2,3]` fails even at the same price.

### Rehearse losing the hosted reply

```sh
(
  set -o pipefail
  unset JOBS_API_KEY
  node first-job/worker.mjs result-checked "${local_id:?}" < sample.json |
    TMPDIR="$PWD" node "${first:?}" --check-answer "${stage:?}" sample.json --rehearse
)
```

Require exit 0 and `simulationOnly: true`. Each disposable ledger sees one
simulated run. A recorded receipt reopens as `unverified`. Losing the reply
before saving the receipt leaves `unknown`. Neither proves success.

## Decide whether to upload

Keep this tiny quote inline. If real orders can exceed 1,000 items, keep the
calculation on your own worker or change the representation and retest. Splitting
a shipment can change the cheapest packing. The [test](check.test.mjs) tries both
1,000 and 1,001 items with the same two-cent box.

[Estimate how long two orders might wait](../own-function/acceptance/README.md#time-a-burst-of-reports)
with a local worker, using your own exported `buildReport` function.

For a slow, self-contained calculation that fits, keep your original stage.
Follow only the [120-second build block](../bring-a-job/README.md#check-a-job-that-takes-over-30-seconds)
starting with `umask 077` and `set -C`. Set `bring="$examples/bring-a-job"`
and `cli` to your verified CLI 0.2.0 path first. Get approval for the builder
download. Check both offline previews and the credit estimate before sign-up.

To try one real development run, use the [terminal helper](../bring-a-job/TERMINAL.md#get-the-terminal-helper)
and [save the answer](../bring-a-job/TERMINAL.md#save-the-answer) with
`local_id=parcel-4`, `sample.json`, the original worker and the same stage.
Review the destination and approve the code upload separately from sending
input and spending credit. Keep the private records folder and approved review
digest together. After any attempt, [read that receipt](../bring-a-job/TERMINAL.md#read-the-original-records).
