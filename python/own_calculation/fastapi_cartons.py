"""Mount the 0.0.15 report_jobs router for the reviewed carton calculation.

Keep this file beside a fresh report_jobs/ in the folder your app starts from.
"""

from hashlib import sha256
import os
from pathlib import Path
import sqlite3
import sys

from pydantic import BaseModel, ConfigDict, Field

from report_jobs import jobs
from report_jobs.routes import reports

# SHA-256 of cartons.py in the reviewed Python trial ZIP.
CARTON_REVISION = "646b4bb9aebf64b4025367dd9daa361e8df16675c0f329ed206cf5d316764a3f"


class Cartons(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    units: int = Field(ge=0, le=1_000_000)
    slots_per_carton: int = Field(ge=1, le=10_000)


def check_package():
    """Refuse another report_jobs or any change to the reviewed calculation."""
    expected = Path(__file__).resolve().parent / "report_jobs" / "calculation.py"
    if jobs.MODEL.resolve() != expected:
        raise RuntimeError(f"Wrong report_jobs selected. Expected {expected.parent}")
    # The worker imports jobs in a new process. Check both that future
    # process's source and the revision this host cached at import.
    if jobs.REVISION != CARTON_REVISION or sha256(expected.read_bytes()).hexdigest() != CARTON_REVISION:
        raise RuntimeError(
            "report_jobs/calculation.py is not the reviewed cartons.py. "
            "Check for the invoice sample or CRLF line endings."
        )


def create_queue(database):
    """Create one new queue, only after the calculation check passes."""
    check_package()
    queue = jobs.Jobs(database)
    if os.name == "posix" and queue.path.parent.stat().st_mode & 0o077:
        raise RuntimeError("Use a private database directory with mode 700.")
    if any(os.path.lexists(f"{queue.path}{suffix}") for suffix in ("-wal", "-shm", "-journal")):
        raise RuntimeError("Existing SQLite files found. Keep the original queue and investigate.")
    queue.init()


def carton_reports(database, current_owner, approved):
    """Return the router. The host supplies the path, sign-in and approval."""
    check_package()
    if not callable(current_owner) or not callable(approved):
        raise TypeError("Supply your app's current_owner and approved functions.")
    return reports(database, current_owner, approved, batch_model=Cartons)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python -m fastapi_cartons /absolute/new/database")
    try:
        create_queue(sys.argv[1])
    except (OSError, RuntimeError, ValueError, sqlite3.Error) as error:
        raise SystemExit(f"Queue setup stopped. {error}") from None
    print("Created the queue.")
