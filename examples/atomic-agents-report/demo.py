"""Run one step in a private, synthetic invoice example."""

import argparse
import hashlib
import sqlite3

from first_worker.app_jobs.jobs import Jobs, encode
from report_tool import InvoiceReportTool, Selection

BATCH = {"invoices": [50, 75, 100], "payment": 125}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("step", choices=["approve", "check", "work"])
    parser.add_argument("database")
    args = parser.parse_args()
    jobs = Jobs(args.database)
    # Simulate the app's original approval, independent of what is in the queue.
    digest = hashlib.sha256(encode(BATCH).encode()).hexdigest()
    approved = Selection(11, "march", jobs.revision, digest, share_answer=True)

    if args.step == "approve":
        jobs.init()  # Exclusive creation, even if a previous reply went missing.
        jobs.submit(approved.owner, approved.key, BATCH)
        print("Saved the March request.")
        return

    tool = InvoiceReportTool(jobs, lambda: approved)
    status = tool.run(tool.input_schema.model_validate_json("{}"))
    if args.step == "check":
        print(status.model_dump_json(exclude_none=True))
    elif status.state == "pending" and jobs.work_request(approved.owner, approved.key):
        print("Saved the March result.")
    else:
        raise SystemExit("No matching pending report. Check the original queue and release.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, sqlite3.Error, ValueError):
        raise SystemExit(
            "Stopped. Check the original absolute path. Never repeat approval to recover."
        ) from None
