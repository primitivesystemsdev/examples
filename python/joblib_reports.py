"""Log when two joblib threads start and finish a ready batch of reports.

With joblib installed, run one mode at a time from the repository root.

    python3 python/joblib_reports.py 1
    python3 python/joblib_reports.py 2

The argument is pre_dispatch. Each run sleeps for 50 ms in six identical jobs.
With 1, joblib hands over the next job only after one finishes, so a thread
sits idle and the last job waits about 250 ms. With 2, both threads stay busy
and the longest wait is about 100 ms. Real waits also include joblib overhead.
Fix a dispatch limit like this before adding workers. Pipe either output to
"examples/dify/plan.py --timing-log DEADLINE_MS MAX_WORKERS" to compare the
observed wait with its replay, which starts a job as soon as a worker is free.

Assumptions
    Pass a list or tuple of 1 to 128 trusted, quiet, synchronous functions
    that need no arguments. All are ready at one origin, so arrivals are 0.
    Starts round down and run times round up, to at least 1 ms. A logged
    finish is the rounded start plus the rounded run time.
    Sleep and most blocking I/O release the GIL. Pure Python calculations
    usually hold it, so two threads may not finish them any sooner.
    A failure reaches the caller and no log is returned. Nothing is retried,
    but a job already running in the other thread may continue.
    Use a Python environment with thread support and JOBLIB_MULTIPROCESSING unset.
"""

import inspect
import json
import sys
from collections.abc import AsyncIterator, Iterator
from concurrent.futures import Future
from functools import partial
from time import monotonic_ns, sleep

MAX_JOBS = 128
MAX_RUN_MS = 86_400_000
SAMPLE_JOBS = (partial(sleep, 0.05),) * 6


def _run_timed(function):
    start_ns = monotonic_ns()
    result = function()
    end_ns = monotonic_ns()
    if inspect.iscoroutine(result):
        result.close()
        raise TypeError("a job returned a coroutine")
    if inspect.isawaitable(result) or isinstance(result, (Iterator, AsyncIterator, Future)):
        raise TypeError("a job returned unfinished work")
    return start_ns, end_ns


def timing_log(jobs, *, pre_dispatch):
    """Run each function once and return NDJSON in submission order."""
    from joblib import Parallel, delayed

    if type(pre_dispatch) is not int or pre_dispatch not in (1, 2):
        raise ValueError("pre_dispatch must be 1 or 2")
    if type(jobs) not in (list, tuple) or not 1 <= len(jobs) <= MAX_JOBS:
        raise ValueError(f"jobs must be a list or tuple of 1 to {MAX_JOBS} functions")
    # Snapshot the batch before checking it so jobs cannot change during validation.
    jobs = tuple(jobs)
    for job in jobs:
        if not callable(job) or any(test(job) for test in (
            inspect.iscoroutinefunction, inspect.isasyncgenfunction, inspect.isgeneratorfunction,
        )):
            raise TypeError("each job must be a synchronous function")

    tasks = [delayed(_run_timed)(job) for job in jobs]
    parallel = Parallel(n_jobs=2, backend="threading", batch_size=1, pre_dispatch=pre_dispatch)
    origin_ns = monotonic_ns()
    times = parallel(tasks)

    lines = []
    for start_ns, end_ns in times:
        if not origin_ns <= start_ns <= end_ns:
            raise ValueError("the clock went backward")
        started = (start_ns - origin_ns) // 1_000_000
        run_ms = max(1, (end_ns - start_ns + 999_999) // 1_000_000)
        if run_ms > MAX_RUN_MS:
            raise ValueError(f"a run took longer than {MAX_RUN_MS} ms")
        if started + run_ms >= 2**53:
            raise ValueError("finish time outside the planner's integer range")
        row = {"arrivedAtMs": 0, "startedAtMs": started, "finishedAtMs": started + run_ms}
        lines.append(json.dumps(row, separators=(",", ":")) + "\n")
    return "".join(lines)


def main(args):
    if args not in (["1"], ["2"]):
        print("Usage: python3 joblib_reports.py 1|2", file=sys.stderr)
        return 2
    sys.stdout.write(timing_log(SAMPLE_JOBS, pre_dispatch=int(args[0])))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
