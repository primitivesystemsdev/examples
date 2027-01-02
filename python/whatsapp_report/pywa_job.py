"""One synthetic approval. Run status or finish without PyWa."""

import argparse
import json
import sqlite3

from first_worker.app_jobs.jobs import Conflict, Jobs, encode, owner_key

OWNER = 7
KEY = "payment-42"
# SHA-256 of the reviewed first_worker/app_jobs/calculation.py.
APPROVED = "c30f883cd0d825adebbfa73f635be3e89ac3d5fa3bfb42c727e70d6f8bd30407"


def batch():
    return {"payment": 250_000, "invoices": [2500] * 99 + [5000]}


def save(jobs, owner):
    if jobs.revision != APPROVED:
        raise Conflict
    return jobs.submit(owner, KEY, batch())["state"]


def status(jobs, owner):
    """Check only this approval. Never create a file or attempt crash recovery."""
    # Require the demo's rollback journal format. Even a read can create WAL files.
    with jobs.path.open("rb") as source:
        if jobs.revision != APPROVED or source.read(20)[18:20] != b"\x01\x01":
            raise Conflict
    with jobs.connect("ro") as db:
        row = db.execute("""
            SELECT result FROM app_jobs
            WHERE owner=? AND request_id=? AND revision=? AND payload=?
        """, (owner_key(owner), KEY, APPROVED, encode(batch()))).fetchone()
    if row is None:
        raise Conflict
    if row[0] is None:
        return "pending"
    result = json.loads(row[0])
    if type(result) is not dict or result.keys() != {"minimumInvoices"}:
        raise Conflict
    count = result["minimumInvoices"]
    if type(count) is not int or not 1 <= count <= len(batch()["invoices"]):
        raise Conflict
    return f"The smallest match uses {count} invoices."


def finish(jobs):
    if status(jobs, OWNER) != "pending":
        return False
    return jobs.work_approved(OWNER, KEY, APPROVED, batch())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["status", "finish"])
    parser.add_argument("database")
    args = parser.parse_args()
    try:
        jobs = Jobs(args.database)
        if args.action == "status":
            print(status(jobs, OWNER))
        elif finish(jobs):
            print("Saved the result.")
        else:
            print("Already finished.")
    except (Conflict, OSError, ValueError, RuntimeError, sqlite3.Error):
        raise SystemExit("Stop. Check the original queue, approval and calculation.") from None
