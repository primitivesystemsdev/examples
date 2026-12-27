# How many cases of the top seller would cover another day?

In [SQLPage’s sales example](https://github.com/sqlpage/SQLPage/tree/212394e0a78e63ac7cb1b46b322354cdf77370a6/examples/background-worker), the largest line in [sales.csv](https://github.com/sqlpage/SQLPage/blob/212394e0a78e63ac7cb1b46b322354cdf77370a6/examples/background-worker/sales.csv) is seven mugs. But the two pen sales add up to eight. You have three pens left and a case holds four. How many cases would cover another eight sales?

**Two cases, with three pens left over.** For this calculation alone, run it inline. The exercise shows how to save the inputs to a longer planning calculation and recover its answer after the caller exits. SQLPage keeps its own upload and Python worker. This separate local example never places an order or updates inventory.

## Try it without a database server

Review [the calculation](restock.mts) and [the exercise](check.mjs). From the examples repository root on macOS or Linux with Node 24.24+ on 24.x or 26.15.1+ on 26.x, run

```sh
node examples/sqlpage-restock/check.mjs
```

No install or account needed. The exercise generates a First Worker in a temporary directory, discards both the save and pickup replies and checks the original ID in separate processes. Changing the stock count must give a conflict. Expect `PEN-01`, `cases: '2'`, `spare_units: '3'` and a verified 97-byte JSON result. The exercise deletes its own temporary queue on exit.

## Keep a plan across restarts

Use a private, persistent disk. [snapshot.json](snapshot.json) has a made-up report UUID and works as is. If you already have a synthetic [SQLPage report](https://github.com/sqlpage/SQLPage/blob/212394e0a78e63ac7cb1b46b322354cdf77370a6/examples/background-worker/sqlpage/migrations/0001_jobs.sql), you can instead take these four fields from its completed row. Bind the report UUID as `$1` in your PostgreSQL client.

```sql
SELECT CAST(id AS text) AS report_id, status, top_sku, CAST(top_units AS text) AS top_units
FROM sales_reports
WHERE id = $1 AND status = 'done';
```

Stop if there's no matching row. Keep `top_units` as decimal text because PostgreSQL bigint can exceed JavaScript’s safe integer range. Use the stock and case size for that SKU. The SQLPage demo has no sign-in. A private app must check ownership before reading a report.

From the repository root, run once for a new workspace. Stop if the folder already exists.

```sh
repo=$(pwd -P) &&
mkdir -m 700 "$HOME/restock-plan" &&
cp examples/sqlpage-restock/restock.mts examples/sqlpage-restock/snapshot.json "$HOME/restock-plan/" &&
cd "$HOME/restock-plan" &&
node "$repo/examples/first-worker.mjs" --init --from './restock.mts#planRestock'
```

Review the copied input and make any changes before saving.

```sh
node first-job/worker.mjs request restock-1 --input-file snapshot.json
```

Keep the original files unchanged. Open a new terminal or start here after a lost reply.

```sh
cd "$HOME/restock-plan" &&
node first-job/worker.mjs confirm restock-1 --input-file snapshot.json
```

- If `pending` and no worker is already running, review the function and run `node first-job/worker.mjs work-checked restock-1 --input-file snapshot.json`. If the reply is lost, confirm again.
- If `succeeded`, read the plan with `node first-job/worker.mjs result-checked restock-1 --input-file snapshot.json`.
- On conflict or error, stop. Check the original folder, input bytes and job definition. Don't resubmit to recover a reply.

The SQLPage report ID identifies an upload. The local ID identifies one plan including the stock count and case size. For a deliberately revised plan, keep the old file and use a separate input file and a new local ID.
