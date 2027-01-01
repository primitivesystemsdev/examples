# Try a Python calculation without editing it

Use this for a reviewed, standalone module with a synchronous `calculate(batch)`
that takes and returns a nonempty JSON object. If a report is slow, try
one case with an answer you already know before changing your app.

**Already started?** Go straight to [check the receipt](#check-the-receipt).
An existing trial folder without a matching receipt means the outcome is
unknown. Keep it and stop. Don't repeat the run.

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
