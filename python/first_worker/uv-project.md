# Try a worker in an existing uv project

Use [uvx](README.md#try-it-from-github-with-uv) for a one-off trial. To share the exact worker and dependency resolution with a team, put the trial in a [named dependency group](https://docs.astral.sh/uv/concepts/projects/dependencies/#development-dependencies). The app can keep running without the demo installed.

This uses one local shop with 300 units, a private SQLite file and a separate Python process. It needs Python 3.11+, Git and uv. The first run downloads packages. No hosted job or account is needed.

To [mount the worker routes in your FastAPI app](#mount-the-worker-routes-in-your-fastapi-app), skip the dependency group and use a child package.

## Add a group without changing the app environment

Start in a trusted standalone uv project with a clean `pyproject.toml` and `uv.lock`. Use a shell without app secrets and a new group name. [Review the pinned source](https://github.com/primitivesystemsdev/examples/tree/835102e4cc923c1a227e8373bdd17cffe2340f5c/python). Check that `worker-demo` is unused and outside your [default groups](https://docs.astral.sh/uv/concepts/projects/dependencies/#default-groups). If your project sets `default-groups = "all"`, use uvx instead.

```sh
uv add --no-sync --group worker-demo 'git+https://github.com/primitivesystemsdev/examples.git@835102e4cc923c1a227e8373bdd17cffe2340f5c#subdirectory=python'
git diff -- pyproject.toml uv.lock
```

Check that `primitive-fastapi-forecast-demo` is in `worker-demo`, with the Git revision and `python` subdirectory under `tool.uv.sources`. Keep `project.dependencies` unchanged. Plain `--dev` puts the demo's modules, including `forecasts`, in the development environment by default. All groups still share one resolution. If the FastAPI or Uvicorn pins conflict with your app, keep the app pins and use uvx in a separate directory.

## Approve once and reopen the result

Make a new private directory outside the repository once. If it exists, stop and choose a fresh path for the trial.

```sh
mkdir -m 700 "$HOME/stock-worker-demo"
```

In each terminal, open the project root and define this Bash or Zsh function. The [uv run options](https://docs.astral.sh/uv/reference/cli/#uv-run) select the project lock, create an isolated environment and put the database in the private directory. It holds the local grants and result. Clearing `PYTHONPATH` keeps a module like your app’s `forecasts.py` from masking the worker module. `--no-env-file` skips dotenv files. It doesn't clear exported secrets.

```sh
forecast_trial() {
  env -u PYTHONPATH -u PYTHONHOME uv run --locked --isolated --only-group worker-demo \
    --no-env-file --project "$PWD" --directory "$HOME/stock-worker-demo" \
    primitive-forecast "$@"
}
```

1. Start `forecast_trial serve` in terminal 1.
2. Run `forecast_trial status` in terminal 2. Expect `ready` with 300 units.
3. Run `forecast_trial work --wait-for-approval 60` in terminal 3. It waits for one approval and exits after the result. Exit 3 means the wait expired.
4. When you want to approve the simulation, run `forecast_trial approve-local` in terminal 2. Keep the `Location` path in the HTTP 202 reply. Stop the server with Ctrl+C. Let the worker finish.
5. Start `forecast_trial serve` again. At least five seconds after approval, run `forecast_trial status`. Check for the same path and `succeeded` with 49,415 stockouts in 100,000 synthetic months.

If you lose the approval reply, check `status` before trying again. If the worker stopped and the state is `pending`, run `forecast_trial work` once. If the state stays `unconfirmed`, stop and review the saved request. A status check never starts work.

## Remove the trial dependency

Stop the server and wait for the worker to exit. From the app root, run

```sh
uv remove --group worker-demo --no-sync primitive-fastapi-forecast-demo
git diff -- pyproject.toml uv.lock
```

If uv leaves an empty `worker-demo = []` that this trial added, remove that line from `pyproject.toml` and run `uv lock`. Review both diffs again. Keep `$HOME/stock-worker-demo/first-worker.sqlite` private. Check it still exists before restarting the server. An empty directory starts a different shop. To reopen that result without adding the group again, define this in two terminals.

```sh
saved_forecast() {
  env -u PYTHONPATH -u PYTHONHOME uvx --isolated --no-env-file \
    --directory "$HOME/stock-worker-demo" \
    --from 'git+https://github.com/primitivesystemsdev/examples.git@835102e4cc923c1a227e8373bdd17cffe2340f5c#subdirectory=python' \
    primitive-forecast "$@"
}
```

Run `saved_forecast serve` in one and `saved_forecast status` in the other. Check the original path, then stop the server. This uses the same source commit. uvx resolves dependencies independently from the app lock. No new approval is needed.

## Mount the worker routes in your FastAPI app

The editable starter imports `forecasts` and `inventory_api` at the top level. Copying the project under your app can load your own `forecasts.py` by mistake. Give the worker its own package and use relative imports. Your app keeps its dependencies, authentication and lifespan.

Use a development copy of a Python 3.11+ FastAPI app with SQLite. This example uses one synthetic shop with owner ID 1 and item ID 1. Keep it away from live users. Start with a fresh `my-worker` from the [verified 0.0.6 wheel](README.md#start-from-one-verified-wheel). Finish any existing requests in their original project. Changing imports changes the saved calculation version.

### Copy the modules once

Run this from the parent of `my-worker/` and `host/`. The script looks for
your app package in `host/store/` or `host/src/store/`. If your package has
another name, replace `store` here and in the imports below. Keep `src` out
of the import name.

The checksum covers [four modules and the license](https://github.com/primitivesystemsdev/examples/tree/9da909eff68867b515793ddbb643481c81f77ea4/python).
For a fresh project from 0.0.0, use the [original copy step](https://github.com/primitivesystemsdev/examples/blob/06955b2c77316bdca724d981533affa1341b338a/python/first_worker/uv-project.md#copy-the-modules-once).
Stop on any error.

```sh
python3 -I - <<'PY'
from hashlib import sha256
from importlib.machinery import all_suffixes
from os.path import lexists
from pathlib import Path

src = Path("my-worker")
packages = [p for p in (Path("host/store"), Path("host/src/store")) if p.is_dir()]
if len(packages) != 1:
    raise SystemExit("Identify one app package before copying.")
dest = packages[0] / "stock_worker"
if any(src.glob("first-worker.sqlite*")) or (src / "first_worker/model.py").exists():
    raise SystemExit("Use a fresh sample. Leave existing work in its original project.")
names = (
    "first_worker/local.py", "forecast_routes.py", "forecasts.py",
    "inventory_api.py", "LICENSE",
)
files = {Path(name).name: (src / name).read_bytes() for name in names}
expected = "e23c4a92db94904e747de75119dcf2f22276aa0aa5e3559036f0334bd06babbe"
if sha256(b"\0".join(files.values())).hexdigest() != expected:
    raise SystemExit("The five files differ from the reviewed sample.")

if lexists(dest) or any(lexists(str(dest) + suffix) for suffix in all_suffixes()):
    raise SystemExit("Choose an unused package name.")
dest.mkdir()
files["__init__.py"] = b""
for name, data in files.items():
    if name.endswith(".py"):
        data = data.replace(b"from forecasts import ", b"from .forecasts import ")
        data = data.replace(b"from inventory_api import ", b"from .inventory_api import ")
    with (dest / name).open("xb") as output:
        output.write(data)
PY
```

From `host/`, check the import in the app’s synced uv environment. For an
editable `src/` install you can also run the uv commands from a subdirectory.
Confirm the printed path is the file you just copied before creating a database.
If the import fails, check that your app package is installed in this environment.

```sh
uv run --no-sync --no-env-file python -EB -c 'from store.stock_worker import local; print(local.__file__)'
```

### Use the app's permissions

In `store/settings.py`, set `FORECAST_DB` to the absolute `pathlib.Path` of a new file in an existing private directory on persistent storage accessible to both processes. Keep settings and package imports free of startup work. Register the router beside your existing routes in `store/app.py`.

```python
from .auth import approved_owner, current_owner
from .settings import FORECAST_DB
from .stock_worker.forecast_routes import forecast_routes
from .stock_worker.local import LocalJob

app.include_router(
    forecast_routes(
        FORECAST_DB, LocalJob(FORECAST_DB),
        reader=current_owner, approver=approved_owner,
    ),
    prefix="/reports",
)
```

Supply your own FastAPI dependencies. `current_owner` must return a positive integer from the signed-in session. `approved_owner` must verify the same owner and explicit permission for the exact `revision` path parameter, then return that owner. Reject unauthorized requests. Never take the owner from request data. Keep your usual CSRF checks.

### Pick up one approved request

Use the same working directory and uv environment as the import check. Initialize the synthetic shop once, outside server startup. Save the printed revision. The worker and API must use the same source files and database.

```sh
revision=$(uv run --no-sync --no-env-file python -EB -c '
from store.settings import FORECAST_DB
from store.stock_worker import local
print(local.init(FORECAST_DB))') && printf '%s\n' "$revision"
```

Start the app normally. As the test owner, GET `/reports/forecasts/REVISION` with the printed revision and expect `ready` with 300 units. Only with approval, POST to that path once. Save the 202 `Location`. If the reply is lost, GET the same path. Stop for review on `unconfirmed`. Never poll with POST.

With `pending` confirmed, stop the API and run this in the shell with the saved revision.

```sh
uv run --no-sync --no-env-file python -EB -c '
import sys
from store.settings import FORECAST_DB
from store.stock_worker import local
answer = local.work(FORECAST_DB, revision=sys.argv[1])
print("Saved" if answer else "No matching pending job. Check status.")
' "${revision:?Use the saved revision}"
```

Restart the API. Honor `Retry-After` and GET the original path as the same owner. Expect `succeeded` with 49,415 stockout months. Another owner should get 404. A repeated pickup skips a saved answer. Two simultaneous workers can still compute twice, so keep external effects out of the calculation.

If the browser only kept an item ID, [look up the current forecast](../README.md#reopen-a-forecast-after-losing-the-status-url). In this app, mount the item link and the forecast routes together under `/reports`. Keep the revision for any request you still need to reconcile.
