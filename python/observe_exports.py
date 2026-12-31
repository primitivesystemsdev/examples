"""Record when real exports arrive, start and finish in one event loop.

Copy this file into your app. Mark the arrival before any wait, then put
"with job" around the work itself.

    import asyncio
    from observe_exports import ExportWindow

    window = ExportWindow()
    slots = asyncio.Semaphore(1)  # Stands in for your app's own queue or limit.

    async def export(build_csv):
        job = window.arrive()
        async with slots:
            with job:
                return await asyncio.to_thread(build_csv)

Once every export has finished, save window.timing_log() to timings.ndjson.
From the repository root, try a 60-second deadline and up to four workers.

    python3 -EBS examples/dify/plan.py --timing-log 60000 4 < timings.ndjson

Limitations
    Use one window per measurement, in one process and one event loop thread.
    A window holds 128 arrivals. After that exports still run, but the log is refused.
    An export cancelled before it starts leaves the window incomplete for good.
    Blocking code in the event loop delays later arrive() calls and hides their wait.
    Failed attempts count too. Collect only timings in memory. No data leaves the process.
"""

import json
from time import monotonic_ns

# These match the limits of examples/dify/plan.py --timing-log.
MAX_JOBS = 128
MAX_MS = 86_400_000
MAX_TIME = 2**53 - 1
NS_PER_MS = 1_000_000


class _Job:
    """One arrival. Enter it once, when the work starts."""

    __slots__ = ("_window", "_row", "_started_ns")

    def __init__(self, window, row):
        self._window = window
        self._row = row
        self._started_ns = None

    def __enter__(self):
        if self._started_ns is not None:
            raise RuntimeError("this arrival has already been started")
        self._started_ns = self._window._read()

    def __exit__(self, *_):
        # Returning None lets any error from the work reach the caller.
        self._window._finish(self._row, self._started_ns)


class ExportWindow:
    """Times for one batch of exports. now must return whole nanoseconds as an int."""

    def __init__(self, now=monotonic_ns):
        self._now = now
        self._rows = []  # [arrived, started, finished] in ms, in arrival order.
        self._first_ns = None
        self._last_ns = None
        self._problem = None  # The first timing failure. It is permanent.

    def arrive(self):
        """Mark a request's arrival and return its job for a later "with job"."""
        arrived_ns = self._read()
        if self._first_ns is None:
            self._first_ns = arrived_ns
        row = [(arrived_ns - self._first_ns) // NS_PER_MS, None, None]  # Rounds down.
        if row[0] > MAX_MS:
            self._fail(f"an arrival is more than {MAX_MS} ms after the first")
        if len(self._rows) < MAX_JOBS:
            self._rows.append(row)
        else:
            self._fail(f"more than {MAX_JOBS} arrivals")
        return _Job(self, row)

    def timing_log(self):
        """Return one JSON line per arrival, or raise RuntimeError if any timing is unusable."""
        if self._problem is not None:
            raise RuntimeError(f"timings refused: {self._problem}")
        if not self._rows:
            raise RuntimeError("timings refused: no arrivals")
        if any(finished is None for _, _, finished in self._rows):
            raise RuntimeError("timings refused: an arrival is unfinished")
        return "".join(
            json.dumps(
                {"arrivedAtMs": arrived, "startedAtMs": started, "finishedAtMs": finished},
                separators=(",", ":"),
            ) + "\n"
            for arrived, started, finished in self._rows
        )

    def _fail(self, reason):
        if self._problem is None:
            self._problem = reason

    def _read(self):
        # A bad clock spoils the log, never the export.
        try:
            ns = self._now()
        except Exception:
            ns = None
        if type(ns) is not int:
            self._fail("the clock did not return an int")
            return 0  # Never reported, because the log now refuses.
        if self._last_ns is not None and ns < self._last_ns:
            self._fail("the clock went backward")
        self._last_ns = ns
        return ns

    def _finish(self, row, started_ns):
        elapsed_ns = self._read() - started_ns
        run_ms = max(1, (elapsed_ns + NS_PER_MS - 1) // NS_PER_MS)  # Rounds up.
        if run_ms > MAX_MS:
            self._fail(f"a run took more than {MAX_MS} ms")
        # Finish is start plus run time, so back-to-back jobs can appear to overlap by 1 ms.
        started_ms = (started_ns - self._first_ns) // NS_PER_MS  # Rounds down.
        finished_ms = started_ms + run_ms
        if finished_ms > MAX_TIME:
            self._fail(f"a finish time is more than {MAX_TIME} ms")
        row[1:] = started_ms, finished_ms
