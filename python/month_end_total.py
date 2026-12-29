"""Total one finished starter export without running a job.

Keep this file beside the trusted save-csv.mjs and first-export.sqlite.
Usage: python3 -I month_end_total.py ID YYYY-MM EXPECTED_CENTS
"""
import re
import subprocess
import sys
from pathlib import Path

ACCOUNT = "alice"
HEADER = b"account,month,row,total_cents"
ROWS = 100_000  # The unedited starter emits rows 0 to 99999 in order.
CENTS = re.compile(rb"0|[1-9][0-9]{0,14}")
TIMEOUT_SECONDS = 30


def read_export(export_id, month):
    # Read-only. The helper validates the arguments, saved month and SHA-256.
    # Its error messages go straight to stderr.
    return subprocess.run(
        ["node", "save-csv.mjs", "--stdout", export_id, month],
        cwd=Path(__file__).resolve().parent,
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
    if len(sys.argv) != 4 or not re.fullmatch(r"0|[1-9][0-9]{0,19}", sys.argv[3]):
        sys.exit("Usage: python3 -I month_end_total.py ID YYYY-MM EXPECTED_CENTS")
    export_id, month, expected = sys.argv[1:]
    try:
        total = total_cents(read_export(export_id, month), month)
    except (OSError, subprocess.SubprocessError):
        sys.exit("No total. Check the original export and the worker status.")
    except ValueError as error:
        sys.exit(f"No total. {error}")
    if total != int(expected):
        sys.exit("No match. The export total differs from the expected cents.")
    print(f"rows={ROWS} total_cents={total}")


if __name__ == "__main__":
    main()
