"""Run a dedicated report worker on macOS or Linux until SIGINT or SIGTERM."""

import logging
import os
import select
import signal
import sys
from contextlib import contextmanager


@contextmanager
def _stop_on_signal():
    reader, writer = os.pipe()
    previous = {}

    def stop(*_):
        # Leave the pipe readable. A signal during work also ends the next wait.
        try:
            os.write(writer, b"x")
        except BlockingIOError:
            pass  # Already full.

    def wait(seconds):
        return bool(select.select([reader], [], [], seconds)[0])

    try:
        os.set_blocking(writer, False)
        for sig in (signal.SIGINT, signal.SIGTERM):
            previous[sig] = signal.signal(sig, stop)
        yield wait
    finally:
        for sig, handler in previous.items():
            signal.signal(sig, handler)
        os.close(writer)
        os.close(reader)


def _poll(work, retryable, wait):
    delay = 0
    failed = False
    while not wait(delay):
        try:
            saved = work()
        except retryable:
            if not failed:
                print(
                    "Database operation failed. Check access and saved receipts. Retrying.",
                    file=sys.stderr, flush=True,
                )
            failed = True
        else:
            failed = False
            if saved:
                delay = 0
                continue
        delay = min(30, max(1, 2 * delay))


def main():
    args = sys.argv[1:]
    if args in (["--help"], ["-h"]):
        print(__doc__)
        print("Set REPORT_DSN privately. Run python -EB -m postgres_reports.service")
        return
    if args or os.name != "posix":
        raise SystemExit("Run without arguments on macOS or Linux. See --help.")
    database = os.environ.get("REPORT_DSN", "")
    if not database.strip():
        raise SystemExit("Set REPORT_DSN to the same database as the app.")

    try:
        with _stop_on_signal() as wait:
            from psycopg import OperationalError

            from .worker import work_one

            print("Report worker polling.", file=sys.stderr, flush=True)
            _poll(lambda: work_one(database), OperationalError, wait)
    except Exception:
        # Exceptions can contain connection details, payloads or SQL.
        raise SystemExit(
            "Report worker stopped. Check dependencies, release, schema and saved receipts."
        ) from None


if __name__ == "__main__":
    # Rollback warnings can include connection details and the server's error.
    driver = logging.getLogger("psycopg")
    driver.addHandler(logging.NullHandler())
    driver.propagate = False
    main()
