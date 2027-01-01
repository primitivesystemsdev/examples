"""One synthetic shop, one local SQLite file, one worker at a time."""

import sqlite3
import sys
from pathlib import Path

from inventory_api import Stopped
from first_worker import local
from first_worker.__main__ import local_receipt

DATABASE = Path("first-worker.sqlite")


def read_forecast():
    revision = local_receipt()["revision"]
    return revision, local.status(DATABASE, revision)


def approve(revision):
    # Use the exact revision shown for confirmation, never a value from chat.
    local.approve(DATABASE, revision)
    return local.status(DATABASE, revision)


def main():
    match sys.argv[1:]:
        case ["prepare"]:
            local.init(DATABASE)  # Refuses to overwrite an existing shop.
        case ["work"]:
            revision, forecast = read_forecast()
            if forecast["state"] == "pending":
                local.work(DATABASE, revision)
        case ["status"]:
            pass
        case _:
            raise SystemExit("Use prepare, status or work.")
    print(read_forecast()[1])


if __name__ == "__main__":
    try:
        main()
    except FileExistsError:
        raise SystemExit("This shop already exists. Check it with forecast.py status.") from None
    except (OSError, sqlite3.Error, Stopped):
        raise SystemExit(
            "Cannot verify this forecast. Check the original directory and receipt. "
            "Do not prepare a new shop to recover it."
        ) from None
