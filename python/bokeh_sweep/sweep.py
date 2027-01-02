"""Save and complete independent simulations in one private local queue."""

import argparse
import hashlib
import sqlite3
from pathlib import Path

from report_jobs.jobs import Conflict, Jobs, encode

QUEUE = Path(__file__).resolve().with_name("sweep.sqlite")
OWNER = 1  # Synthetic. Everyone who can reach this demo shares the same view.
DAMPING = {"0.20": 20, "0.30": 30}
DRIVES = range(0, 41, 2)


def requests(damping):
    for drive in DRIVES:
        yield f"duffing-{damping}-{drive}", {"damping": DAMPING[damping], "drive": drive}


def inspect_sweep(jobs, damping):
    """Check every saved input before displaying a plot or doing any work."""
    missing, pending = [], []
    points = {"amplitude": [], "position": []}
    for key, batch in requests(damping):
        receipt = jobs.read(OWNER, key)
        if receipt is None:
            missing.append((key, batch))
            continue
        digest = hashlib.sha256(encode(batch).encode()).hexdigest()
        if receipt["revision"] != jobs.revision or receipt["inputSha256"] != digest:
            raise Conflict
        if receipt["state"] == "pending":
            pending.append((key, batch))
        else:
            values = receipt["result"]["positions"]
            points["amplitude"].extend([batch["drive"] / 100] * len(values))
            points["position"].extend(values)
    return missing, pending, points


def save(jobs, damping):
    missing, _, _ = inspect_sweep(jobs, damping)
    for key, batch in missing:
        jobs.submit(OWNER, key, batch)


def work(jobs, damping, once=False):
    missing, pending, _ = inspect_sweep(jobs, damping)
    if missing:
        raise ValueError("Incomplete sweep. Check the saved inputs before continuing.")
    completed = 0
    for key, batch in pending:
        if jobs.work_approved(OWNER, key, jobs.revision, batch):
            completed += 1
            if once:
                break
    return completed


def status(missing, pending):
    done = len(DRIVES) - len(missing) - len(pending)
    return f"{done} complete, {len(pending)} pending, {len(missing)} unsaved"


def init_queue(path):
    for suffix in ("-journal", "-wal", "-shm"):
        sidecar = path.with_name(path.name + suffix)
        try:
            sidecar.lstat()
        except FileNotFoundError:
            continue
        raise FileExistsError(f"Found {sidecar.name}. Check the original queue first.")
    Jobs(path).init()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    commands.add_parser("init")
    for action in ("status", "work"):
        sub = commands.add_parser(action)
        sub.add_argument("damping", choices=DAMPING)
        if action == "work":
            sub.add_argument("--once", action="store_true")
    args = parser.parse_args()
    if args.action == "init":
        init_queue(QUEUE)
        return
    jobs = Jobs(QUEUE)
    if args.action == "work":
        print("Computed", work(jobs, args.damping, args.once))
    missing, pending, _ = inspect_sweep(jobs, args.damping)
    print(args.damping, status(missing, pending))


if __name__ == "__main__":
    try:
        main()
    except Conflict:
        raise SystemExit("Input or calculation mismatch. Check the original files.") from None
    except (OSError, RuntimeError, ValueError, sqlite3.Error) as error:
        raise SystemExit(str(error)) from None
