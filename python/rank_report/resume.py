"""Optional single-user worker. Run from a fresh private copy of this example."""

import argparse
import hashlib
import json
import sqlite3
from pathlib import Path

from report_jobs.jobs import Conflict, Jobs, encode


def read_snapshot(path):
    def unique_keys(items):
        obj = dict(items)
        if len(obj) != len(items):
            raise ValueError("Duplicate JSON key in snapshot.")
        return obj

    return json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=unique_keys)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    for name in ("init", "status"):
        commands.add_parser(name)
    for name in ("save", "work"):
        commands.add_parser(name).add_argument("snapshot", type=Path, nargs="?")
    check = commands.add_parser(
        "check", help="Compare a rank file with the saved receipt."
    )
    check.add_argument("snapshot", type=Path)
    args = parser.parse_args()
    jobs = Jobs(Path(__file__).resolve().with_name("rankings.sqlite"))
    owner, key = 1, "metric-trial"
    if args.action == "init":
        jobs.init()
        return

    saved = jobs.read(owner, key)
    if args.action == "save":
        if saved is not None:
            raise SystemExit("Already saved. Use status to read the original report.")
        from report_jobs.calculation import validate

        if args.snapshot is None:
            from compare import example

            batch = example()
        else:
            batch = read_snapshot(args.snapshot)
        validate(batch)
        saved = jobs.submit(owner, key, batch)
    elif args.action == "check":
        if saved is None:
            raise SystemExit("No saved receipt. Check the original queue.")
        if saved["revision"] != jobs.revision:
            raise SystemExit("Calculation changed. Restore the original code.")
        payload = encode(read_snapshot(args.snapshot))
        if hashlib.sha256(payload.encode()).hexdigest() != saved["inputSha256"]:
            raise SystemExit(
                "Snapshot differs from the saved input. Check the original file."
            )
        saved = {**saved, "matchesSnapshot": True}
    elif args.action == "work":
        if saved is None or saved["revision"] != jobs.revision:
            raise SystemExit("Check the original queue, receipt and calculation.")
        if args.snapshot is None:
            jobs.work_request(owner, key)
        else:
            jobs.work_approved(
                owner, key, saved["revision"], read_snapshot(args.snapshot)
            )
        saved = jobs.read(owner, key)
    print(json.dumps(saved or {"state": "absent"}, indent=2))


if __name__ == "__main__":
    try:
        main()
    except Conflict:
        raise SystemExit(
            "Check the original queue, calculation and snapshot."
        ) from None
    except (OSError, ValueError, sqlite3.Error, RecursionError) as error:
        raise SystemExit(str(error)) from None
