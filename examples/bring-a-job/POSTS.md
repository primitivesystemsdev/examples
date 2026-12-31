# Compare the whole November export

Finished the [five-row grid demo](../react-admin-export/ZIP.md)? Start with its
`posts.csv` and original `first-job/`. Use only the synthetic November DESC
export for owner `demo`. If you may have submitted a hosted run already,
[check that run](TERMINAL.md#read-the-original-records) and stop.

This export is fast enough to keep local. To rehearse moving a slower one,
check that a standalone job returns every byte. The demo binds to
`posts.mjs`. Staging needs TypeScript, so use a separate folder and add just
a parameter type to the reviewed [function](../react-admin-export/posts.mjs).
Only the month and sort go into the calculation. It generates its own rows.

From the examples checkout root on macOS or Linux, use Bash or Zsh and Node
24.24+ on 24.x. Set `grid` to the absolute path of the original trusted demo
folder. Stay in this shell and stop on any error.

```sh
umask 077
files="$PWD/examples/bring-a-job"
first="$PWD/examples/first-worker.mjs"
original=published-v1.demo.2026-11.DESC
cmp examples/react-admin-export/posts.mjs "${grid:?}/posts.mjs" &&
mkdir -m 700 "$HOME/posts-trial" &&
cd "$HOME/posts-trial" &&
scratch=$(pwd -P) &&
stage="$scratch/review" &&
printf '%s' '{"month":"2026-11","order":"DESC"}' > sample.json &&
(cd "$grid" && node first-job/save-text.mjs --check "$original" "$scratch/sample.json" posts.csv) &&
sed 's/exportPosts({ month, order })/exportPosts({ month, order }: { month: string; order: string })/' "$files/../react-admin-export/posts.mjs" > posts.mts &&
node "$first" --init --from './posts.mts#exportPosts' &&
cat posts.mts first-job/job.json
```

Expect `verified` and 21,824 CSV bytes. Inspect the copy before running it.
Skip setup’s sample commands. Save once in the new folder only.

```sh
node first-job/worker.mjs request report-1 < sample.json &&
node first-job/worker.mjs work-checked report-1 < sample.json
```

If interrupted, check `node first-job/worker.mjs confirm report-1 < sample.json`.
Only repeat pickup for `pending` with no active worker. After `succeeded`,
stage once. If `review/` exists, skip staging and check the copy below.

```sh
node "$first" --stage-job report-1 measure "$stage" < sample.json
```

```sh
node "$first" --check-stage report-1 measure "$stage" < sample.json &&
cat "$stage/jobs/"*
```

Review all three files. If trusted, replay locally and compare with the
**original grid request**. These steps use no account or network.

```sh
(
  set -o pipefail
  node "$first" --compare-job "$stage" < sample.json &&
  (cd "$grid" && node first-job/worker.mjs result-checked "$original" < "$scratch/sample.json") |
    node "$files/check-answer.mjs" "$stage" sample.json
)
```

Require `"matchesSavedResult":true` and `"inlineBytes":23828` with no errors.
JSON quotes and escaped line breaks explain the larger size.

For one optional development comparison, stay in `posts-trial/` with the
same variables. With permission to download build tools, [check both offline
previews and the estimate](../first-worker-package/README.md#check-a-30-second-job-locally).
Then [use the terminal helper](TERMINAL.md#get-the-terminal-helper) with
`report-1`, `sample.json`, `measure` and 30 seconds. Uploading code and
spending credit need separate approvals. After any submission attempt,
read the original records. Only `matched` verifies the complete hosted answer.
