"""One local owner and one synthetic paired renderer benchmark."""

import argparse
from hashlib import sha256
from pathlib import Path

from timing_jobs.jobs import Conflict, Jobs, encode

QUEUE = Jobs(Path(__file__).resolve().with_name("timing.sqlite"))
OWNER, KEY = 1, "renderer-24"
REVISION = "2fea24872f948168722004a845d68e8118c29dcf61fb6000844d4866d5bbb460"
# Old render time minus new render time on the same trace, in milliseconds.
BATCH = {"savings_ms": [
    10, 20, 30, 40, -10, 40, 20, 30,
    30, 10, 40, 20, 40, 30, 20, 10,
    20, 40, -10, 30, 10, 30, 40, 20,
]}


def status():
    receipt = QUEUE.read(OWNER, KEY)
    if receipt is None:
        return None
    if (receipt["revision"] != REVISION
            or receipt["inputSha256"] != sha256(encode(BATCH).encode()).hexdigest()):
        raise Conflict("Use the original inputs and calculation.")
    if receipt["state"] == "pending":
        return "Pending. A worker may already be running."
    answer = receipt["result"]
    return (f"Saved {answer['total_ms']} ms across 24 traces. "
            f"{answer['extreme']:,} of {answer['assignments']:,} assignments "
            "matched or beat that saving.")


def save():
    if QUEUE.revision != REVISION:
        raise Conflict("Restore the reviewed calculation.")
    QUEUE.submit(OWNER, KEY, BATCH)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("init", "status", "work"))
    action = parser.parse_args().action
    if action == "init":
        QUEUE.init()
    elif action == "work":
        QUEUE.work_approved(OWNER, KEY, REVISION, BATCH)
    print(status() or "No saved request.")
