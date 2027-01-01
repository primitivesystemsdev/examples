# Start a Pyomo solve in FastAPI and read it after a restart

Which tools fit in a bag with a weight limit of 14? What if the limit
drops to 7? Save both requests in FastAPI, exit the app, then solve one
at a time in a separate process with HiGHS.

A four-item model is small enough to solve directly. Use a process pool
when the app can wait for the result. This example adds a durable receipt
when the API needs to return early and the operator might start the
worker after the app has stopped. A [Pyomo maintainer explains why
overlapping solves in threads can interfere with output capture](https://github.com/Pyomo/pyomo/issues/3908#issuecomment-4433510371).

## Save two requests

Start at the root of this checkout on macOS or Linux with uv. Use private,
persistent local disk on one machine. Keep the printed folder path.
Setup may download Python and packages. Stop if any command fails.

```sh
trial=$(mktemp -d "$HOME/packing.XXXXXXXX")
printf '%s\n' "$trial"
cd python/first_worker
mkdir "$trial/packing_jobs"
cp app_jobs/__init__.py app_jobs/__main__.py app_jobs/jobs.py app_jobs/routes.py \
  pyomo_knapsack/calculation.py "$trial/packing_jobs/"
cp pyomo_knapsack/demo.py "$trial/"
cd "$trial"
uv venv --python 3.14 api
uv pip install --python api/bin/python fastapi==0.144.0 httpx==0.28.1
uv venv --python 3.14 solver
uv pip install --python solver/bin/python pyomo==6.11.0 highspy==1.16.1 numpy==2.6.0
```

Run `init` once, only for this new queue. The demo uses FastAPI's in-process
test client and a synthetic owner. It never opens a listening port.

```sh
api/bin/python -EBS -m packing_jobs init "$PWD/kits.sqlite"
api/bin/python -EB demo.py submit "$PWD/kits.sqlite"
```

Expect two 202 replies. The app has exited and no solver has started.
The queue holds the inputs, request IDs and calculation revision.
If the reply was lost, use `status` in the original trial folder.

## Work through the queue

From that same folder, run each line separately.

```sh
api/bin/python -EB demo.py status "$PWD/kits.sqlite"
solver/bin/python -EB -m packing_jobs work "$PWD/kits.sqlite"
api/bin/python -EB demo.py status "$PWD/kits.sqlite"
solver/bin/python -EB -m packing_jobs work "$PWD/kits.sqlite"
api/bin/python -EB demo.py status "$PWD/kits.sqlite"
```

The first read shows two pending requests. The second shows one answer
and one pending request. The third shows both answers.

| Receipt | Tools | Weight | Value |
| --- | --- | ---: | ---: |
| `/reports/kit-14` | hammer, screwdriver, towel | 12 | 25 |
| `/reports/kit-7` | screwdriver, towel | 7 | 17 |

The first case uses [Pyomo's knapsack data](https://github.com/Pyomo/pyomo/blob/4ac01f58be3e998126883318e658c508375985e6/examples/pyomo/concrete/knapsack.dat).
The second changes only the limit.

If the worker exits during a solve, check `status` first. A pending
calculation starts from the beginning on the next `work`. Wait for the
previous worker to stop. Keep the original database, package versions and
exact bytes of `calculation.py`. A missing receipt or wrong revision calls
for checking that folder before doing anything else. Never use `init` to
recover an existing queue.

## Use your own packing model

[The worker](calculation.py) reconstructs a binary variable per item from
plain JSON. It checks optimal termination and saves only the chosen names,
weight and value. Keep side effects such as reserving stock outside the solve.

[The request model](demo.py) accepts up to 100 named items. The trial only
approves the two reviewed requests. In an existing app, pass
`batch_model=Packing` to [the report router](../app_jobs/README.md#adapt-the-calculation)
with your authenticated owner and an approval rule for the exact ID, input
and reviewed revision. Use a fresh queue when experimenting with edits.
