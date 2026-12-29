# Check a TypeScript port against your first FastAPI worker

Replay the Full Stack FastAPI Template’s completed March example in
TypeScript or [start a new local demo](#save-work-replay). The [script](compare.py)
uses the same Python calculation revision for both. The [March check](#already-have-the-125-cent-march-receipt)
also works from a small ZIP. For the checkout commands, start at the
examples repository root. Use Bash or Zsh and stop on any error.

For the local check you need macOS or Linux, Python 3.11+ with SQLite,
and Node 24.24+ on 24.x or 26.15.1+ on 26.x. You can run it offline
without installing packages or creating an account.

Have a completed sales report or your own calculation?
[Compare your saved totals](#check-your-own-totals) with your TypeScript port.

Using the SQLite report worker pack? [Check your saved November report
or time a 100-invoice match](WORKER.md) from the checkout.

## Download the March example

Download [`fastapi-match.zip`](https://github.com/primitivesystemsdev/examples/releases/download/fastapi-march-f2190ad4/fastapi-match.zip)
into a new private folder outside your app. Open a terminal there and
check the download before extracting it.

```sh
printf '%s  %s\n' e7a91c3e15661e1948307aeb99d616e6d526bef92afdf9bae853c31799970921 fastapi-match.zip |
  shasum -a 256 -c - &&
  python3 -ISB -m zipfile -e fastapi-match.zip .
```

Open `fastapi-match/README.md` in the extracted folder. **Try March
without an account** runs a new local job. **Check a saved receipt**
uses the file you already have. Keep that file private.
`gh fastapi-worker compare` runs a separate demo.

Already have the checkout? [Try March without an account](#try-march-without-an-account)
or check the file below.

## Already have the 125-cent March receipt?

Using the FastAPI starter? [Save the completed March receipt](https://github.com/primitivesystemsdev/fastapi-background-worker/blob/3646f7a892179470db00db6da1d6851201538e70/README.md#compare-the-completed-march-match) from the original queue. The terminal summary leaves out the revision and input digest.

For the [template example](../../python/postgres_reports/full_stack/README.md#approve-a-payment-and-check-the-result),
check the original account and database first. The receipt identifies neither.
Save only the completed JSON body from `GET /api/v1/reports/march` (HTTP 200)
to a private file. Keep headers, keys and customer data out. Use the synthetic
50- and 75-cent invoices only.

[Use the ZIP](#download-the-march-example) or run these commands from the examples checkout.

```sh
umask 077
bring="$PWD/examples/bring-a-job"
receipt='/absolute/path/to/march.json'
scratch=$(mktemp -d "$HOME/fastapi-match.XXXXXXXX") &&
stage="$scratch/stage" &&
python3 -ISB examples/fastapi-match/compare.py march "$stage" < "$receipt" &&
cat "$stage/jobs/"*
```

The script checks the request ID, calculation revision, input digest and
result before staging the known sample. It never opens a queue or sends a
request. If the receipt is pending or different, return to the original
app and check it there. Never submit again to make a comparison.

Review the three job files, then [replay the saved answer](#replay-the-saved-answer).

## Try March without an account

Only for a new local exercise. If you have a receipt, use the saved file
instead. This demo uses the same Python worker with a fresh SQLite queue.
It does not contact your app or check anyone’s account.

From the folder containing `examples/`, review the files, then run this
block in Bash or Zsh. Stop on error. Keep the printed directory.

```sh
(
  umask 077
  scratch=$(mktemp -d "$HOME/fastapi-march.XXXXXXXX") &&
  printf 'Private demo in %s\n' "$scratch" &&
  python3 -ISB examples/fastapi-match/compare.py try-march "$scratch" &&
  stage="$scratch/stage" &&
  python3 -ISB examples/fastapi-match/compare.py march "$stage" < "$scratch/fastapi-match/march.json" &&
  node examples/bring-a-job/replay.mjs "$stage" < "$stage/input.json"
)
```

The worker saves two invoices for 50 and 75 cents and matches the
125-cent payment. Python reads the saved receipt in a fresh process.
Expect `"minimumInvoices":2` and then `"matchesSavedResult":true`.
To compare again, use the same `fastapi-match/march.json` with the
saved receipt instructions. Keep this demo separate from app downloads.

## Save, work, replay

For a fresh comparison, use a new private directory. This runs a different
payment through the [local queue](../../python/first_worker/app_jobs/jobs.py).

```sh
umask 077
bring="$PWD/examples/bring-a-job"
scratch=$(mktemp -d "$HOME/fastapi-match.XXXXXXXX") &&
stage="$scratch/stage" &&
python3 -ISB examples/fastapi-match/compare.py save "$scratch"
```

Expect `"state":"pending"`. The request is now in a new SQLite file under
`$scratch/fastapi-match`. A second process picks it up.

```sh
python3 -ISB examples/fastapi-match/compare.py work "$scratch" "$stage" &&
cat "$stage/jobs/"*
```

Expect `"state":"succeeded"` and `"result":{"minimumInvoices":2}`.
Review the three job files.

## Replay the saved answer

Use the stage from the path you chose above.

```sh
node "$bring/replay.mjs" "$stage" < "$stage/input.json"
```

Expect `"matchesSavedResult":true`. Both examples return two invoices,
so the answer alone cannot identify the batch. March uses 125 cents.
The fresh demo uses 12000 cents and invoices of 6000, 2500, 9000, 6000
and 3500. The two equal invoices cover it.
Counting 6000 just once means using 6000, 2500 and 3500 instead. Test more
than one batch before relying on a port of your own.

## Retry safely

For `march`, keep the original receipt and use a new private directory.

If `work` loses its reply, set `stage="$scratch/retry"` and run it again.
It accepts the finished request and leaves the saved result alone.
If `save` loses its reply, go on to `work`, which checks the record first.
If either step reports an unexpected queue, start over with a new `scratch`.

Run the local checks separately.

```sh
python3 -ISB examples/fastapi-match/test_compare.py
```

## If you need hosting

For a batch this small, keep it local. If a larger job needs to finish while
your machine is offline, check the TypeScript bundle and the maximum credit
for one run before deciding where to host it.

Switch to Node 24.24+ on 24.x and npm 11 for this step. Keep `scratch`,
`stage` and `bring` from this example. Follow only
[Preview the bundle](../django-match/README.md#preview-the-bundle).
The Django example shares the same three job files. Skip its queue setup.
You’ll need the verified Primitive CLI 0.2.0 and a builder download.
The preview runs locally.

For a limit of one US cent, check the two files you just saved.

```sh
node "$bring/check-preview.mjs" "$stage" "$scratch/validate.json" "$scratch/preview.json" --max-credit-micro-usd 10000
```

For this batch the CLI estimated up to 9,000 microdollars ($0.009) in
reserved credit for one run. Your final charge can differ. Use the estimate
from your own files. Stop if the comparison fails or the estimate exceeds
your limit.

If you need to compare one development run, choose either the [Node server
integration](../django-match/README.md#optional-separate-hosted-run) or the
[terminal below](#use-the-invoice-files-in-a-terminal). Only the TypeScript
job runs on Primitive. Upload and credit use each require separate approval.
A match covers one input. Keep the original Python receipt and queue.

### Use the invoice files in a terminal

**Already tried to submit?** [Read the original records](../bring-a-job/TERMINAL.md#read-the-original-records)
and stop. After an uncertain upload, check the active version first.

For one operator on a private persistent disk, keep the checkout, Node 24,
verified `cli`, `scratch` and `stage` from the matching replay and previews.
If the starter linked you to an older checkout, use this checkout for the
check and keep the original March files. Leave the Python queue in place.
Set `invoice` below to match the original request. All four samples return
two invoices, so the answer alone can't identify which one you ran.

| Saved request | `invoice` |
| --- | --- |
| [100-invoice calculation](WORKER.md#time-one-larger-calculation) | `measure` |
| March receipt | `march` |
| November receipt | `november` |
| 12,000-cent demo | `equal-invoices` |

From the examples root, set your credit limit and an unused absolute records
path outside Git and synced folders. The [offline check](prepare_trial.py)
compares the selected sample and job files byte for byte, checks both
estimates and saves `comparison.json` and `result.json`. It needs no app
server, new queue or project key.

```sh
umask 077
set +x
unset JOBS_API_KEY job_name job_seconds job_cost reviewed_files
invoice=measure
max_credit=10000
records="$HOME/invoice-trial"
input_file="${stage:?}/input.json"
test "${stage%/*}" = "${scratch:?}" &&
matched=$(python3 -ISB examples/fastapi-match/prepare_trial.py "$invoice" "$stage" "$records" \
  --max-credit-micro-usd "$max_credit") &&
reviewed_files=$(shasum -a 256 "$input_file" "$stage/comparison.json" "$records/result.json") &&
IFS=' ' read -r job_name job_seconds job_cost <<< "$matched" &&
local_id=$(python3 -ISB -c 'import uuid; print(uuid.uuid4())') &&
printf '%s, %s seconds, %s micro-USD of credit\n' "$job_name" "$job_seconds" "$job_cost"
```

Expect `payment-match, 30 seconds, 9000 micro-USD of credit` with CLI 0.2.0.
This estimate sets no spending cap. Stop on any error. Keep existing records.
You can stop here or [get the terminal helper](../bring-a-job/TERMINAL.md#get-the-terminal-helper).
Return here after verifying the ZIP. Use your tools path if you changed it.

```sh
trial="$HOME/hosted-trial-tools-55f3ed59/hosted-trial/examples/bring-a-job/terminal.mjs"
test -f "$trial" && test -x "${cli:?}" &&
  node "${trial%/*}/check-answer.mjs" "$stage" "$input_file" --rehearse < "$records/result.json"
```

Expect a simulated lost reply with `unknown`. Stay in this shell and keep
the original Python stage. For a separately approved development
trial, continue at [Check the destination](../bring-a-job/TERMINAL.md#check-the-destination-before-you-deploy).
You've already saved and checked the answer here. Skip the Node worker
steps. Keep the Python stage and replace the guide's `measure-trial` with
your actual `records` path. If the plan expires before upload, use the
invoice steps here with a fresh records folder. Only `matched` confirms
agreement with the saved answer. A different answer can still cost credit.

**Missing the local answer after acceptance?** Only after the [offline check](../bring-a-job/TERMINAL.md#read-the-original-records)
confirms `accepted`, stop writers and check that `result.json` is missing
in the original records directory. Restore the original `stage`, `records`
and `trial` paths. Use the saved Python files with the verified ZIP.

```sh
(unset JOBS_API_KEY && node "${trial%/*}/restore-answer.mjs" "${records:?}" \
  "${stage:?}/input.json" < "$stage/result.json")
```

Expect `restored`. That only restores the local answer. Resume the read steps.

## Check your own totals

A port that returns 41 instead of 40 can still pass its own replay.
Compare it with the [FastAPI sales worker](../../python/first_worker/app_jobs/README.md#adapt-the-calculation)
before considering a hosted run. Use the examples checkout. The March ZIP
only checks the invoice example.

**No receipt yet?** From the checkout root, run
`python3 -ISB examples/fastapi-match/test_sales_pair.py`. This [offline test](test_sales_pair.py)
uses both workers in a temporary folder without starting an API. Both get
40 for 17 and 23. Reversing the input still gives 40 but fails the receipt
check. A port that gives 41 also fails. All three pass their own TypeScript
replay. The test removes its queues when it finishes.

For a report you've already run, use the original receipt.

1. Check the original account, owner, queue and approval. The receipt
   doesn't identify them. Save just the completed JSON body of
   `GET /api/reports/may` as a private file. Don't POST again.
2. Use the exact approved `report_jobs/calculation.py`. Its revision
   doesn't cover installed packages or an imported `sales.py`.
3. Work with synthetic data and trusted, side-effect-free code. Keep
   secrets out. For a fresh TypeScript comparison, start at the checkout root.

```sh
umask 077
ex="$PWD/examples"
bring="$ex/bring-a-job"
receipt='/absolute/path/to/may.json'
calc='/absolute/path/to/report_jobs/calculation.py'
app=$(mktemp -d "$HOME/sales-port.XXXXXXXX") &&
cd "$app" &&
printf '%s\n' "$app" &&
printf '%s\n' '{"amounts":[17,23]}' > sample.json
```

Save the TypeScript port as `total.mts` there. For a different calculation,
use its approved `model_dump()` dictionary in `sample.json` including defaults
and field names, change the port and replace `may` below. Use integers for
numbers and return an object of named safe integer totals without `artifactId`.

```ts
export function total({ amounts }: { amounts: number[] }) {
  if (!amounts.length || amounts.length > 100 ||
      amounts.some(n => !Number.isInteger(n) || Math.abs(n) > 1_000_000_000)) {
    throw new Error("Check the amounts")
  }
  return { total: amounts.reduce((sum, n) => sum + n, 0) }
}
```

Review the code before running it with your permissions. This creates one
local TypeScript request. Save the app and scratch paths. If interrupted,
use `node first-job/worker.mjs confirm report-1 < sample.json` in that app
and follow `first-job/README.md` before continuing.

```sh
scratch=$(mktemp -d "$HOME/sales-review.XXXXXXXX") &&
stage="$scratch/review" &&
printf '%s\n' "$scratch" &&
node "$ex/first-worker.mjs" --init --from './total.mts#total' &&
node first-job/worker.mjs request report-1 < sample.json &&
node first-job/worker.mjs work-checked report-1 < sample.json &&
node "$bring/stage.mjs" report-1 measure "$stage" < sample.json &&
cat "$stage/jobs/calculation.ts" "$stage/jobs/measure.ts" "$stage/jobs/measure.json"
```

Review all three staged files. Replay runs the staged port once. The
[second check](check_port.py) reads the saved results without running
either calculation. It checks the Python ID, revision and input, then
the exact TypeScript input and answer against the stage.

```sh
(
  set -o pipefail
  node "$bring/replay.mjs" "$stage" < sample.json &&
  node first-job/worker.mjs result-checked report-1 < sample.json |
    python3 -ISB "$ex/fastapi-match/check_port.py" may "$calc" "$receipt" sample.json "$stage"
)
```

For May both workers should return `{"total":40}`. Expect
`matchesSavedResult` and `matchesPythonResult` both true. Stop on any error
or difference. A match covers one input.
Keep the original receipt, files and queue. For a corrected port, use a
new private folder.

Keep small sums local. If your calculation must outlive the machine, you
can [check the bundle and estimate](../bring-a-job/README.md#check-your-own-stage)
in the same shell with [Node 24 and the verified CLI](../bring-a-job/README.md#check-the-bundle).
Only the TypeScript job runs on Primitive. For one development run,
[use the terminal helper](../bring-a-job/TERMINAL.md#get-the-terminal-helper)
with `report-1` and `sample.json`. Deployment and spending credit each need
separate approval.

After a possible submission, [read the original records](../bring-a-job/TERMINAL.md#read-the-original-records).
Don't submit again. Look for `matched` to confirm the hosted answer agrees
with the TypeScript result you checked against Python. A different result
can still cost credit.
