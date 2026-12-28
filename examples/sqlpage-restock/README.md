# How many cases of the top seller would cover another day?

In [SQLPage’s sales example](https://github.com/sqlpage/SQLPage/tree/32e79de65a8eaeefe66aec871cb86e3e85e97ef7/examples/background-worker), the largest line in [sales.csv](https://github.com/sqlpage/SQLPage/blob/32e79de65a8eaeefe66aec871cb86e3e85e97ef7/examples/background-worker/sales.csv) is seven mugs. But the two pen sales add up to eight. You have three pens left and a case holds four. How many cases would cover another eight sales?

**Two cases, with three pens left over.** For this calculation alone, run it inline. The exercise shows how to save the inputs to a longer planning calculation and recover its answer after the caller exits. SQLPage keeps its own upload and Python worker. This separate local example never places an order or updates inventory.

## Try it without a database server

Review [the calculation](restock.mts), [the save step](save-plan.mjs) and [the exercise](check.mjs). From the examples repository root on macOS or Linux with Node 24.24+ on 24.x or 26.15.1+ on 26.x, run

```sh
node examples/sqlpage-restock/check.mjs
```

No install or account needed. The exercise uses a simulated query response and rejects incomplete snapshots before creating a queue. It then saves a complete one with a temporary First Worker, discards both the save and pickup replies and checks the original ID in separate processes. Changing the stock count must give a conflict. Expect `PEN-01`, `cases: '2'`, `spare_units: '3'` and a verified 97-byte JSON result. The exercise deletes its own temporary queue on exit.

## Keep a plan across restarts

**Already saved a plan?** Keep your original worker, code and input files. Don’t regenerate the worker or edit a saved snapshot. [Reopen it here](#reopen-a-saved-plan).

Use a private, persistent disk. Keep SQLPage’s PostgreSQL queue and Python worker for the upload. This optional second calculation uses Primitive’s local First Worker. It can run later without a connection to SQLPage.

From the examples repository root, copy the files once. Stop if the folder already exists.

```sh
repo=$(pwd -P) &&
mkdir -m 700 "$HOME/restock-plan" &&
cp examples/sqlpage-restock/restock.mts examples/sqlpage-restock/save-plan.mjs "$HOME/restock-plan/" &&
cd "$HOME/restock-plan"
```

Review the private copy of `restock.mts`. To try your own delivery simulation, put it in `planRestock` after `validateSnapshot`. The save step imports this module, so keep its top level free of work and side effects. In the same terminal, generate the worker once.

```sh
node "${repo:?}/examples/first-worker.mjs" --init --from './restock.mts#planRestock'
```

### Choose one snapshot

**From SQLPage.** Upload the synthetic `sales.csv` in [the running demo](https://github.com/sqlpage/SQLPage/tree/32e79de65a8eaeefe66aec871cb86e3e85e97ef7/examples/background-worker). When you see **Report ready**, copy the address from the browser. In the same terminal as above, replace the directory with the one where you ran `docker compose up` and paste the full link between the quotes. The last two numbers mean three units on hand and four per case. Supply these for the top seller.

```sh
node "$repo/examples/sqlpage-restock/read-report.mjs" /path/to/SQLPage/examples/background-worker \
  'http://localhost:8080/?report=YOUR-REPORT-ID' 3 4 snapshot.json &&
cat snapshot.json
```

[The reader](read-report.mjs) takes the UUID from the link without fetching the page. It runs [one read-only query](snapshot.sql) with `psql` inside the demo’s `db` container. It keeps `top_units` as decimal text so a PostgreSQL bigint stays exact. Check the UUID, `PEN-01` and `"8"` against the report. No job has been saved.

Stop on any error. If the report is waiting, reopen the link later. If it says **Invalid CSV**, fix the file and use the new link. The reader refuses to replace an existing file. This demo has no sign-in. A private app must check ownership before reading a report.

**Without SQLPage.** In a fresh workspace, use [the sample](snapshot.json) with a made-up report UUID.

```sh
cp -n "$repo/examples/sqlpage-restock/snapshot.json" snapshot.json
```

### Save the plan

Review the file and save once. The save step accepts only the six fields in [the sample](snapshot.json). It submits the exact bytes locally without running the calculation.

```sh
node save-plan.mjs restock-1 snapshot.json
```

If your first attempt says `Nothing submitted`, fix the file and try again. If you lost a reply or saw a conflict, leave the files unchanged and check the original request.

## Reopen a saved plan

Open a new terminal on the same machine and disk.

```sh
cd "$HOME/restock-plan" &&
node first-job/worker.mjs confirm restock-1 --input-file snapshot.json
```

- If `pending` and no worker is already running, review the function and run `node first-job/worker.mjs work-checked restock-1 --timeout-ms 120000 --input-file snapshot.json`. This sets a two-minute limit for a 90-second calculation. Keep this process running. After a disconnect or timeout, confirm again before deciding whether to pick it up.
- If `succeeded`, read the plan with `node first-job/worker.mjs result-checked restock-1 --input-file snapshot.json`.
- On conflict or error, stop. Check the original folder, input bytes and job definition. Don't resubmit to recover a reply.

Already saved just the four query fields? Stop. Picking up that ID again cannot supply the missing stock and case size. Keep its files and use a fresh workspace and ID for the corrected plan.

The SQLPage report ID identifies an upload. The local ID identifies one plan including the stock count and case size. For a deliberately revised plan, keep the old file and use a separate input file and a new local ID.

## Compare a longer plan before choosing a host

Keep the two-case formula inline. If your own `planRestock` takes 90 seconds, try a standalone copy. Use deterministic code with no imports or side effects. Fix any random seed. Need demand history? [The weekend example](../bring-a-job/WEEKENDS.md) uses paired daily totals.

**Already attempted a hosted run?** [Read the original records](../bring-a-job/TERMINAL.md#read-the-original-records). Don’t submit again.

For a disposable test, review [staging](../bring-a-job/stage.mjs) and [replay](../bring-a-job/replay.mjs). From the checkout root, run `node examples/sqlpage-restock/check.mjs --compare`. This adds one local replay to the exercise and removes the temporary files.

For a saved `restock-1`, first [confirm it succeeded](#reopen-a-saved-plan). Keep the original worker and exact synthetic input. Staging limits `on_hand` and `case_size` to 1,000,000,000 each. From the same checkout root in Bash or Zsh, stage once. Stop on errors or if `review/` already exists.

```sh
first="$(pwd -P)/examples/first-worker.mjs" &&
cd "$HOME/restock-plan" &&
scratch=$(pwd -P) &&
stage="$scratch/review" &&
node "$first" --stage-job restock-1 measure "$stage" --timeout-seconds 120 < snapshot.json &&
cat snapshot.json "$stage/jobs/"*
```

**Stop and review the input and all three job files.** Expect only the six snapshot fields, `top_units` as text, a 120-second limit and one attempt. Staging doesn’t run the calculation. If you approve running this copy once with your permissions, continue in the same shell.

```sh
node "${first:?}" --check-stage restock-1 measure "${stage:?}" --timeout-seconds 120 < snapshot.json &&
time node "$first" --compare-job "$stage" --timeout-seconds 120 < snapshot.json
```

Expect `{"mode":"local","matchesSavedResult":true,"job":"measure"}`. The replay checks the serialized result against the SHA-256 on the receipt. Timing includes startup. Stop on an error or `hostedTrialIssue`. If local execution works for you, finish here.

**Check the cost before any upload.** For a Primitive development project, keep this shell, `scratch` and `stage`. Use Node 24.24+ on 24.x. With permission to install the builder, follow just “For the build” in [the 120-second guide](../first-worker-package/README.md#stage-a-job-that-takes-over-30-seconds). Replace the First Worker `npx` prefix with `node "$first"` and `18000` with your limit in whole micro-USD.

At `usage-usd-1`, CLI 0.2.0 estimates a hold of 18,000 micro-USD ($0.018) for one run. Require both previews to match. This check sets no spending cap.

If the estimate fits, [compare one development run](../bring-a-job/TERMINAL.md#start-with-the-local-match). Under “Save the answer”, set `local_id=restock-1`, `input_file="$app/snapshot.json"` and `max_credit` to your chosen limit. Check the destination and current estimate. Get separate approvals to upload code and spend credit.
