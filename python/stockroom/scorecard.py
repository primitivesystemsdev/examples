"""Run as python3 -EBS -m backtest in the generated private folder."""

import argparse
import hashlib
import json
import sqlite3
from dataclasses import dataclass
from pathlib import Path

try:
    from .jobs import Conflict, Jobs, check_source, encode
except (ImportError, OSError):
    raise SystemExit("Use the original worker and calculation in the generated folder.") from None

OWNER = 1  # One private local operator.


@dataclass(frozen=True)
class Period:
    day: str
    batch: dict
    sales: int
    state: str
    target: int | None


def periods(jobs):
    with Path("history.json").open("rb") as file:
        raw = file.read(65537)
    # Mode rw lets SQLite recover an interrupted write without creating a missing DB.
    with jobs.connect() as db:
        saved = db.execute("SELECT history, revision FROM review").fetchall()
    if len(raw) > 65536 or saved != [(hashlib.sha256(raw).hexdigest(), jobs.revision)]:
        raise ValueError

    check_source()
    data = json.loads(raw)
    horizon = data["horizon"]
    dates, sales = zip(*data["weeks"])
    # Align disjoint test periods with the last complete week. Use at least
    # four earlier weeks for training and never pass the outcome to the model.
    first = 4 + (len(sales) - 4) % horizon
    for i in range(first, len(sales), horizon):
        batch = dict(history=list(sales[:i]), horizon=horizon, trials=5000, seed=7)
        state, target = read(jobs, dates[i], batch)
        yield Period(dates[i], batch, sum(sales[i:i + horizon]), state, target)


def read(jobs, day, batch):
    receipt = jobs.read(OWNER, day)
    if receipt is None:
        return "unapproved", None
    if (receipt["revision"] != jobs.revision or
            receipt["inputSha256"] != hashlib.sha256(encode(batch).encode()).hexdigest()):
        raise ValueError
    if receipt["state"] == "pending":
        return "pending", None
    result = receipt["result"]
    target = result["p90"]
    if (result["horizon"] != batch["horizon"] or result["trials"] != batch["trials"]
            or type(target) is not int or not 0 <= target <= batch["horizon"] * 1_000_000):
        raise ValueError
    return "saved", target


def report(rows, reserve):
    saved = [row for row in rows if row.state == "saved"]
    pending = sum(row.state == "pending" for row in rows)
    print(f"Saved {len(saved)}/{len(rows)}. Pending {pending}. "
          f"Unapproved {len(rows) - pending - len(saved)}.")
    if saved:
        weeks = rows[0].batch["horizon"]
        print(f"Comparing {weeks}-week periods with {reserve} extra units each.")
        print("Start            P90     Sales     Short")
        for row in saved:
            short = max(0, row.sales - row.target - reserve)
            print(f"{row.day} {row.target:9} {row.sales:9} {short:9}")
    if len(saved) == len(rows):
        covered = sum(row.sales <= row.target + reserve for row in saved)
        print(f"Covered {covered}/{len(rows)} periods.")


def run(args):
    if Path.cwd() != Path(__file__).resolve().parents[1]:
        raise ValueError
    jobs = Jobs(Path.cwd() / "results.sqlite")
    rows = list(periods(jobs))
    if args.action == "approve":
        for row in rows:
            if row.state == "unapproved":
                jobs.submit(OWNER, row.day, row.batch)
        print(f"Confirmed {len(rows)} requests. Check status for progress.")
    elif args.action == "work":
        if any(row.state == "unapproved" for row in rows):
            raise SystemExit("Approval incomplete. Check status and review the original inputs.")
        pending = [row.day for row in rows if row.state == "pending"]
        completed = 0
        for day in pending[:args.limit]:
            if not jobs.work_request(OWNER, day):
                raise ValueError
            completed += 1
            print(f"Saved {day}.", flush=True)
        if pending:
            print(f"Saved {completed} of {len(pending)} pending periods.")
        else:
            print("No pending periods.")
    else:
        report(rows, args.reserve)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_subparsers(dest="action", required=True)
    actions.add_parser("approve", help="Queue all reviewed periods")
    worker = actions.add_parser("work", help="Finish approved periods")
    worker.add_argument("--limit", type=int, help="Stop after this many new results")
    status = actions.add_parser("status", help="Read results without running a forecast")
    status.add_argument("--reserve", type=int, default=0, help="Extra units per period")
    status.add_argument("--interactive", action="store_true", help="Refresh or try a new reserve")
    args = parser.parse_args()
    if args.action == "work" and args.limit is not None and args.limit < 1:
        parser.error("Use a positive limit.")
    if args.action == "status" and not 0 <= args.reserve <= 12_000_000:
        parser.error("Use 0–12000000 extra units.")
    try:
        run(args)
        while args.action == "status" and args.interactive:
            try:
                value = input("Extra units, Enter to refresh, or q to quit > ").strip()
            except EOFError:
                return
            if value == "q":
                return
            if value:
                if not (value.isascii() and value.isdigit()
                        and len(value) <= 8 and int(value) <= 12_000_000):
                    print("Use 0–12000000 extra units.")
                    continue
                args.reserve = int(value)
            run(args)
    except (Conflict, KeyError, OSError, RuntimeError, TypeError, ValueError, sqlite3.Error):
        parser.error("Check the original folder, history.json, calculation and queue. "
                     "Restore changed files and check status before continuing.")


if __name__ == "__main__":
    main()
