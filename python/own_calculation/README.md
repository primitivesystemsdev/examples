# Try a Python calculation without editing it

Use this for a reviewed, standalone module with a synchronous `calculate(batch)`
that takes and returns a nonempty JSON object. If a report is slow, try
one case with an answer you already know before changing your app.

**Using the 200-row CSV?** [Check your saved trial or start one](#try-the-200-row-csv-in-python-and-fastapi).

**Have `python-calculation-trial.zip`?** [Start or recover inside the extracted folder](#start-with-the-source-zip).
The wheel instructions below are for a checkout.

**Already started?** Go straight to [check the receipt](#check-the-receipt).
An existing trial folder without a matching receipt means the outcome is
unknown. Keep it and stop. Don't repeat the run.

Adding a ranking endpoint? [Check the FastAPI handler](#check-the-fastapi-handler)
with simulated sign-in and a disposable queue.

## Try the 200-row CSV in Python and FastAPI

**Already ran this trial?** Open the README in the original extracted folder and use the
[read-only CSV check](CSV-DEMO.md#already-ran-the-calculation).
Don't extract or run it again. The receipt covers only the local trial.
It can't show whether a hosted job ran.

For a first try, save [`csv-calculation-trial.zip`](https://github.com/primitivesystemsdev/examples/releases/download/python-csv-trial-3a92a7d4/csv-calculation-trial.zip)
in a new private folder outside your app. On macOS or Linux with CPython 3.11+
and `shasum`, verify and extract it once in that folder. Stop on any error.

```sh
printf '%s  %s\n' '3a92a7d44248aeabba0a6c6403b8c4afb3f4dbbdbef81607b7c0be6a1203d17d' csv-calculation-trial.zip |
  shasum -a 256 -c - && mkdir -m 700 csv-lab &&
  python3 -ISB -m zipfile -e csv-calculation-trial.zip csv-lab
```

Follow `csv-lab/csv-calculation-trial/README.md` to use the default CSV or make
one locally. Expect 100 totals above 1,000 with a sum of 150,500. Setup may
download packages. The CSV stays on your machine. A sum this small belongs
inline in an app. Here it gives you a known answer to check after the worker exits.

## Start with the source ZIP

[Download `python-calculation-trial.zip`](https://primitivesystemsdev.github.io/examples/trials/e458b07f4e7c/python-calculation-trial.zip). It contains the unmodified trial helper,
the 0.0.15 `report_jobs` sources and two small cases. With the ZIP you
can skip the checkout and wheel. **Already ran a case from this ZIP?**
Use the [saved-folder check](ZIP.md#already-started-or-lost-the-reply)
inside the original extracted directory. Don't extract again.

For a fresh trial, save the ZIP in a new private folder outside your app.
In that directory on macOS or Linux, verify the download and extract it
once. Stop if any step fails.

```sh
printf '%s  %s\n' 'e458b07f4e7c566346feae36a3af7cbdaecb4ab89567d66fd150190e8aaa477f' python-calculation-trial.zip |
  shasum -a 256 -c - &&
  mkdir -m 700 calculation-lab &&
  python3 -ISB -m zipfile -e python-calculation-trial.zip calculation-lab &&
  cd ./calculation-lab/python-calculation-trial
```

Follow the [README inside the ZIP](ZIP.md). If your environment already
has SQLite, FastAPI, Pydantic 2 and HTTPX, run its eight setup tests.

**Need the packages?** Review the sources first. In the freshly extracted
folder with `trial.py`, use uv and an installed CPython 3.14 with SQLite.
This creates a separate environment and may download wheels. No activation
is needed.

```sh
mkdir -m 700 .trial &&
  uv --no-config venv --no-project --no-python-downloads --python cpython@3.14 .trial/env &&
  uv --no-config pip install --python ./.trial/env/bin/python --only-binary :all: \
    fastapi==0.168.3 httpx==0.29.0 'pydantic>=2,<3' &&
  ./.trial/env/bin/python -EsB -m unittest -v report_jobs.test_jobs
```

Stop unless all eight tests pass. With uv, you've already run the setup
tests. Choose **one fresh case** in the ZIP's README and replace `python3`
in its `run` command with `./.trial/env/bin/python`. Keep `python3 -ISB` for
receipt checks.

To **build** that ZIP from a reviewed checkout, run the following from
`python/`. The builder uses only the standard library, prints the SHA-256
and refuses to overwrite an existing file.

```sh
python3 -ISB own_calculation/bundle.py python-calculation-trial.zip
```

**Did the 3-carton trial match?** [Connect the calculation to a FastAPI test app](CARTONS.md).
Give a new order its own approval, stop the app and check that the same
owner can read the result after a restart.

## Run one local trial

Start beside the [0.0.15 report_jobs folder](../first_worker/README.md#check-your-own-calculation-from-a-wheel)
after the eight setup tests. Use CPython 3.11+ with SQLite, FastAPI,
Pydantic 2 and HTTPX. Set `src` to the absolute path of the `python`
directory in your reviewed examples checkout. Run from a private folder
outside your app and source control. No server, database service or
LanceDB installation is needed.

The [existing scoring function](../rank_report/score.py) compares two
search rankings. In [this case](ranks.json), the right document moves
from second to first in both queries. Its reciprocal rank goes from
0.5 to 1.0. Every resample has the same change of 0.5.

```sh
python3 -IB "$src/own_calculation/trial.py" run \
  "$src/rank_report/score.py" "$src/own_calculation/ranks.json" rank-trial
```

Expect `"change": 0.5` and `"interval_95": [0.5, 0.5]`. The trial uses
in-process HTTP and temporary SQLite. A separate local Python process
runs the exact file copied into `rank-trial/report_jobs/calculation.py`.
The helper checks that owner 7 can recover the result and owner 8 gets
404. The elapsed time includes startup and those checks. After 120
seconds cancellation stops the direct worker. Cleanup can take longer.

## Check the receipt

From the same directory, even after a lost terminal reply, run

```sh
python3 -ISB "$src/own_calculation/trial.py" check \
  "$src/rank_report/score.py" "$src/own_calculation/ranks.json" rank-trial
```

This reads `rank-trial/trial.json` and checks the source, its saved copy,
the input digest and the expected result. It uses only the standard
library and never imports your calculation.

## Try your own file

Use the same commands with your module, your case file and a new folder
for that separate trial. Supply `input` as the dictionary the worker should
receive, including any defaults. Supply `expected` independently. Each
object can be up to 64 KiB after encoding. This checks the computation
with simulated sign-in. Test your app's validation and permissions separately.

Use synthetic data only. The code runs with your permissions, including
top-level imports. Keep dependencies fixed, leave out relative imports
and app startup code, and avoid writes, network calls and subprocesses.
The trial stores a local copy of the module and the result. Keep the folder
private.

## Check the FastAPI handler

**Lost a reply from your app?** GET the original report URL as the same
owner. Match the revision and input digest against the original approval.
If either differs or the report is missing, stop and check the original
account, ID and queue. Never POST to find a result.

For a fresh offline check, start beside the
[0.0.15 `report_jobs` folder](../first_worker/README.md#check-your-own-calculation-from-a-wheel)
after its eight tests pass. Set `src` to the absolute path of the
`python` directory in your reviewed checkout. You need its
[request model](rank_request.py) and [route check](check_rank_request.py)
in addition to the ZIP or wheel.

Keep the template and any saved trial intact. Run this in Bash or Zsh
with the Python environment that passed the setup tests. For the uv
environment above, replace `python3` with `./.trial/env/bin/python`.

```sh
: "${src:?set src to the checkout python directory}" &&
  mkdir -m 700 rank-route &&
  mkdir -m 700 rank-route/report_jobs &&
  cp report_jobs/__init__.py report_jobs/jobs.py report_jobs/routes.py \
    report_jobs/LICENSE rank-route/report_jobs/ &&
  cp "$src/rank_report/score.py" rank-route/report_jobs/calculation.py &&
  cp "$src/own_calculation/rank_request.py" \
    "$src/own_calculation/check_rank_request.py" rank-route/ &&
  python3 -EsB rank-route/check_rank_request.py
```

Expect `change 0.5` for `{"ranks":[[2,1],[2,1]]}`. The check uses
in-process HTTP and temporary SQLite. It rejects malformed ranks before
saving anything and verifies that two owners can use the same ID without
seeing each other’s results. An authorized retry returns the same pending
receipt (202) or saved result (200). Changing approved inputs under
the same owner and ID returns 409.

To use this with [your app’s sign-in and approval checks](../first_worker/app_jobs/README.md#connect-your-existing-app),
mount the router once with your authenticated owner dependency. Use a
fresh queue and keep the app and separate worker on the same local disk.

```python
from rank_request import RankRequest
from report_jobs.routes import reports

app.include_router(reports(database, current_owner, approved, batch_model=RankRequest))
```

Set `database` to the same absolute SQLite path in both processes.
For `POST /reports/ranks`, approve the owner, ID, calculation revision
and validated body together. Send 1–100 pairs of integer ranks
`[l2, cosine]` from 0 to 3, with 0 for a miss. Use `GET /reports/ranks`
to check the result. For your own function, match the fields and bounds
to what `calculate(batch)` accepts and check a known answer
before [running the worker](../first_worker/app_jobs/README.md#finish-just-this-owners-report).
