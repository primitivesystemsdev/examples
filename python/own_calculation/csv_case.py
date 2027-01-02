"""Turn the built-in 200-row report.csv into a new case.json for trial.py.

Use CPython 3.11+ on macOS or Linux. Run this once from your private folder.

    python3 -ISB csv_case.py report.csv

After a trial has started, do not run this again. Only check the trial.

    python3 -ISB trial.py check large_totals.py case.json totals-trial
"""

import json
import os
import stat
import sys

# The browser, local demo and hosted trial all produce these same bytes.
# A match identifies the sample. It cannot prove that a hosted run happened.
SAMPLE = ("id,total\n" + "".join(f"{i},{i * 10}\n" for i in range(1, 201))).encode()

# Worked out by hand, not by calculate. The 100 totals from 1010 to 2000
# average 1505, so they sum to 150500. The total of exactly 1000 is excluded.
EXPECTED = {"count": 100, "total": 150500}


def read_sample(name):
    # Refuse a symlink, and do not block if the name is a FIFO.
    info = os.lstat(name)
    if not stat.S_ISREG(info.st_mode) or info.st_size != len(SAMPLE):
        raise ValueError
    fd = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with open(fd, "rb") as source:
        if not stat.S_ISREG(os.fstat(fd).st_mode):
            raise ValueError
        data = source.read(len(SAMPLE) + 1)
    if data != SAMPLE:
        raise ValueError
    return data


def main():
    args = sys.argv[1:]
    if len(args) != 1 or args[0].startswith("-") or "/" in args[0]:
        raise SystemExit("Use python3 -ISB csv_case.py report.csv with no path or other arguments.")
    if os.path.lexists("totals-trial"):
        raise SystemExit("Keep the original files. Use trial.py check to read the saved answer.")
    try:
        folder = os.stat(".")
        if folder.st_uid != os.geteuid() or folder.st_mode & 0o022:
            raise SystemExit("Use a folder that you own and no one else can write to.")
        data = read_sample(args[0])
    except (OSError, ValueError):
        raise SystemExit("Could not verify the original 200-row sample CSV. Nothing was written.") from None

    totals = [int(row.split(b",")[1]) for row in data.splitlines()[1:]]
    case = json.dumps({"input": {"totals": totals}, "expected": EXPECTED}).encode()
    try:
        # Exclusive creation also refuses symlinks and partial files from earlier attempts.
        fd = os.open("case.json", os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    except FileExistsError:
        raise SystemExit("case.json already exists and may be incomplete. It was not changed. "
                         "If a trial has started, use trial.py check.") from None
    except OSError:
        raise SystemExit("Could not create case.json.") from None
    try:
        # The closing brace is the last byte, so trial.py cannot parse a truncated case.
        with open(fd, "wb") as output:
            output.write(case)
            output.flush()
            os.fsync(fd)
    except (OSError, KeyboardInterrupt):
        raise SystemExit("case.json may be incomplete. Do not use it. "
                         "Start again in a new private folder.") from None
    print("Created case.json from the sample CSV. This does not prove a hosted run.")


if __name__ == "__main__":
    main()
