"""Replay the same FIFO queue as examples/worker-planner/plan.mjs, offline."""

import json
from heapq import heapreplace

_DAY_MS = 86_400_000
_EXAMPLE = (
    (0, 45_000), (0, 30_000), (0, 18_000),
    (5_000, 12_000), (10_000, 10_000), (10_000, 15_000),
)


def _unique_object(pairs):
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError
    return obj


def _reject_constant(_):
    raise ValueError


def _integer(value, low, high):
    # Like Number.isSafeInteger, accept 1.0 and 1e0 but never true.
    if type(value) not in (int, float) or not low <= value <= high or value != int(value):
        raise ValueError
    return int(value)


def _read(raw):
    if not isinstance(raw, str) or len(raw) > 8192:
        raise ValueError
    data = json.loads(raw, object_pairs_hook=_unique_object, parse_constant=_reject_constant)
    if not isinstance(data, dict) or data.get("source") not in ("example", "timings"):
        raise ValueError
    source = data["source"]
    keys = {"source", "deadlineMs", "maxWorkers"}
    if source == "timings":
        keys.add("jobs")
    if data.keys() != keys:
        raise ValueError

    deadline = _integer(data["deadlineMs"], 1, _DAY_MS)
    workers = _integer(data["maxWorkers"], 1, 64)
    if source == "example":
        return source, deadline, workers, _EXAMPLE

    jobs = data["jobs"]
    if not isinstance(jobs, list) or not 1 <= len(jobs) <= 128:
        raise ValueError
    rows = []
    arrival = 0
    for job in jobs:
        if not isinstance(job, dict) or job.keys() != {"arrivalMs", "runMs"}:
            raise ValueError
        arrival = _integer(job["arrivalMs"], arrival, _DAY_MS)
        rows.append((arrival, _integer(job["runMs"], 1, _DAY_MS)))
    return source, deadline, workers, rows


def _compare(rows, slots, deadline):
    # The heap root is the earliest time a worker becomes available.
    free_at = [0] * slots
    waits, totals = [], []
    for arrival, run in rows:
        start = max(arrival, free_at[0])
        heapreplace(free_at, start + run)
        waits.append(start - arrival)
        totals.append(start + run - arrival)

    waits.sort()
    totals.sort()
    p95 = (95 * len(rows) + 99) // 100 - 1  # nearest rank, zero-based
    return {
        "slots": slots,
        "late": sum(total > deadline for total in totals),
        "p95WaitMs": waits[p95],
        "p95TotalMs": totals[p95],
        "maxWaitMs": waits[-1],
        "maxTotalMs": totals[-1],
        "lastFinishMs": max(free_at),
    }


def plan_json(raw: str) -> dict:
    """Compare one through maxWorkers slots without returning individual timings."""
    try:
        source, deadline, workers, rows = _read(raw)
    except (ValueError, RecursionError):
        raise ValueError("Invalid worker planner input.") from None

    comparisons = [_compare(rows, slots, deadline) for slots in range(1, workers + 1)]
    return {
        "source": source,
        "deadlineMs": deadline,
        "maxWorkers": workers,
        "count": len(rows),
        "lateEvenWithoutWaiting": sum(run > deadline for _, run in rows),
        "firstOnTimeSlots": next((row["slots"] for row in comparisons if not row["late"]), None),
        "comparisons": comparisons,
    }


def explain(result):
    first = result["firstOnTimeSlots"]
    slow = result["lateEvenWithoutWaiting"]
    row = result["comparisons"][(first or result["maxWorkers"]) - 1]
    workers = "worker" if row["slots"] == 1 else "workers"
    if first is not None:
        decision = "fits"
        advice = f"The smallest worker count that meets every deadline in this replay is {first}."
    elif slow:
        decision = "shorten_job"
        advice = f"Even without waiting, {slow} of {result['count']} took longer than the deadline. Shorten those jobs first."
    else:
        decision = "add_workers"
        advice = "Each job fits on its own. Try a larger pool or spread out arrivals."
    return decision, (
        f"{advice} With {row['slots']} {workers}, {row['late']} of {result['count']} "
        f"missed the {result['deadlineMs']} ms deadline. The longest wait was {row['maxWaitMs']} ms. "
        f"The longest time from arrival to finish was {row['maxTotalMs']} ms. "
        "This estimate assumes equal speeds and excludes startup, retries and contention."
    )

def evaluate(trace):
    """Return the workflow branch, JSON tool result and human explanation."""
    try:
        result = plan_json(trace)
    except ValueError:
        return "invalid", {"error": "invalid_trace"}, (
            'Use up to 8192 characters of JSON. Try '
            '{"source":"example","deadlineMs":60000,"maxWorkers":4}. '
            'Only "timings" takes jobs. Give each job an arrivalMs and a positive runMs '
            'in whole milliseconds. Keep the jobs in arrival order.'
        )
    decision, text = explain(result)
    return decision, result, text
