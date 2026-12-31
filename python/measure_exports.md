# Will my FastAPI export finish on time?

Already have arrival, start and finish times?
[Replay them with one Python file](../examples/dify/CLI.md#run-from-a-single-file)
or [record the wait in your app](#measure-how-long-exports-wait-in-your-app).

Time the calculation behind your route before choosing a worker. From the
root of a reviewed checkout, use Python 3.11+ and a shell such as Bash or
Zsh. Both examples run locally with the standard library. No account,
server or package install is needed.

```sh
python3 -EBS python/export_timings.py
```

The sample matches six synthetic payments. It prints one JSON line with
measured run times and simulated arrival times, all in milliseconds.
To get a worker count directly, run both steps together.

```sh
set -o pipefail
python3 -EBS python/export_timings.py | python3 -EBS examples/dify/plan.py
```

Read `plan.firstOnTimeSlots` in the output. The result can vary with machine
load. Exit 1 with a plan means the tested counts all missed a deadline.
[Compare a recorded wait with the replay](../examples/dify/CLI.md) if your
app already logs when jobs arrive, start and finish.

## Try your own calculation

Two customers ask for a CSV and a third asks for a total 2 ms later.
Can one or two workers finish each report within 10 ms of its request?

```sh
python3 -EBS - <<'PY'
import json
from functools import partial
from python.export_timings import export_timings
from examples.dify.worker_planner.planner import plan_json

def sales_csv(cents):
    return "id,cents\n" + "".join(f"{i},{n}\n" for i, n in enumerate(cents, 1))

def sales_total(cents):
    return sum(cents)

sample = tuple(range(1, 40_001))
jobs = [(0, partial(sales_csv, sample)), (0, partial(sales_csv, sample)),
        (2, partial(sales_total, sample))]
trace = export_timings(jobs, deadline_ms=10, max_workers=2)
raw = json.dumps(trace, separators=(",", ":"))
print(raw)
plan = plan_json(raw)
print("Fewest workers meeting every deadline", plan["firstOnTimeSlots"])
print("Late even with no wait", plan["lateEvenWithoutWaiting"])
for row in plan["comparisons"]:
    print("Workers", row["slots"], "late jobs", row["late"], "worst ms", row["maxTotalMs"])
PY
```

Replace the functions with trusted, quiet, synchronous code and synthetic
arguments. Return a finished value, such as a string or number. Avoid generators, coroutines and functions that schedule work elsewhere.
Each entry runs once in order, without a sandbox or timeout. The helper discards the
results and rounds times up to at least 1 ms. It never waits for arrivals.

The replay starts with an empty queue. It assumes equally fast workers that take jobs in arrival order. Check startup, retries and contention separately.

Use the two counts to interpret the result. The names below match the Dify workflow.

- A worker count of 1 or 2 means `fits`. Test that many slots under load.
- If any job misses the deadline without waiting, shorten or split it (`shorten_job`).
- If the worker count is `None` and each job fits alone, try more workers or space out arrivals (`add_workers`).

To compare in Dify, use only the JSON line from either example with the
[importable workflow](../examples/dify/README.md) or [planner plugin](../examples/dify/worker_planner/README.md).

If the report must survive a restart, [save it before returning 202](first_worker/README.md#add-a-worker-to-an-existing-fastapi-app).

## Measure how long exports wait in your app

One customer might wait 85 seconds for a 90-second report. Timing only
the calculation hides almost half the customer's wait. To measure both
pieces, use [observe_exports.py](observe_exports.py) with a small batch of
synthetic requests on one event loop.

This example runs three exports through one slot. Run it at the checkout
root with Bash or Zsh. It prints the plan without saving a log.

```sh
python3 -EBS - <<'PY' | python3 -EBS examples/dify/plan.py --timing-log 100 3
import asyncio
from python.observe_exports import ExportWindow

async def main():
    window = ExportWindow()
    slot = asyncio.Semaphore(1)

    async def export():
        job = window.arrive()
        async with slot:
            with job:
                await asyncio.sleep(0.04)

    await asyncio.gather(export(), export(), export())
    print(window.timing_log(), end="")

asyncio.run(main())
PY
```

The third export usually waits about 80 ms before starting. Check
`observed.maxWaitMs` and `observed.maxTotalMs` against the 100 ms deadline.
Two slots can usually finish this sample in time. Your measured times
can change the answer.

In your app call `window.arrive()` **before** waiting for a slot. Keep your
existing limit and wrap the actual work with `with job:`. For a blocking
function, see the [thread example](observe_exports.py). Once every attempt
has finished, pass the timing lines to the [offline planner](../examples/dify/CLI.md).
Only arrival, start and finish times leave the helper. The first arrival is
zero. Durations round up to at least one millisecond.

Count each attempt, including failures. A short failure can make capacity
look better than it is. Check the failure rate separately. Start a fresh
window after 128 arrivals or an interrupted wait. An unfinished job
prevents a partial result. For multiple processes or hosts, use
[recorded timings from a shared clock](../docs/how-many-background-workers.md#start-from-completed-attempt-logs)
instead. An event loop blocked by CPU work can miss the start of the wait.
