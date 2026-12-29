"""Two requests in an initially empty FIFO queue. Times are whole milliseconds."""

DAY = 86_400_000


def compare(first_ms, second_ms, deadline_ms, gap_ms=0):
    """Specialize worker-pilot/replay.mjs to two jobs and one or two slots."""
    for value, minimum in ((first_ms, 1), (second_ms, 1), (deadline_ms, 1), (gap_ms, 0)):
        if type(value) is not int or not minimum <= value <= DAY:
            raise ValueError("Use whole milliseconds up to 86400000. Only the arrival gap can be zero.")

    alone = (first_ms > deadline_ms) + (second_ms > deadline_ms)
    wait = max(0, first_ms - gap_ms)
    second_total = wait + second_ms
    late = (first_ms > deadline_ms) + (second_total > deadline_ms)
    if alone:
        advice = "A report misses its deadline even without waiting. Reduce its runtime or allow more time."
    elif late:
        advice = "A second slot removes the wait in this model. Measure both reports together to check for contention."
    else:
        advice = "One slot meets both deadlines in this model. Test a larger burst before sizing the queue."

    return {
        "deadlineMs": deadline_ms,
        "firstOnTimeSlots": None if alone else (2 if late else 1),
        "lateEvenWithoutWaiting": alone,
        "minimumGapForOneMs": None if alone else max(0, first_ms + second_ms - deadline_ms),
        "oneSlot": {"late": late, "secondWaitMs": wait, "maxTotalMs": max(first_ms, second_total)},
        "twoSlots": {"late": alone, "secondWaitMs": 0, "maxTotalMs": max(first_ms, second_ms)},
        "next": advice,
    }
