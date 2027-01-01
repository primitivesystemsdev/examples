"""One operator, one private queue, one speaker-time result per saved call."""

import argparse
import json
import re
import sqlite3
from pathlib import Path

from report_jobs.jobs import Conflict, Jobs

OWNER = 1
QUEUE = Path(__file__).resolve().with_name("calls.sqlite")


def call_id(name):
    if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}", name):
        raise ValueError("Use a short, opaque call ID with letters, digits, - or _.")
    return name


def run(args):
    jobs = Jobs(QUEUE)
    if args.action == "init":
        jobs.init()
        return
    if args.action == "save":
        from report_jobs.calculation import read_timings

        ids = [call_id(path.stem) for path in args.files]
        if len(ids) != len(set(ids)):
            raise ValueError("Each recording needs a different filename stem.")
        for key, path in zip(ids, args.files):
            batch = read_timings(path)
            try:
                receipt = jobs.submit(OWNER, key, batch)
            except Conflict:
                raise ValueError(f"{key} already has different timings or code.") from None
            print(json.dumps(receipt, sort_keys=True), flush=True)
        return
    if args.action == "status":
        for key in args.ids:
            receipt = jobs.read(OWNER, call_id(key))
            print(json.dumps(receipt or {"id": key, "state": "absent"}, sort_keys=True))
        return

    if jobs.has_other_pending():
        raise ValueError("Pending work needs its original calculation. Restore it first.")
    completed = 0
    while jobs.work_one():
        completed += 1
        if args.once:
            break
    print(json.dumps({"completed": completed}))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    commands.add_parser("init")
    commands.add_parser("save").add_argument("files", nargs="+", type=Path)
    commands.add_parser("status").add_argument("ids", nargs="+")
    commands.add_parser("work").add_argument("--once", action="store_true")
    try:
        run(parser.parse_args())
    except (ValueError, OSError, sqlite3.Error, RuntimeError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
