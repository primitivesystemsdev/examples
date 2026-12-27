# How many cases of the top seller would cover another day?

In [SQLPage’s sales example](https://github.com/sqlpage/SQLPage/tree/212394e0a78e63ac7cb1b46b322354cdf77370a6/examples/background-worker), the largest line in [sales.csv](https://github.com/sqlpage/SQLPage/blob/212394e0a78e63ac7cb1b46b322354cdf77370a6/examples/background-worker/sales.csv) is seven mugs. But the two pen sales add up to eight. You have three pens left and a case holds four. How many cases would cover another eight sales?

**Two cases, with three pens left over.** For this calculation alone, run it inline. The exercise shows how to save the inputs to a longer planning calculation and recover its answer after the caller exits. SQLPage keeps its own upload and Python worker. This separate local example never places an order or updates inventory.

## Try it without a database server

Review [the calculation](restock.mts), [the save step](save-plan.mjs) and [the exercise](check.mjs). From the examples repository root on macOS or Linux with Node 24.24+ on 24.x or 26.15.1+ on 26.x, run

```sh
node examples/sqlpage-restock/check.mjs
```

No install or account needed. The exercise rejects incomplete snapshots before creating a queue. It then saves a complete one with a temporary First Worker, discards both the save and pickup replies and checks the original ID in separate processes. Changing the stock count must give a conflict. Expect `PEN-01`, `cases: '2'`, `spare_units: '3'` and a verified 97-byte JSON result. The exercise deletes its own temporary queue on exit.

## Keep a plan across restarts

**Already saved a plan?** Keep your original worker, code and input files. [Reopen it here](#reopen-a-saved-plan).

Use a private, persistent disk. [snapshot.json](snapshot.json) has a made-up report UUID and works as is. If you already have a synthetic [SQLPage report](https://github.com/sqlpage/SQLPage/blob/212394e0a78e63ac7cb1b46b322354cdf77370a6/examples/background-worker/sqlpage/migrations/0001_jobs.sql), you can instead take these four fields from its completed row. Bind the report UUID as `$1` in your PostgreSQL client.

```sql
SELECT CAST(id AS text) AS report_id, status, top_sku, CAST(top_units AS text) AS top_units
FROM sales_reports
WHERE id = $1 AND status = 'done';
```

Stop if there's no matching row. Keep `top_units` as decimal text because PostgreSQL bigint can exceed JavaScript’s safe integer range. The SQLPage demo has no sign-in. A private app must check ownership before reading a report.

Want to simulate demand across different delivery schedules? Before generating the worker, put that calculation inside `planRestock` after `validateSnapshot`. The save step imports this module, so keep its top level free of work and side effects.

From the repository root, run once for a new workspace. Stop if the folder already exists.

```sh
repo=$(pwd -P) &&
mkdir -m 700 "$HOME/restock-plan" &&
cp examples/sqlpage-restock/restock.mts examples/sqlpage-restock/save-plan.mjs \
  examples/sqlpage-restock/snapshot.json "$HOME/restock-plan/" &&
cd "$HOME/restock-plan" &&
node "$repo/examples/first-worker.mjs" --init --from './restock.mts#planRestock'
```

If you're using the query, replace the four report fields in the copied `snapshot.json`. Set `on_hand` (whole units, zero or more) and `case_size` (whole units, at least one) for that SKU. The query alone leaves both out.

Review the file and save once. This checks the six fields and submits those exact bytes without running the calculation.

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
