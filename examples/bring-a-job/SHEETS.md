# Which sheet offer costs less for this batch?

Two orders need six panels. With a 3 mm blade, two 600 mm panels won't fit across a 1,200 mm sheet. Offer 2 uses three wider sheets for 4,850 cents delivered. Offer 1 looks cheaper per sheet but needs five, costing 5,800 cents.

These are **synthetic material estimates**. One stock size supplies the batch. Orders share one delivery and keep their offcuts separate. Waste includes blade loss. The layout heuristic can miss a cheaper fit and omits labour, tax and machine constraints. Don't use it to quote customers or direct cuts.

## Measure first

How long can the solver block your request thread? Replace 50 with the milliseconds left after allowing for database reads and sending the response. Review the [benchmark](sheet-budget.mjs) and [solver](sheet-quotes.mts). From the checkout root, use Node 24.24+ on 24.x or 26.15.1+ on 26.x.

```sh
node examples/bring-a-job/sheet-budget.mjs --budget-ms 50
```

`directMs` shows three calls per batch, including the first. `overBudgetCalls` counts how many ran long. The benchmark checks every offer for 6 and 5,400 panels without creating a queue. Times exclude startup and file reads. If only the larger batch runs long, try moving just that case off the request thread. Recheck under load before deciding. Hosted runtime is unmeasured.

### Try the worker

Review the [sample](sheet-quotes.json) before running trusted code with your permissions. Use Bash or Zsh from the same checkout root and a private persistent folder outside Git and synced folders. Keep the printed path. No account or install needed.

```sh
umask 077
bring="$PWD/examples/bring-a-job"
first="$bring/../first-worker.mjs"
entry='./sheet-quotes.mts#compareSheetQuotes'
scratch=$(mktemp -d "$HOME/sheet-demo.XXXXXXXX") &&
cd "$scratch" && pwd -P &&
cp "$bring/sheet-quotes.mts" . &&
cp "$bring/sheet-quotes.json" sample.json &&
node "$first" --try-function "$entry" --run-trusted --timing < sample.json
```

Stop on any error. The timing run discards its temporary queue. For [5,400 pieces across four orders](sheet-batch.json), substitute `sheet-batch.json` in the copy step in a fresh folder. Expect offer 3 first, 645 sheets and 3,274,750 cents. Offers are numbered from 1 in file order. Compare `calculationMs` with your request budget under representative load. Keep fast work inline. Use your existing queue if it fits.

## Save once and compare locally

In the same shell, stop on errors. Skip the generator's demo commands.

```sh
node "$first" --init --from "$entry" &&
node first-job/worker.mjs request sample-1 < sample.json
```

Check the saved request next. If the reply went missing, return to the original folder and start here. Keep the same input and ID.

```sh
node first-job/worker.mjs confirm sample-1 < sample.json
```

- `pending` with no active worker. Run `node first-job/worker.mjs work-checked sample-1 < sample.json` once.
- `succeeded`. Go straight to the saved result.
- Any other response or uncertainty. Stop and keep the original folder.

After success, look for offer 2 on six pieces or offer 3 on 5,400. To compare a standalone copy, use the original shell and a fresh review path.

```sh
node first-job/worker.mjs result-checked sample-1 < sample.json &&
stage="${scratch:?}/review" &&
node "${first:?}" --stage-job sample-1 measure "$stage" < sample.json &&
cat "$stage/jobs/"*
```

Review all three files before running `node "${first:?}" --compare-job "${stage:?}" < sample.json`. Expect `mode: local` and `matchesSavedResult: true`. Stop on any mismatch or `hostedTrialIssue`.

If your serverless app can't keep a worker and measured batches exceed the request budget, [check this stage](README.md#check-your-own-stage) with separately approved tools. A local match authorizes no upload or paid run. After any hosted attempt, [read the original records](TERMINAL.md#read-the-original-records) before doing anything else.
