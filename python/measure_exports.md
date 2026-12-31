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

## Why do two Joblib threads take as long as one?

Six reports are ready together. Each waits for a 50 ms I/O operation.
With two threads available, can all six finish in 220 ms?

Try the [Joblib timing example](joblib_reports.py) from the checkout root.
Use Python 3.11+ with Joblib in a disposable environment. I used
`joblib==1.6.0` and `cloudpickle==3.1.2`. Only these two examples need Joblib.
The sample jobs sleep. They read no reports.

```sh
set -o pipefail
python3 -EBs python/joblib_reports.py 1 | python3 -EBS examples/dify/plan.py --timing-log 220 2
python3 -EBs python/joblib_reports.py 2 | python3 -EBS examples/dify/plan.py --timing-log 220 2
```

Both runs use `n_jobs=2`, `backend="threading"` and `batch_size=1`.
The last argument to `joblib_reports.py` changes only `pre_dispatch`.
Here's one run on Python 3.12.

| Tasks dispatched up front | Longest wait | Last task finished | Two-slot replay |
| ---: | ---: | ---: | ---: |
| 1 | 295 ms | 355 ms | 182 ms |
| 2 | 115 ms | 176 ms | 174 ms |

The replay said two slots could meet the deadline in both runs.
The first run missed it. With one task dispatched at a time the second
thread had nothing to do. Check the dispatch limit before adding a worker.
Joblib's default `pre_dispatch="2*n_jobs"` already allows overlap here.

Use `observed.lastFinishMs` for the actual batch and compare it with
`plan.comparisons[1].lastFinishMs` for the ideal two-slot replay.
Timings vary. The clock starts before dispatch, so the observed wait
includes startup and scheduling. The replay assumes an idle worker
starts the next task immediately.

For your own batch, call `timing_log(jobs, pre_dispatch=...)` once with
a list of up to 128 trusted, quiet functions that finish before they return.
It runs them and discards their results. Use synthetic inputs and avoid
side effects. A failure can leave work running in the other thread.
The log contains only timings. If jobs arrive over time,
[record each arrival separately](#measure-how-long-exports-wait-in-your-app).
CPU-heavy Python code can still be limited by the GIL.

## Will a second Python process get my reports under 500 ms?

Four customers request monthly invoice totals at once. A fresh process
pool adds the line items and rounds the tax on each invoice. Each process
can use a separate CPU core for this Python code.

From the repository root, run the [synthetic batch](process_exports.py)
with one process, then two. Each command starts a new pool. This example
uses the standard library on macOS or Linux.

```sh
set -o pipefail
python3 -EBS python/process_exports.py 1 | python3 -EBS examples/dify/plan.py --timing-log 500 2
python3 -EBS python/process_exports.py 2 | python3 -EBS examples/dify/plan.py --timing-log 500 2
```

Read `observed.maxTotalMs` first. Here’s one run on Python 3.12.

| Processes launched | Slowest report | Same run times replayed on two idle workers |
| ---: | ---: | ---: |
| 1 | 880 ms | 445 ms |
| 2 | 635 ms | 451 ms |

Both plans say `fits`. Both real batches missed 500 ms. The first
calculation in the two-process pool started 185 ms after the requests
arrived. The replay assumes workers are already available. If you see
a similar gap, measure a pool that stays alive between batches before
adding a third process. Times depend on your machine and other work.

To measure a different calculation, edit the top-level `calculate` and
`JOBS` in a private copy. Use trusted synchronous code and synthetic,
picklable arguments. Keep imports quiet. Each command runs all four jobs
again with your permissions. For work that must survive a restart,
[save the request before returning 202](first_worker/README.md#add-a-worker-to-an-existing-fastapi-app).
