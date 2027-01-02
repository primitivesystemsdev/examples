# Turn a saved CSV into a FastAPI worker test

How many of the sample totals exceed 1,000? Try the calculation on
the 200 rows you already have. Everything below runs locally. The sum
is small enough to keep inline in an app.

## Already ran the calculation?

Stay in the original folder. With CPython 3.11+ on macOS or Linux,
read the saved answer without importing the calculation or starting a job.

```sh
python3 -ISB trial.py check large_totals.py case.json totals-trial
```

Expect `{"count": 100, "total": 150500}`. If the check fails, keep the
folder intact. Let any active run finish. Otherwise stop with the outcome
unknown. Don't run another trial to recover the reply.

## Check the rows

Use the extracted `csv-calculation-trial/` directory on a private disk.
Review the files and stop on errors. If a hosted reply or save is
uncertain, [check the original request](https://github.com/primitivesystemsdev/examples/blob/main/docs/hosted-export.md#keep-the-csv-or-recover-a-lost-reply)
first. The steps here can't tell you what ran on the service.

Choose one input.

- **Kept the default CSV?** With permission to copy the file, put a copy
  named `report.csv` in this folder. Keep the original and its evidence.
  For a hosted CLI export, require exit 0 and the save confirmation.
- **Starting from scratch?** With permission to write a new file, use
  `python3 -ISB free_export.py --local-sample --save-csv report.csv`.
  Look for exit 0, `"hosted": false` and `"csvSaved": true`.

With permission to create `case.json`, run this once.

```sh
python3 -ISB csv_case.py report.csv
```

The script checks all 1,593 bytes and saves the totals with an expected
answer. Exactly 100 values, from 1,010 to 2,000, exceed the threshold.
Their average is 1,505. The local and hosted samples have identical bytes.
If the file already exists, leave it alone. An interrupted write can
leave a partial file.

## Run once

Review `large_totals.py`, `case.json`, `trial.py` and `report_jobs/`.
Use a trusted Python environment with SQLite, FastAPI, HTTPX and
Pydantic 2. With approval to install wheels, you can make a fresh
environment here with [uv](https://docs.astral.sh/uv/).

```sh
uv --no-config venv --no-project --no-python-downloads --python python3 .trial-env &&
  uv --no-config pip install --python .trial-env/bin/python --only-binary :all: \
    fastapi==0.168.3 httpx==0.29.0 pydantic==2.14.4
```

If using your own environment, substitute its interpreter for
`.trial-env/bin/python`. Run the setup tests first.

```sh
.trial-env/bin/python -EsB -m unittest -v report_jobs.test_jobs
```

Only after all eight pass, with permission to run the reviewed code and
save a local receipt, start one trial.

```sh
.trial-env/bin/python -IB trial.py run large_totals.py case.json totals-trial
```

This simulates a signed-in request in FastAPI, saves it in temporary
SQLite and runs the copied function in another process. The original
owner reads the answer and another gets 404. There's no server to keep
running. The worker has a 120-second limit. Cleanup can take longer.

Close the terminal, reopen this directory and [check the saved answer](#already-ran-the-calculation).
Keep the source files, `case.json` and `totals-trial/` together.
