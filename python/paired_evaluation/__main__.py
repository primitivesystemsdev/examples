"""One offline comparison per private folder. Run one worker at a time."""

import argparse
import hashlib
import json
import sqlite3
from pathlib import Path

from .calculation import DRAWS, SAMPLE, validate

try:
    from .jobs import Conflict, Jobs, encode
except ModuleNotFoundError as error:
    if error.name != f"{__package__}.jobs":
        raise
    raise SystemExit("Start in the private copy with jobs.py. See the README.") from None

ROOT = Path(__file__).resolve().parents[1]
COUNTS = ROOT / "approved-counts.json"
DATABASE = ROOT / "speakers.sqlite"
OWNER, KEY = 1, "paired-wer"
LIMIT = 65_536


def read_counts(path):
    if not path.is_file():
        raise ValueError("Check the original counts file.")
    with path.open("rb") as source:
        data = source.read(LIMIT + 1)
    if len(data) > LIMIT:
        raise ValueError("Use a counts file of at most 64 KiB.")
    try:
        rows = json.loads(data.decode("utf-8"))
    except (ValueError, RecursionError):
        raise ValueError("Expected a UTF-8 JSON array of speaker counts.") from None
    return validate(rows)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    submit = commands.add_parser("submit", help="Save counts once. Default to four speakers.")
    submit.add_argument("--counts", type=Path, help="JSON array of synthetic speaker rows")
    commands.add_parser("confirm", help="Check counts, calculation and saved state.")
    commands.add_parser("run", help="Finish this comparison if still pending.")
    commands.add_parser("result", help="Print the saved result as JSON.")
    args = parser.parse_args()

    jobs = Jobs(DATABASE)
    if args.action == "submit":
        if any(ROOT.glob("speakers.sqlite*")):
            raise FileExistsError
        rows = read_counts(args.counts) if args.counts else SAMPLE
        # Keep the approved input independent of the queue and notebook.
        with COUNTS.open("x", encoding="utf-8") as record:
            json.dump(rows, record, separators=(",", ":"))
        jobs.init()
        receipt = jobs.submit(OWNER, KEY, {"rows": rows})
    else:
        rows = read_counts(COUNTS)
        batch = {"rows": rows}
        if args.action == "run":
            saved = jobs.work_approved(OWNER, KEY, jobs.revision, batch)
            print("Saved the result." if saved else "Result already saved.")
            return

        receipt = jobs.read(OWNER, KEY)
        digest = hashlib.sha256(encode(batch).encode()).hexdigest()
        if (receipt is None or receipt["revision"] != jobs.revision
                or receipt["inputSha256"] != digest):
            raise Conflict
        if args.action == "result":
            if receipt["state"] != "succeeded":
                raise SystemExit("Still pending. Check for an active worker before running.")
            print(json.dumps(receipt["result"]))
            return

    words, baseline, candidate = map(sum, zip(*rows))
    print(f"{receipt['state']} | {len(rows):,} speakers | "
          f"pooled WER {baseline / words:.2%} -> {candidate / words:.2%} | "
          f"{DRAWS:,} draws ({DRAWS * len(rows):,} speaker picks)")


if __name__ == "__main__":
    try:
        main()
    except FileExistsError:
        raise SystemExit("Keep the existing trial. Use confirm to check it.") from None
    except Conflict:
        raise SystemExit("No match. Check the original counts, queue and calculation.") from None
    except ValueError as error:
        raise SystemExit(str(error)) from None
    except (sqlite3.Error, OSError, RuntimeError):
        raise SystemExit(
            "Check the original folder, disk and release. Do not resubmit."
        ) from None
