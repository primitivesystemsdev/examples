# Refresh a FastAdmin report without starting a second job

How often would a shop with 300 units run out of stock? Request a forecast
from FastAdmin, stop the server, then run 100,000 simulated months in a
separate Python process. Reopen the dashboard for the answer.

FastAdmin's [Refresh button](https://github.com/vsdudakov/fastadmin/blob/b8cc072ecd120b77f0e0ae59237a2d305071221d/frontend/src/components/dashboard-action-widget/index.tsx#L222-L237)
repeats the last action with the same query. [This widget](stock_report.py)
approves a request only when its saved stock revision is `ready`. Each later
click checks that revision. The [worker](../first_worker/local.py) uses local SQLite.

## Prepare a private copy

Start at the root of this examples checkout with Bash or Zsh and an active
Python environment. This walkthrough uses [FastAdmin 0.10.1](https://pypi.org/project/fastadmin/0.10.1/)
with FastAPI, Tortoise ORM and Uvicorn on Python 3.14. If you're starting
with an empty virtual environment, install the web dependencies there.

```sh
python -m pip install 'fastadmin[fastapi,tortoise-orm]==0.10.1' 'uvicorn==0.56.0'
```

Set `admin` to the root of the FastAdmin checkout containing [this example](https://github.com/vsdudakov/fastadmin/blob/b8cc072ecd120b77f0e0ae59237a2d305071221d/examples/fastapi_tortoiseorm/example.py).
Use the matching [models.py](https://github.com/vsdudakov/fastadmin/blob/b8cc072ecd120b77f0e0ae59237a2d305071221d/examples/fastapi_tortoiseorm/models.py).
Keep the demo account and fixed secret on one private machine. Use loopback only.

Stay in one shell through the restart. Stop on errors. Edit only the private copy.

```sh
admin=/absolute/path/to/fastadmin
source_dir="$admin/examples/fastapi_tortoiseorm"
examples=$(pwd -P) &&
  test -f "$examples/python/fastadmin_stock/stock_report.py" &&
  demo=$(mktemp -d "$HOME/fastadmin-stock.XXXXXX") &&
  cp "$source_dir/example.py" "$source_dir/models.py" "$demo/" &&
  cd "$demo" &&
  export PYTHONPATH="$examples/python" FASTADMIN_STOCK_DIR="$demo" &&
  pwd -P &&
  python -B -m fastadmin_stock.stock_report prepare
```

Expect `{"state": "ready", "units": 300}`. No job has been requested.
Keep `stock.sqlite` and `stock.revision` together in this directory.

## Add the widget

At the top of your private copy of `example.py`, add these imports.

```python
from asyncio import to_thread
from fastadmin_stock.stock_report import forecast
```

In `UserModelAdmin`, add `"stock_report",` after `"sales_action",` in
`widget_actions`. Put this method just above `authenticate`.

```python
    @widget_action(tab="Sales", title="Start or check stock report")
    async def stock_report(self, payload: WidgetActionInputSchema) -> WidgetActionResponseSchema:
        return WidgetActionResponseSchema(data=[await to_thread(forecast)])
```

Start the server from this directory.

```sh
python -B -m uvicorn example:app --host 127.0.0.1 --port 8090
```

## Request once and reopen the dashboard

1. Open [the local admin](http://127.0.0.1:8090/admin/) using the
   [example account](https://github.com/vsdudakov/fastadmin/blob/b8cc072ecd120b77f0e0ae59237a2d305071221d/examples/fastapi_tortoiseorm/README.md).
   In **Sales**, find **Start or check stock report**.
2. To approve the simulation, click **Run Action**. Refresh the result
   twice. It stays `pending` until a worker runs.
3. Stop the server with Ctrl+C. Check the saved request, even if the first
   reply went missing.

```sh
python -B -m fastadmin_stock.stock_report status
```

If the state is `pending` and no other worker is running, finish that request.

```sh
python -B -m fastadmin_stock.stock_report work
```

If you missed the worker reply, repeat `status`. Once it says `succeeded`,
restart with the same Uvicorn command. Sign in and click **Run Action**
again. Look for `succeeded`, 100,000 trials and **49,415 stockouts**. Refresh
returns the saved answer.

If status says `unconfirmed`, stop and check the original request before
retrying. Never prepare another revision to recover a missing reply.
If you closed the shell, reopen the private directory you printed with `pwd`.
Set `FASTADMIN_STOCK_DIR` to that path and `PYTHONPATH` to the original
checkout’s `python/` directory. Reuse the same Python environment and run
`status` first.

This demo shares one synthetic report across admins. For real reports,
authorize every request and bind the revision to the owner and exact inputs.
