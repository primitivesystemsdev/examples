"""Run one named payment on a private demo queue. No web imports."""

import argparse
import hashlib
import sqlite3

from first_worker.app_jobs.jobs import Conflict, Jobs, encode

# The demo stands in for an app's frozen, approved records. All amounts are cents.
PAYMENTS = {
    "march": {"payment": 125, "invoices": [50, 75]},
    "april": {"payment": 125, "invoices": [125, 50]},
    "may": {"payment": 125, "invoices": [50]},
}


def check(jobs, owner, key, batch):
    """Read one receipt without creating work or accepting changed inputs."""
    saved = jobs.read(owner, key)
    if saved is None:
        return None
    digest = hashlib.sha256(encode(batch).encode()).hexdigest()
    if saved["revision"] != jobs.revision or saved["inputSha256"] != digest:
        raise Conflict
    return saved


def pickup(jobs, key):
    saved = check(jobs, 1, key, PAYMENTS[key])
    if saved is None:
        raise SystemExit("No saved request. Check the original queue and payment.")
    if saved["state"] == "succeeded":
        return "Already complete."
    if not jobs.work_request(1, key):
        raise SystemExit("No pickup. Check the original receipt.")
    return "Saved a result."


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("database")
    parser.add_argument("payment", choices=PAYMENTS)
    args = parser.parse_args()
    try:
        print(pickup(Jobs(args.database), args.payment))
    except (Conflict, RuntimeError, ValueError, sqlite3.Error):
        raise SystemExit(
            "Check the original queue, approved input and worker revision."
        ) from None
