# Will my CSV fit in a hosted job’s reply?

Finished the five-row grid demo? [Compare the complete 1,001-row CSV](POSTS.md) with the original saved export.

Suppose you only need November balances up to 26 cents. [This function](small-balances.mts) regenerates the [monthly worker’s](../first-export/worker.mjs) 100,000 synthetic rows and returns just that extract. The hosted comparison accepts **up to 65,536 bytes of JSON**, including quotes and escaped newlines. Check the worker receipt’s `bytes` before building anything.

| Maximum | Data rows | CSV bytes | JSON bytes | Can stage? |
| --- | ---: | ---: | ---: | --- |
| 26¢ | 2,710 | 61,049 | 63,762 | Yes |
| 27¢ | 2,810 | 63,338 | 66,151 | No |

From the checkout root, `node --test examples/bring-a-job/small-balances.test.mjs` checks both extracts against every matching row of the monthly fixture without opening a queue.

If you need all the rows, [keep the file workflow](../first-export/COMPARE.md). Don’t truncate an answer to pass the check. `--stage-job` reads a completed function request in `first-job/`. Leave the original `first-export/` queue and CSV alone.

## Save one local answer

Use Bash or Zsh on macOS or Linux with Node 24.24+ on 24.x. Start at the [examples checkout](../..) root. No network, SDK or account required. Review the code first. Run one block at a time and stop on any error.

```sh
first="$PWD/examples/first-worker.mjs"
files="$PWD/examples/bring-a-job"
```

Already have First Worker 0.64.0 installed? You can instead set `first` to its absolute `node_modules/.bin/primitive-first-worker` path and `files` to the folder containing [small-balances.mts](small-balances.mts) and [check-answer.mjs](check-answer.mjs).

For **your own calculation**, substitute your `.ts` or `.mts` file, named export and synthetic JSON in the setup block. Choose a trusted standalone function without imports, secrets, disk access or side effects. Keep the [input](README.md#stage-and-compare) and wrapped request within 256 KiB each. Skip the CSV save unless the answer is a string. Already have a completed function request? [Reuse it](README.md#stage-and-compare) instead of starting over.

Use private, persistent storage outside Git.

```sh
umask 077
mkdir -m 700 "$HOME/balance-trial" &&
cd "$HOME/balance-trial" &&
cp "$files/small-balances.mts" . &&
printf '%s\n' '{"month":"2026-11","maxCents":26}' > sample.json &&
node "$first" --init --from './small-balances.mts#smallBalances' &&
cat first-job/job.json small-balances.mts sample.json
```

Ignore setup’s demo commands. Check the binding and sample, then save once.

```sh
node first-job/worker.mjs request balances-26 < sample.json
```

Lost a local reply? Return to the same folder with the original `first` and `files` paths. Check the saved request without submitting again.

```sh
node first-job/worker.mjs confirm balances-26 < sample.json
```

Stop on `conflict` or unknown state, even on exit 0. Skip pickup for `succeeded`. Only for `pending`, with no worker running and permission to execute the function locally, pick up this ID.

```sh
node first-job/worker.mjs work-checked balances-26 < sample.json
```

After `succeeded`, optionally save the extract. If it exists, run only the second command.

```sh
node first-job/save-text.mjs balances-26 sample.json balances.csv &&
node first-job/save-text.mjs --check balances-26 sample.json balances.csv
```

## Review the exact job

Stage once in the same terminal. If `review/` already exists, skip the last line and verify it below.

```sh
scratch="$PWD"
stage="$scratch/review"
node "$first" --stage-job balances-26 measure "$stage" < sample.json
```

```sh
node "$first" --check-stage balances-26 measure "$stage" < sample.json &&
cat "$stage/jobs/calculation.ts" "$stage/jobs/measure.ts" "$stage/jobs/measure.json"
```

**Stop and read the calculation, wrapper and input schema.** Check the 30-second timeout and one attempt. The schema accepts fractional cents. Check that the function itself requires whole cents from 0 to 99. Keep `comparison.json` private with the original ID and input. Only if you approve running this code again locally, compare it and check the saved answer.

```sh
(
  set -o pipefail
  node "$first" --compare-job "$stage" < sample.json &&
  node first-job/worker.mjs result-checked balances-26 < sample.json |
    node "$files/check-answer.mjs" "$stage" sample.json
)
```

Expect `matchesSavedResult: true` and `inlineBytes: 63762` for this sample. Stop on any mismatch or `hostedTrialIssue`. These commands don’t deploy code or start a hosted run.

The free CSV trial runs a preset. Your own code needs a development project and workspace credit.

1. With approval to download build tools, keep `scratch` and `stage` set and [preview this job and check the estimate](../first-worker-package/README.md#check-a-30-second-job-locally). A match grants no spending approval.
2. **Using Next.js Server Actions?** [Continue in the app guide](../next-hosted-report/README.md#prepare-your-report-once) with this stage and the original shell. Skip terminal submission.
3. **Terminal only.** Get separate permission for deployment and for [one hosted comparison](TERMINAL.md#start-with-the-local-match). In the terminal guide use `local_id=balances-26`, the same `sample.json` and the 30-second settings.
4. After a lost terminal submission reply, [read the original records](TERMINAL.md#read-the-original-records) instead of resubmitting.
