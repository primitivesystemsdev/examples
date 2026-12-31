"""Time a few local functions and build a trace for the Worker Planner.

For functions that return a complete result, run from the repository root.

    import json
    from functools import partial
    from python.export_timings import export_timings

    jobs = [(0, partial(sum, range(200_000))), (0, partial(max, range(100_000)))]
    print(json.dumps(export_timings(jobs, deadline_ms=2_000, max_workers=4)))

Run "python3 -EBS python/export_timings.py" to print a sample trace as one line of JSON.
Its run times are measured. Its arrivals are simulated. To try another
workload, edit SIMULATED_JOBS, DEADLINE_MS and MAX_WORKERS below.

Units
    All times are whole milliseconds. Arrivals are synthetic offsets from one
    shared origin, in ascending order. The deadline runs from arrival to finish.
    Run times round up, with a minimum of 1 ms.

Limitations
    Each function runs once, in order, in this process. Arrivals are never
    waited for. One run is a rough sample that varies with machine load and
    caching. Worker startup, retries and contention are not measured.
    Pass pure, quiet, synchronous functions. There is no sandbox or timeout,
    and anything a function prints or changes is the caller's responsibility.
    Exceptions from a function reach the caller and no trace is returned.
"""

import inspect
import json
import sys
from collections.abc import AsyncIterator, Iterator
from concurrent.futures import Future
from functools import partial
from time import perf_counter_ns

MAX_MS = 86_400_000
MAX_JOBS = 128
WORKER_LIMIT = 64

# Sample workload as (simulated arrival ms, payment, invoice count).
# Larger payments and more invoices take longer. Keep both small.
SIMULATED_JOBS = (
    (0, 20_000, 12), (0, 10_000, 12), (0, 5_000, 8),
    (10, 15_000, 10), (20, 8_000, 10), (20, 12_000, 12),
)
DEADLINE_MS = 40
MAX_WORKERS = 3


def _in_range(value, low, high):
    return type(value) is int and low <= value <= high


def export_timings(jobs, *, deadline_ms, max_workers):
    """Call each (arrival_ms, function) job once and return a planner trace."""
    if not _in_range(deadline_ms, 1, MAX_MS):
        raise ValueError(f"deadline_ms must be an integer from 1 to {MAX_MS}")
    if not _in_range(max_workers, 1, WORKER_LIMIT):
        raise ValueError(f"max_workers must be an integer from 1 to {WORKER_LIMIT}")
    if not isinstance(jobs, (list, tuple)) or not 1 <= len(jobs) <= MAX_JOBS:
        raise ValueError(f"jobs must be a list or tuple of 1 to {MAX_JOBS} pairs")

    # Validate the whole batch before measuring the first job.
    checked = []
    previous_ms = 0
    for job in jobs:
        if not isinstance(job, (tuple, list)) or len(job) != 2:
            raise ValueError("each job must be an (arrival_ms, function) pair")
        arrival_ms, function = job
        if not _in_range(arrival_ms, previous_ms, MAX_MS):
            raise ValueError(f"arrivals must be ordered integers from 0 to {MAX_MS}")
        if not callable(function):
            raise TypeError("each job needs a function that takes no arguments")
        if any(test(function) for test in (
            inspect.iscoroutinefunction, inspect.isasyncgenfunction, inspect.isgeneratorfunction,
        )):
            raise TypeError("measure a synchronous function that returns a finished result")
        checked.append((arrival_ms, function))
        previous_ms = arrival_ms

    rows = []
    for arrival_ms, function in checked:
        start_ns = perf_counter_ns()
        result = function()
        elapsed_ns = perf_counter_ns() - start_ns
        if inspect.iscoroutine(result):
            result.close()
            raise TypeError("the job returned a coroutine")
        if inspect.isawaitable(result) or isinstance(result, (Iterator, AsyncIterator, Future)):
            raise TypeError("the job returned unfinished work")
        del result
        run_ms = max(1, (elapsed_ns + 999_999) // 1_000_000)
        if run_ms > MAX_MS:
            raise ValueError(f"a run took longer than {MAX_MS} ms")
        rows.append({"arrivalMs": arrival_ms, "runMs": run_ms})
    return {"source": "timings", "deadlineMs": deadline_ms, "maxWorkers": max_workers, "jobs": rows}


def main():
    if len(sys.argv) > 1:
        print("Usage: python export_timings.py (takes no arguments)", file=sys.stderr)
        return 2
    try:
        from first_worker.app_jobs.calculation import calculate

        jobs = []
        for arrival_ms, payment, count in SIMULATED_JOBS:
            batch = {"payment": payment, "invoices": [1_000 + 37 * n for n in range(count)]}
            jobs.append((arrival_ms, partial(calculate, batch)))
        trace = export_timings(jobs, deadline_ms=DEADLINE_MS, max_workers=MAX_WORKERS)
        print(json.dumps(trace, separators=(",", ":")), flush=True)
    except Exception:
        print("Could not export timings.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.dont_write_bytecode = True  # Keep the sample import from writing to disk.
    sys.exit(main())
