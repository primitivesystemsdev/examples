# Save one answer from a Python function

Run commands from the folder containing this README and `trial.py`. Use
CPython 3.11+ on macOS or Linux. Keep this folder private and outside your
app and source control. Everything here runs locally.

## Already started or lost the reply?

Skip setup. Read the original files with the standard library. For a
previous carton trial, run

```sh
python3 -ISB trial.py check cartons.py cartons.json carton-trial
```

For a different trial, use its original module, JSON case and folder.
This checks the source bytes, the copy saved in the trial, the input and
the expected answer against `trial.json`. It never imports your function.
If the check fails, keep the folder. Let an active run finish. Otherwise
stop with the outcome unknown. Never repeat a run to check it.

For a real job already saved in your app, check its original ID there.

## First run

Use a trusted virtual environment with SQLite, FastAPI, Pydantic 2 and
HTTPX already available. Review the sources first. Run the eight offline
setup tests and stop unless all eight pass.

```sh
python3 -EsB -m unittest -v report_jobs.test_jobs
```

Choose **one** fresh case. Use a folder name that does not exist yet.
A run executes the module and its imports with your permissions. Use
only reviewed, repeatable code and synthetic inputs. Get approval before
running code. The trial uses in-process HTTP and temporary SQLite with
simulated sign-in. It starts no listener. The module copy and receipt
stay in the trial folder.

### Your own function

Supply a standalone synchronous `calculate(batch)` and a case shaped
like `cartons.json`. Set `module` and `case_file` to their absolute paths.
Use nonempty JSON objects for `input` and `expected`, each up to 64 KiB.
Work out the answer independently. Keep types exact, including integers
and floats. Only the module file is copied. Avoid relative imports, app
startup, writes, network calls and subprocesses. The 120-second timeout
cannot undo side effects.

```sh
python3 -IB trial.py run "${module:?}" "${case_file:?}" own-trial
```

Even in a fresh terminal, return here and set the same paths to check it.

```sh
python3 -ISB trial.py check "${module:?}" "${case_file:?}" own-trial
```

### Count cartons

Two full cartons of 12 leave one of 25 units unpacked. The third carton
has 11 empty slots. Expect `{"cartons": 3, "empty_slots": 11}`.

```sh
python3 -IB trial.py run cartons.py cartons.json carton-trial
```

Use the [receipt check](#already-started-or-lost-the-reply) above.

### Compare two search rankings

The right document moves from second to first in both queries. Expect
`"change": 0.5` and `"interval_95": [0.5, 0.5]`.

```sh
python3 -IB trial.py run score.py ranks.json rank-trial
```

```sh
python3 -ISB trial.py check score.py ranks.json rank-trial
```
