"""Build and expire daily CSV exports on macOS or Linux until SIGINT or SIGTERM."""

import logging
import os
import sys

from ..service import _poll, _stop_on_signal


def _serve(database, expire_one, work_one, retryable, wait):
    def run_both():
        progress = False
        failure = None
        for operation in (expire_one, work_one):
            if wait(0):
                break
            try:
                if operation(database) not in (False, "idle"):
                    progress = True
            except retryable as error:
                failure = error  # Still give the other operation its turn.
        if failure is not None:
            raise failure  # Back off even if the other operation made progress.
        return progress

    _poll(run_both, retryable, wait)


def main():
    args = sys.argv[1:]
    if args in (["--help"], ["-h"]):
        print(__doc__)
        print("Set REPORT_DSN privately. Run python -EB -m postgres_reports.readings.service")
        return
    if args or os.name != "posix":
        raise SystemExit("Run without arguments on macOS or Linux. See --help.")
    database = os.environ.get("REPORT_DSN", "")
    if not database.strip():
        raise SystemExit("Set REPORT_DSN to the same database as the app.")

    try:
        with _stop_on_signal() as wait:
            from psycopg import OperationalError

            from .worker import expire_one, work_one

            print("Readings worker polling.", file=sys.stderr, flush=True)
            _serve(database, expire_one, work_one, OperationalError, wait)
    except Exception:
        # Exceptions can contain connection details, row values or SQL.
        raise SystemExit(
            "Readings worker stopped. Check dependencies, release, schema and saved receipts."
        ) from None


if __name__ == "__main__":
    # Rollback warnings can include connection details and the server's error.
    driver = logging.getLogger("psycopg")
    driver.addHandler(logging.NullHandler())
    driver.propagate = False
    main()
