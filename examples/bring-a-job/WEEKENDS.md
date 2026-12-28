# How many cases will cover the next eight weekends?

A shop has 630 units and buys cases of 12. **Nine cases** bring stock to 738 units, enough for at least 95% of the simulations. Eight cases leave it at 726, below the simulated cutoff of 737.

**Lost a reply?** [Check the original local request](#check-the-original-local-request) or, after any hosted submission attempt, [read the original records](TERMINAL.md#read-the-original-records). Never resubmit to check.

## Save one local job

Start at the [checkout root](../..). Use Bash or Zsh on macOS or Linux, Node 24.24+ on 24.x or 26.15.1+ on 26.x and private, persistent storage outside Git and synced folders. The included First Worker CLI (tested with 0.57.0) runs offline without installation. Stop on errors or unexpected output.

Review [the reader](weekend-input.mjs) and [the calculation](replenish.mts). SQLite holds 16 synthetic daily totals in memory. The reader requires one complete row per weekend day for the same shop and product. Only the paired totals and planning numbers enter the snapshot.

```sh
files="$PWD/examples/bring-a-job"
mkdir -m 700 "$HOME/weekend-shop" &&
cd "$HOME/weekend-shop" &&
cp "$files/replenish.mts" . &&
node "$files/weekend-input.mjs" > sample.json &&
node "$files/../first-worker.mjs" --init --from './replenish.mts#planWeekends' &&
cat first-job/job.json sample.json
```

Skip setup’s `demo-1` commands. Review the files before allowing the code to run with your permissions. Save once. Expect `loaded`, then `pending`.

```sh
node first-job/worker.mjs check-module &&
node first-job/worker.mjs request report-1 < sample.json
```

## Check the original local request

A new terminal is fine. Keep the original worker and exact `sample.json`, including the final newline.

```sh
cd "$HOME/weekend-shop" &&
node first-job/worker.mjs confirm report-1 < sample.json
```

Stop on `conflict` even with exit code 0. For `succeeded`, skip pickup. Only run this for `pending` when no worker is processing it. After interruption, return to `confirm`.

```sh
node first-job/worker.mjs work-checked report-1 < sample.json
```

After `succeeded`, read the saved answer.

```sh
node first-job/worker.mjs result-checked report-1 < sample.json
```

```json
{"trials":100000,"shortBefore":65703,"unitsAt95":737,"extraCases":9,"shortAfter":4763}
```

For each of the next eight weekends, the model draws one of the eight past weekends at random. Each is equally likely and can appear again. Saturday and Sunday stay together. The fixed seed makes the result repeatable. Demand exceeded stock in 65,703 simulations before the order and 4,763 after it.

Treat this as a worker test. Sales stand in for demand. Sold-out days can hide demand. It assumes no other sales or deliveries and misses trends, holidays and unseen peaks.

## Compare a standalone copy offline

In a new shell, first restore `files="$PWD/examples/bring-a-job"` from the same checkout root. Stage once. If `review/` already exists, stop and keep it intact.

```sh
cd "$HOME/weekend-shop" &&
scratch=$(pwd -P) &&
stage="$scratch/review" &&
first="${files:?}/../first-worker.mjs" &&
node "$first" --stage-job report-1 measure "$stage" --timeout-seconds 120 < sample.json &&
cat "$stage/jobs/"*
```

Review all three files before running the copy locally. Check that `measure` allows one attempt with a 120-second timeout.

```sh
node "${first:?}" --compare-job "${stage:?}" --timeout-seconds 120 < sample.json
```

Expect `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. Stop on a mismatch or `hostedTrialIssue`. If local execution meets your needs, finish here.

Optionally rehearse a lost reply in the same shell using disposable records.

```sh
(
  set -o pipefail
  unset JOBS_API_KEY
  node first-job/worker.mjs result-checked report-1 < sample.json |
    node "${files:?}/check-answer.mjs" "${stage:?}" sample.json --rehearse
)
```

Look for `simulationOnly: true` and one simulated run per scenario. A saved receipt reopens as `unverified`. A lost reply leaves the outcome `unknown`. Neither authorizes a retry.

**Considering a hosted run?** Keep this app, `report-1`, `sample.json`, `scratch` and `stage`. Follow only the [build step for 120 seconds](../first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds) before the [terminal guide](TERMINAL.md#start-with-the-local-match). Replace the First Worker `npx` prefix with `node "$first"` in the checks. Upload and spending require separate approvals. The match covers one input locally.
