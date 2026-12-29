# Run a Python package after the caller exits

What if someone edits a helper while a job waits? Save the function, its
sibling modules and the exact input together. The worker checks that copy
before importing it. You can keep editing the original package.

Use one trusted, pure calculation on one private persistent disk with
CPython 3.11+ and SQLite. No install, server or account. A crash before
the answer is saved can repeat the calculation. Keep side effects out.

**Already approved a batch?** [Reopen it](#reopen-the-batch).

## Stage your package

In a fresh private directory outside your repository, save
[freeze.py](freeze.py), [job.py](job.py) and the [0.0.8 wheel](https://github.com/primitivesystemsdev/examples/releases/download/python-worker-d1a486ff/primitive_fastapi_forecast_demo-0.0.8-py3-none-any.whl).
The script verifies the wheel before using its [generator](https://github.com/primitivesystemsdev/examples/blob/d1a486ff4c4e955f81c1fcbdf9e9263d24f50a3a/python/first_worker/scaffold.py).

**To try the example**, copy [demand/](demand/) there too. `job.py`
calls `demand.shortage_weeks`, which imports `weekly_totals` from
`.scenarios`. It counts weeks with demand above 225 units across all
823,543 ways to resample seven days.

**From an examples checkout**, you can copy just those files into a fresh
folder instead. Start at the checkout root. Use a private, unsynced home
directory. Stop on any error and put the verified 0.0.8 wheel in the printed
folder. Skip `--calculation` and the terminal ZIP. This example creates its
own worker.

```sh
src="$PWD/examples/python-project-job"
trial=$(mktemp -d "$HOME/package-job.XXXXXXXX") &&
  mkdir "$trial/demand" &&
  cp "$src/freeze.py" "$src/job.py" "$trial/" &&
  cp "$src/demand/__init__.py" "$src/demand/scenarios.py" "$trial/demand/" &&
  cd "$trial" && pwd -P
```

**For your function**, change the import, `INPUT` and the call inside
`calculate` in `job.py`. Return a dictionary of 1–24
[named integer totals](../../python/first_worker/calculation.py).
If `from demand.forecast import fit` needs `.rates`, replace
`./demand scenarios.py` below with `../shop/src/demand forecast.py rates.py`.
The script includes `__init__.py`. Use one flat package with
standard-library imports and self-contained inputs. For installed dependencies, [use your existing environment](../../python/first_worker/README.md#try-an-existing-function-with-its-python-packages).

Review every listed source and the input first. Run in Bash or Zsh.
The import check loads your modules before saving a request. Stop on errors.
If a sibling is missing at that step, include its filename and stage
again in a fresh directory.

```sh
python3 -ISB freeze.py ./demand scenarios.py &&
  cd batch &&
  python3 -EBS -c 'from first_worker.model import INPUT, calculate' &&
  revision=$(python3 -EBS run_batch.py prepare) &&
  echo "$revision" &&
  python3 -EBS run_batch.py status "$revision"
```

Save the folder and revision. Keep the entire batch private, including
`project.zip` with the source and input. Only for `ready` and if you
approve that batch, run this **once**. You can close the terminal
afterward, even if you missed the reply.

```sh
python3 -EBS run_batch.py approve "$revision"
```

## Reopen the batch

Return to the same `batch/` directory and run `python3 -EBS -m first_worker receipt`.
Stop on a different revision. For `unconfirmed`,
[check the original acceptance](../../python/first_worker/README.md#prepare-and-approve-one-batch).
Never approve again to recover a reply.

For `pending` or `succeeded`, substitute your saved revision and check
for a saved answer first. Unlike `receipt`, `status` can record a finished
answer. Ask before running it on someone else’s behalf.

```sh
revision=SAVED_REVISION
python3 -EBS run_batch.py status "$revision"
```

For `succeeded`, read the result and stop. Only if still `pending`
with no worker running, run this in the same directory.

```sh
python3 -EBS run_batch.py work "$revision"
```

Repeat `status` after a lost worker reply. Expect `{"shortage_weeks": 309312}`
for the example. If the archive changed, restore the exact original
`project.zip` and check status again. Keep the Python version and worker
files unchanged. The archive check catches accidental edits on a trusted disk.
