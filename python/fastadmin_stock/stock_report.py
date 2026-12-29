"""One synthetic stock report, shared by the demo widget and a local worker."""

import json
import os
import sys
from pathlib import Path

from first_worker import local
from inventory_api import Stopped


def paths():
    directory = Path(os.environ.get("FASTADMIN_STOCK_DIR", ""))
    if not directory.is_absolute() or not directory.is_dir():
        raise ValueError("Set FASTADMIN_STOCK_DIR to the absolute path of your private demo.")
    return directory / "stock.sqlite", directory / "stock.revision"


def display(row):
    return {"state": row["state"], "units": row["stock"], **row.get("result", {})}


def forecast():
    """Run Action approves the first request. Refresh checks the same revision."""
    database, revision_file = paths()
    revision = revision_file.read_text().strip()
    row = local.status(database, revision)
    if row["state"] == "ready":
        row = local.approve(database, revision)
    return display(row)


def main(args):
    if args not in (["prepare"], ["status"], ["work"]):
        raise SystemExit("Choose prepare, status or work.")
    database, revision_file = paths()
    if args == ["prepare"]:
        if database.exists() or revision_file.exists():
            raise SystemExit("Use status to check the existing report.")
        with revision_file.open("x") as output:
            output.write(local.init(database))
    revision = revision_file.read_text().strip()
    row = local.status(database, revision)
    if args == ["work"]:
        if row["state"] != "pending":
            raise SystemExit("Expected a pending report.")
        local.work(database, revision)
        row = local.status(database, revision)
    print(json.dumps(display(row)))


if __name__ == "__main__":
    try:
        main(sys.argv[1:])
    except (OSError, ValueError, Stopped) as error:
        raise SystemExit(str(error)) from None
