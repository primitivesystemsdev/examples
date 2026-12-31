"""Choose a first background worker count from measured or logged job times, offline."""

import json
import re
import sys

from worker_planner.planner import evaluate

USAGE = """\
Usage: python3 plan.py [--example | --timing-log DEADLINE_MS MAX_WORKERS]

Find the fewest background workers that finish every job on time.

  (no flags)    Read the JSON line from export_timings.py on stdin.
  --example     Try six sample reports with a 60000 ms deadline and up to 4 workers.
  --timing-log  Read finished jobs on stdin, one JSON object per line, such as
                {"arrivedAtMs":0,"startedAtMs":5,"finishedAtMs":20}
                Use whole milliseconds, up to 128 jobs and at most 64 KiB.
                See the worst wait, worst total and last finish from the log.
  -h, --help    Show this help.

DEADLINE_MS runs from arrival to finish, from 1 to 86400000.
MAX_WORKERS is the largest count to try, from 1 to 64.

Prints one JSON object with the decision, plan and explanation.
Exit codes are 0 for fits, 1 for add_workers or shorten_job, and 2 for invalid input."""
ERROR = "Invalid arguments or input. Try --help."

JSON_MAX_BYTES = 32_768  # 8192 characters of up to four bytes, evaluate checks the characters
LOG_MAX_BYTES = 65_536
MAX_TIME = 2**53 - 1

# Match the exact shape, as worker-pilot/log-trace.mjs does.
FIELD = r'[ \t]*"(arrivedAtMs|startedAtMs|finishedAtMs)"[ \t]*:[ \t]*(0|[1-9][0-9]*)[ \t]*'
ROW = re.compile(r"[ \t]*\{" + ",".join([FIELD] * 3) + r"\}[ \t]*")


def _read(stdin, max_bytes):
    if stdin is None:  # Python sets this when stdin is closed.
        raise ValueError
    raw = stdin.read(max_bytes + 1)
    if len(raw) > max_bytes:
        raise ValueError
    return raw.decode("utf-8")


def _positive(arg):
    if not re.fullmatch(r"[1-9][0-9]{0,7}", arg):
        raise ValueError
    return int(arg)


def _trace(**fields):
    return json.dumps(fields, separators=(",", ":"))


def _parse_row(line):
    match = ROW.fullmatch(line)
    if not match:
        raise ValueError
    parts = match.groups()
    if any(len(number) > 16 for number in parts[1::2]):
        raise ValueError
    times = dict(zip(parts[::2], map(int, parts[1::2])))
    # A duplicate key leaves fewer than three entries.
    if len(times) != 3 or max(times.values()) > MAX_TIME:
        raise ValueError
    arrived, started, finished = times["arrivedAtMs"], times["startedAtMs"], times["finishedAtMs"]
    if not arrived <= started < finished:
        raise ValueError
    return arrived, started, finished


def _log_trace(text, deadline, workers):
    """Return planner JSON with relative arrivals, plus what the log observed."""
    lines = re.split(r"\r?\n", text)
    if lines[-1] == "":
        lines.pop()
    if not 1 <= len(lines) <= 128:
        raise ValueError
    # The sort is stable, so ties keep input order.
    rows = sorted(map(_parse_row, lines), key=lambda row: row[0])
    origin = rows[0][0]
    # evaluate enforces one-day spans, deadline and worker limits.
    trace = _trace(source="timings", deadlineMs=deadline, maxWorkers=workers, jobs=[
        {"arrivalMs": arrived - origin, "runMs": finished - started}
        for arrived, started, finished in rows
    ])
    return trace, {
        "maxWaitMs": max(started - arrived for arrived, started, _ in rows),
        "maxTotalMs": max(finished - arrived for arrived, _, finished in rows),
        "lastFinishMs": max(finished for _, _, finished in rows) - origin,
    }


def main(args, stdin):
    """Print a plan and return the exit code. stdin is a byte stream or None."""
    observed = None
    try:
        match args:
            case ["-h" | "--help"]:
                print(USAGE)
                return 0
            case []:
                trace = _read(stdin, JSON_MAX_BYTES)
            case ["--example"]:
                trace = _trace(source="example", deadlineMs=60_000, maxWorkers=4)
            case ["--timing-log", deadline, workers]:
                deadline, workers = _positive(deadline), _positive(workers)
                trace, observed = _log_trace(_read(stdin, LOG_MAX_BYTES), deadline, workers)
            case _:
                raise ValueError
        decision, plan, explanation = evaluate(trace)
        if decision == "invalid":
            raise ValueError
    except (OSError, ValueError):
        print(ERROR, file=sys.stderr)
        return 2

    output = {"decision": decision, "plan": plan, "explanation": explanation}
    if observed is not None:
        output["observed"] = observed
    print(json.dumps(output, separators=(",", ":")))
    return 0 if decision == "fits" else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:], getattr(sys.stdin, "buffer", None)))
