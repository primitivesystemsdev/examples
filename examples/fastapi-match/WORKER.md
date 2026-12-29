# Would you host this invoice match?

Keep the 125-cent [SQLite worker sample](https://github.com/primitivesystemsdev/sqlite-report-worker/tree/v1.0.0) local. If a larger report has to finish while your machine is off, first check that the TypeScript job gives the same answer. Primitive runs that TypeScript job. Your Python worker and its queue stay where they are.

Choose one check below. Start at the root of a reviewed examples checkout in Bash or Zsh with Python 3.11+ and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Stop on error. Both checks work offline.

## Check the result you already saved

Use the original project. Its receipt doesn't include the owner or database. Check the project path and the queue before reading. You don't need to save or run another job.

From the examples checkout, prepare a private folder for this check.

```sh
umask 077
bring="$PWD/examples/bring-a-job"
scratch=$(mktemp -d "$HOME/november.XXXXXXXX") &&
stage="$scratch/stage"
```

**Choose the project that saved November.** For the `late-reports` sample from the pack, read the original `sample.json`.

```sh
app='/absolute/path/to/late-reports'
(cd "$app" && python3 -EBS -m late_reports check november sample.json) > "$scratch/receipt.json"
```

For the [Typer extension](https://github.com/primitivesystemsdev/sqlite-report-worker/blob/4d80648bff14b912b8d32a795a193d8c04c4b231/cpa/README.md) in Create Awesome Python App, use this instead. Set `app` to the original synced project containing `invoice-reports.sqlite`. Use your command name if you changed `my-cli`.

```sh
app='/absolute/path/to/invoice-cli'
(cd "$app" && uv run --offline --locked my-cli report check november 125 50 75 200) > "$scratch/receipt.json"
```

If the check succeeded, continue in the same shell.

```sh
python3 -ISB examples/fastapi-match/worker.py november "$stage" < "$scratch/receipt.json" &&
cat "$stage/jobs/"*
```

The [check](worker.py) accepts only the completed `november` sample. Both March and November need two invoices, but November also has an unused 200-cent invoice. The input digest distinguishes them. If the reply is missing or pending, check the original project again. Never save a second job to recover it.

## Time one larger calculation

This runs the [Python calculation](../../python/first_worker/app_jobs/calculation.py) once without a queue. It matches 250,000 cents against 98 invoices of 2,500 cents and two of 125,000. The last two cover it and no single invoice can.

```sh
umask 077
bring="$PWD/examples/bring-a-job"
scratch=$(mktemp -d "$HOME/larger-batch.XXXXXXXX") &&
stage="$scratch/stage" &&
python3 -ISB examples/fastapi-match/worker.py measure "$stage" &&
cat "$stage/jobs/"*
```

`localCalculationMs` is one wall-clock measurement on this machine. It excludes startup, queue time and network delays. Check representative timings against your request deadline before adding infrastructure.

## Replay the same input

Review the three printed files before running them. From the same shell, use the exact staged bytes.

```sh
node "$bring/replay.mjs" "$stage" < "$stage/input.json"
```

Expect `"matchesSavedResult":true` for `{"minimumInvoices":2}`. That confirms one local match. If interrupted, keep the stage and repeat just the replay. For a partial stage, repeat your chosen check in a fresh folder.

If the job fits your request deadline and you can afford to lose it, keep it inline. For one machine with persistent disk, keep SQLite. If the job must outlive that machine, [preview the TypeScript bundle and cap the estimated credit](README.md#if-you-need-hosting). Keep `scratch`, `stage` and `bring` from this shell. After both previews, [check the same invoice files for a terminal trial](README.md#use-the-invoice-files-in-a-terminal) with `measure` or `november`. Deployment and a paid run each require separate approval.
