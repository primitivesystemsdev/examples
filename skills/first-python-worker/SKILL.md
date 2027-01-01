---
name: first-python-worker
description: Check a saved Python trial.json after a lost reply without importing the module, or test a standalone synchronous calculate(batch) against a known JSON answer before adding a first background worker. Skip a new trial if an existing queue fits.
---

# Try a first Python job locally

Check a known answer in a separate local process. The test uses FastAPI in memory. Your app can use any framework.

## Already tried?

Skip setup, even after closing the terminal.

- **App job.** Look up the original ID in the original queue. Keep its code, input and database. Don't resubmit. A trial can't show what happened to it.
- **Local trial.** With permission to read the original files, use a trusted CPython 3.11+ interpreter and the reviewed `trial.py`. No wheel or app dependencies are needed.

Set `src` to the original reviewed checkout's `python/` directory. Set `module`, `case` and `trial` to the original Python file, JSON case and trial folder. Use absolute paths. If the folder name is uncertain, check only the candidate the user identified.

```sh
python3 -ISB "$src/own_calculation/trial.py" check "$module" "$case" "$trial"
```

This reads the files without importing the calculation. Exit 0 with the expected JSON confirms a matching `trial.json` for that case. Keep the output private. For a read-only request, stop here.

Any error or missing file leaves the result unknown. If the original run is still active, let it finish before checking again. Otherwise keep the files and stop. Don't rerun, replace the folder or switch names.

## Before a fresh trial

Stay within the permissions for downloads, installs and running code. Keep code and data local.

- Use the existing private work directory that holds the unedited 0.0.15 `report_jobs/`, after its eight tests pass. Keep it outside the app, source control and synced folders. To prepare it, follow the [setup guide](https://github.com/primitivesystemsdev/examples/blob/f5c470743d4fa57eca057924566cf0afdbcbb467/python/first_worker/README.md#check-your-own-calculation-from-a-wheel).
- Activate the trusted environment that passed those tests.
- Set `src` to the absolute path of `python/` in a reviewed examples checkout.
- Review [trial.py](https://github.com/primitivesystemsdev/examples/blob/f5c470743d4fa57eca057924566cf0afdbcbb467/python/own_calculation/trial.py), the 0.0.15 [test helper](https://github.com/primitivesystemsdev/examples/blob/f5c470743d4fa57eca057924566cf0afdbcbb467/python/first_worker/app_jobs/test_jobs.py) and the module with its imports. They run with your permissions and no sandbox. Stop if the calculation writes files, uses the network, starts processes or loads the app.
- Use synthetic data. The folder keeps the module and result, and the terminal shows the result.

## Run the example once

Two queries each move the right document from second to first. By hand, reciprocal rank goes from 1/2 to 1/1, so the change is 0.5. `ranks.json` holds that answer.

If `rank-trial` exists or this example may have started, use only the example check below. Otherwise run once with approval.

```sh
python3 -IB "$src/own_calculation/trial.py" run \
  "$src/rank_report/score.py" "$src/own_calculation/ranks.json" rank-trial
```

Expect `"change": 0.5` and `"interval_95": [0.5, 0.5]`. For this example only, check the same files from the same directory, even if the reply was lost.

```sh
python3 -ISB "$src/own_calculation/trial.py" check \
  "$src/rank_report/score.py" "$src/own_calculation/ranks.json" rank-trial
```

For a new trial of your own function, substitute your module, case file and one unused folder name in `run`. Keep those same paths for `check`. The case has exactly two nonempty objects, `input` and `expected`, up to 64 KiB each. Work out `expected` yourself, never from the function's output. `1` and `1.0` don't match. Only your module is copied. Use a standalone file without relative imports. See the [limits](https://github.com/primitivesystemsdev/examples/blob/f5c470743d4fa57eca057924566cf0afdbcbb467/python/own_calculation/README.md#try-your-own-file).

## Choose the next step

After a match, time realistic synthetic input separately. The trial's time includes startup and checks.

- **Existing queue.** Use it if it meets the deadline and recovery needs.
- **Inline.** Stay in the request if the work fits its deadline under load and can be lost with it.
- **Local first worker.** Consider one if repeatable work must outlive the caller or a restart, on one machine with persistent disk. Try [a batch without HTTP](https://github.com/primitivesystemsdev/examples/blob/f5c470743d4fa57eca057924566cf0afdbcbb467/python/first_worker/README.md#run-a-batch-without-http) for named integer totals.
- **Separate host.** Consider a separate host if work must finish while that machine is off. Review data, cost and upload approval first.

One case doesn't test real sign-in, app validation, load, crash recovery or deployment. The trial queue is temporary. The 120-second timeout can't undo side effects.
