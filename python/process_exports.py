"""Time one burst of CPU-bound reports in one or two local processes.

Run from the repository root with Python 3.11+ on macOS or Linux.

    set -o pipefail
    python3 -EBS python/process_exports.py 1 |
      python3 -EBS examples/dify/plan.py --timing-log 2000 2

Change 2000 to your deadline in ms. For the synthetic data, repeat with
2 processes and compare "observed". Each invocation runs a new batch.
Use trusted, quiet synchronous functions and synthetic inputs. Workers
inherit your permissions. There is no timeout, sandbox or durable queue.
Keep module imports free of side effects. Spawn imports the file again.

How to read the timings
    Every job is ready at time 0, just before the pool is created. The wait
    includes process startup, imports, sending the job and queueing. The run
    covers the calculation itself. The parent receives only
    timings. Time spent returning them is outside the measurement.
    Two processes can lose to one when jobs are short or cores are busy.

    Each process has its own interpreter and GIL, so two can run Python code
    at once. Threads in a standard Python build take turns on this work.

    Parent and workers read the same system-wide monotonic clock. Never mix
    these readings with another machine's. Starts round down and finishes
    round up to whole ms. Rows keep the order of JOBS.
"""

import inspect
import json
import os
import sys
from collections.abc import AsyncIterator, Iterator
from concurrent.futures import Future, ProcessPoolExecutor
from multiprocessing import get_context
from time import monotonic_ns

USAGE = "Usage: python3 process_exports.py 1|2 (number of processes)"
FAILED = "A job or worker failed. Check the calculation and timing limits."
MAX_JOBS = 128  # The most rows plan.py accepts.

# Synthetic work as (account number, invoice count). More invoices take longer.
JOBS = ((1, 200_000), (2, 400_000), (3, 200_000), (4, 300_000))


def calculate(job):
    """Return twelve monthly invoice totals in cents, including 8% tax.

    Replace this with a top-level function that returns a finished value.
    Workers import it by name, and each job must be pickleable.
    """
    account, count = job
    months = [0] * 12
    for number in range(count):
        subtotal = 0
        for line in range(1, 6):
            quantity = line % 3 + 1
            price = 500 + (account * 37 + number * line) % 1_000
            subtotal += quantity * price
        tax = (subtotal * 8 + 50) // 100
        months[number % 12] += subtotal + tax
    return months


def _silence():
    """Discard worker output, which could expose inputs or corrupt the trace."""
    with open(os.devnull, "wb") as sink:
        os.dup2(sink.fileno(), 1)
        os.dup2(sink.fileno(), 2)


def _timed(function, job):
    """Run in a worker and send back two clock readings, never the result."""
    started = monotonic_ns()
    result = function(job)
    finished = monotonic_ns()
    if inspect.iscoroutine(result):
        result.close()
        raise TypeError("the calculation returned a coroutine")
    if inspect.isawaitable(result) or isinstance(result, (Iterator, AsyncIterator, Future)):
        raise TypeError("the calculation returned unfinished work")
    return started, finished


def _row(origin, started, finished):
    if not origin <= started <= finished:
        raise ValueError("clock readings are out of order")
    start_ms = (started - origin) // 1_000_000
    finish_ms = (finished - origin + 999_999) // 1_000_000
    finish_ms = max(start_ms + 1, finish_ms)
    if finish_ms - start_ms > 86_400_000:
        raise ValueError("a calculation exceeded the planner limit")
    return {"arrivedAtMs": 0, "startedAtMs": start_ms, "finishedAtMs": finish_ms}


def measure(function, jobs, processes):
    """Run each job once in spawned workers and return rows in job order."""
    if type(processes) is not int or processes not in (1, 2):
        raise ValueError("use one or two processes")
    if type(jobs) not in (tuple, list) or not 1 <= len(jobs) <= MAX_JOBS:
        raise ValueError(f"use 1 to {MAX_JOBS} jobs")
    jobs = tuple(jobs)
    origin = monotonic_ns()
    with ProcessPoolExecutor(
        max_workers=processes, mp_context=get_context("spawn"), initializer=_silence
    ) as pool:
        timings = list(pool.map(_timed, [function] * len(jobs), jobs))
    return [_row(origin, started, finished) for started, finished in timings]


def main(args):
    if args not in (["1"], ["2"]):
        print(USAGE, file=sys.stderr)
        return 2
    try:
        rows = measure(calculate, JOBS, int(args[0]))
        print("\n".join(json.dumps(row, separators=(",", ":")) for row in rows), flush=True)
    except (Exception, SystemExit):  # A job's SystemExit also reaches the parent.
        print(FAILED, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":  # Spawned workers import this file again.
    sys.exit(main(sys.argv[1:]))
