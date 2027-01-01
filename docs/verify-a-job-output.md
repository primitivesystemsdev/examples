# Save a worker’s CSV without overwriting a good copy

If an agent retries `node worker.mjs csv november > november.csv`, the
shell can empty the file before the worker even checks the ID.

Just want the CSV without Python? Use `save-csv.mjs` in [a new starter](first-worker.md#keep-a-worker-you-can-edit)
or [add it to your existing folder](first-worker.md#save-a-csv-from-an-older-starter).

Here a small Python command checks the bytes against the worker’s saved
receipt. You can come back in another terminal and verify the file without
running the export again.

Need an Excel file? [Build a workbook after the request ends](#build-a-workbook-after-the-request-ends).

## Check a download on another machine

Have the original tutorial CSV but no queue or receipt? Review [read-back.mjs](../examples/first-export/read-back.mjs) and save it beside the download. Use Node 24.24+ on 24.x or 26.15.1+ on 26.x. Give it the month you asked for, even if the filename says something else.

```sh
node read-back.mjs 2026-11 november.csv
```

For November, expect 100,000 rows, 49,796,904 cents and 2,377,880 bytes. The script checks every line, including the month, row order, amount and final newline. It prints the SHA-256 so you can also compare it with a trusted receipt.

If a byte differs, keep the download and check the month and reported line before requesting another copy. The script reads one file. It can't tell who created it. It applies only to the unchanged sample. For a different export, use the receipt check below and compare the contents with your own records.

## Get the two tools

Use Bash or Zsh, Node 24.24+ on 24.x or 26.15.1+ on 26.x, npm 11 and
Python 3.10+ on a local disk that supports hard links. The data is
synthetic and you don’t need an account.

Review [our proposed `job-output.py` script](https://github.com/gptme/gptme-contrib/blob/421a1b943ecc680f1fe15e3532320768d2ed7247/scripts/job-output.py)
from [gptme-contrib #3707](https://github.com/gptme/gptme-contrib/pull/3707).
It uses only the standard library. These steps use that exact revision
and run without gptme. The CSV worker supplies the receipt.

Save the reviewed file outside the example. Set `JOB_OUTPUT` to its
absolute path, e.g. `JOB_OUTPUT="$HOME/Downloads/job-output.py"`. Check
with `shasum -a 256 "$JOB_OUTPUT"` or `sha256sum "$JOB_OUTPUT"`. Stop
unless the SHA-256 is
`5227dc8362ba11245872393ee6cbfc6a759f49b212ba41a710d3c56dc61ce931`.

## Finish one job

The next commands create a private directory in your home folder and use
npm to download the worker. Stop if a step fails. Keep the printed path.

```sh
job_dir=$(mktemp -d "$HOME/job-output.XXXXXXXX") &&
cd "$job_dir" &&
npm exec --yes --workspaces=false --ignore-scripts --package=@primitivesystemsdev/first-worker@0.17.0 -- primitive-first-worker --init &&
cd first-export &&
pwd -P &&
node --test worker.test.mjs &&
node worker.mjs request november 2026-11
```

The requesting process has exited. Reopen the printed directory in a new
terminal. Set `JOB_OUTPUT` again if needed. Finish the original request
and save its receipt in a new file.

```sh
node worker.mjs work november &&
(umask 077 && set -C && node worker.mjs status november > receipt.json) &&
cat receipt.json
```

`set -C` refuses to overwrite an existing receipt. Continue only if yours matches this one.

```json
{"id":"november","month":"2026-11","status":"succeeded","rows":100000,"bytes":2377880,"sha256":"0521686ea4ff8ff6890666933705c377ba11b5cbc4a9bc39f91a015d6b43b10e"}
```

## Save and check the CSV

```sh
(set -o pipefail && node worker.mjs csv november |
  python3 "$JOB_OUTPUT" receipt.json november.csv --id november --save) &&
python3 "$JOB_OUTPUT" receipt.json november.csv --id november
```

With `--save`, the CLI checks the byte count and SHA-256 before `november.csv` appears. It never replaces an existing file. The second command checks the saved file without reading the queue. Look for `"result": "saved"` and then `"result": "verified"` with 2,377,880 bytes each.

## Try a failed download

Use a missing job ID and target the same file.

```sh
if (set -o pipefail && node worker.mjs csv missing |
  python3 "$JOB_OUTPUT" receipt.json november.csv --id november --save)
then
  echo "Unexpected success" >&2
  false
else
  python3 "$JOB_OUTPUT" receipt.json november.csv --id november
fi
```

Expect errors from the failed export. The final check should still pass because the verified CSV was left alone.

## Recover a real failure

Run the check without `--save` first. If it passes, keep the file. If the file is missing, run the save command again. If the file fails the check, leave it in place and save to a new name with the original receipt. None of these steps repeats the calculation.

Use a receipt you trust. A match tells you the bytes are intact. The
Python command doesn’t check the business logic, month or row count.

For real work, use opaque IDs without personal data. Keep the receipt, CSV and database private. See the [worker guide](../examples/first-export/README.md) for other commands.

## Build a workbook after the request ends

A buyer wants 100,000 sales rows in Excel. Save the request and close the
terminal. Later, run the CSV worker followed by the [workbook writer](../python/save_xlsx.py).
The [CSV reader](../python/month_end_total.py) checks the synthetic rows
before openpyxl writes them one at a time. The reader still loads this
2.4 MB CSV in memory.

Start at a reviewed checkout’s root with Python 3.11+, Node 24.24+ on
24.x or 26.15.1+ on 26.x, npm 11 and a private local disk that supports
hard links on macOS or Linux. This setup downloads the pinned packages.

```sh
repo=$PWD &&
trial=$(mktemp -d "$HOME/sales-xlsx.XXXXXXXX") &&
cd "$trial" &&
python3 -m venv .venv &&
.venv/bin/python -m pip install --only-binary=:all: openpyxl==3.1.5 et-xmlfile==2.0.0 &&
npx --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.91.0 --init &&
cd first-export &&
cp "$repo/python/month_end_total.py" "$repo/python/save_xlsx.py" . &&
pwd -P
```

Keep that last path. Review the generated files. Skip the CLI’s printed
walkthrough and run this once in `first-export/`.

```sh
node worker.mjs request november 2026-11
```

After `pending`, you can close the terminal. Return to the same folder
in another terminal. Finish just November and write the workbook.

```sh
node worker.mjs work-checked november 2026-11 &&
../.venv/bin/python -EsB save_xlsx.py november 2026-11
```

**Lost a reply?** Keep the original directory. Wait for any active worker
to exit. From that same `first-export/` folder, check the stored CSV with
the package cached during setup.

```sh
npx --offline --workspaces=false --ignore-scripts --yes @primitivesystemsdev/first-worker@0.91.0 --check-csv november 2026-11
```

Stop on an error or an uncertain restore. An old backup can look pending
even after work finished. Only resume the two commands above for a pending
request in the original, unrestored queue.

A `succeeded` receipt covers the CSV only. If `xlsx-november-2026-11/` is
absent, run just the Python command above. If present, verify it without
running the job or launching Excel.

```sh
../.venv/bin/python -EsB save_xlsx.py --check november 2026-11
```

Expect `rows=100000 total_cents=49796904`. Open
`xlsx-november-2026-11/sales.xlsx` and filter **Sales** by row 42. You
should see 714 cents. Month stays text. Row and cents are numbers.
[The reader test](../python/test_save_xlsx.py) checks all 100,000 rows.

Keep the folder and its `receipt.json` private and out of Git. The check
compares both file digests with the local receipt. It relies on a trusted
receipt. A partial folder or a mismatch means stop and keep the files.
Use this only with the unchanged starter’s columns and synthetic data.


Need to share just the larger orders? [Serve a filtered workbook to one
buyer](../python/first_worker/november-xlsx.md) with an expiry check in FastAPI.
