"""Total one finished starter export without running a job.

Keep this file beside the trusted save-csv.mjs. By default the database
is beside them too. Use --export-dir to read a separate original folder.
"""
import argparse
import re
import subprocess
import sys
from pathlib import Path

ACCOUNT = "alice"
HEADER = b"account,month,row,total_cents"
ROWS = 100_000  # The unedited starter emits rows 0 to 99999 in order.
CENTS = re.compile(rb"0|[1-9][0-9]{0,14}")
TIMEOUT_SECONDS = 30


def read_export(export_id, month, export_dir=None):
    # Read-only. The helper validates the arguments, saved month and SHA-256.
    # Its error messages go straight to stderr.
    helper = Path(__file__).resolve().with_name("save-csv.mjs")
    return subprocess.run(
        ["node", str(helper), "--stdout", export_id, month],
        cwd=export_dir if export_dir is not None else helper.parent,
        stdin=subprocess.DEVNULL,
        stdout=subprocess.PIPE,
        timeout=TIMEOUT_SECONDS,
        check=True,
    ).stdout


def total_cents(data, month):
    lines = data.split(b"\n")
    if lines[0] != HEADER:
        raise ValueError("unexpected header")
    if len(lines) != ROWS + 2 or lines[-1]:
        raise ValueError(f"expected exactly {ROWS} complete rows")
    total = 0
    for row, line in enumerate(lines[1:-1]):
        # The exact prefix rejects other accounts, months and repeated rows.
        prefix = f"{ACCOUNT},{month},{row},".encode()
        cents = line[len(prefix):]
        if not line.startswith(prefix) or not CENTS.fullmatch(cents):
            raise ValueError(f"unexpected data at row {row}")
        total += int(cents)
    return total


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--export-dir", type=Path, help="Absolute path to the original first-export folder")
    parser.add_argument("export_id", metavar="ID")
    parser.add_argument("month", metavar="YYYY-MM")
    parser.add_argument("expected", metavar="EXPECTED_CENTS")
    args = parser.parse_args()
    if args.export_dir is not None and not args.export_dir.is_absolute():
        parser.error("--export-dir must be an absolute path")
    if not re.fullmatch(r"0|[1-9][0-9]{0,19}", args.expected):
        parser.error("Expected whole nonnegative cents")
    try:
        total = total_cents(read_export(args.export_id, args.month, args.export_dir), args.month)
    except (OSError, subprocess.SubprocessError):
        sys.exit("No total. Check the original export and the worker status.")
    except ValueError as error:
        sys.exit(f"No total. {error}")
    if total != int(args.expected):
        sys.exit("No match. The export total differs from the expected cents.")
    print(f"rows={ROWS} total_cents={total}")


if __name__ == "__main__":
    main()
