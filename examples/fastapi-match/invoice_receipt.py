"""Exercise one synthetic March payment with a reviewed invoice-demo. No real logins."""

import argparse
import os
import sqlite3
import sys
from contextlib import closing
from pathlib import Path

from fastapi import FastAPI
from fastapi.testclient import TestClient


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("step", choices=["start", "check", "finish"])
    parser.add_argument("demo", type=Path, help="unmodified 0.0.10 invoice-demo directory")
    parser.add_argument("folder", type=Path, help="absolute path to the private trial")
    args = parser.parse_args()
    if not args.folder.is_absolute() or not (args.demo / "invoice_csv.py").is_file():
        parser.error("Check the demo directory and the absolute trial path.")
    sys.path[:0] = [str(Path(__file__).resolve().parent), str(args.demo.resolve())]
    from invoice_client import Stop
    from report_jobs.jobs import Conflict

    try:
        exercise(args)
    except (OSError, ValueError, RuntimeError, sqlite3.Error, Stop, Conflict):
        raise SystemExit("Stop. Check the original files and account. Do not resubmit.") from None


def exercise(args):
    from invoice_approval import InvoiceReports, SCHEMA, record_approval
    from invoice_client import Stop, march_csv
    from invoice_csv import INVOICES
    from report_jobs.jobs import Jobs

    def login():
        return 7  # Simulated sign-in for this sample only.

    os.umask(0o077)
    app_db, queue = args.folder / "app.sqlite", args.folder / "jobs.sqlite"
    if args.step == "start":
        args.folder.mkdir(mode=0o700)
        Jobs(queue).init()
        with closing(sqlite3.connect(app_db)) as db, db:
            db.execute(SCHEMA)
            record_approval(db, login(), "march", INVOICES,
                            {"invoices": [50, 75, 100], "payment": 125})

    reports = InvoiceReports(app_db, queue)
    app = FastAPI()
    reports.mount(app, login)
    with TestClient(app) as api:
        if args.step == "start":
            replies = []

            def drop_reply(method, url, **kwargs):
                replies.append(api.request(method, url, **kwargs).status_code)
                raise TimeoutError

            try:
                march_csv(drop_reply, login, args.folder, submit=True)
            except Stop:
                if replies != [202]:
                    raise
                print("No confirmed reply. Keep the folder and use check only.")
                return
            raise RuntimeError

        state = march_csv(api.request, login, args.folder)
        if args.step == "finish" and state == "pending":
            reports.finish(login(), "march")
            print("Worker finished. Use check to retrieve the result.")
        else:
            print(state)


if __name__ == "__main__":
    main()
