"""Save or verify a private Excel copy of one finished first-worker export."""
import argparse
import hashlib
import io
import json
import os
import stat
import subprocess
import sys
import tempfile
from pathlib import Path

from month_end_total import ACCOUNT, HEADER, ROWS, read_export, total_cents


def write_book(data, month, output):
    from openpyxl import Workbook

    book = Workbook(write_only=True)
    sheet = book.create_sheet("Sales")
    sheet.freeze_panes = "A2"
    sheet.auto_filter.ref = f"A1:D{ROWS + 1}"
    for column, width in zip("ABCD", (16, 14, 12, 16)):
        sheet.column_dimensions[column].width = width
    sheet.append(HEADER.decode().split(","))
    lines = io.BytesIO(data)
    next(lines)  # total_cents already checked the header and every field.
    for row, line in enumerate(lines):
        cents = int(line.rsplit(b",", 1)[1])
        sheet.append([ACCOUNT, month, row, cents])
    book.save(output)


def regular(path):
    if not stat.S_ISREG(path.lstat().st_mode):
        raise ValueError("Expected a regular file.")


def receipt(source, path):
    regular(path)
    with path.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
    return json.dumps({**source, "xlsxSha256": digest}, sort_keys=True) + "\n"


def run(key, month, check):
    if Path.cwd() != Path(__file__).resolve().parent:
        raise ValueError("Run inside the original starter.")
    # The pinned Node helper checks ID, month, byte count and digest before output.
    data = read_export(key, month)
    cents = total_cents(data, month)
    if cents != 49_796_904:
        raise ValueError("Unexpected starter total.")
    source = {
        "id": key, "month": month, "rows": ROWS, "cents": cents,
        "csvSha256": hashlib.sha256(data).hexdigest(),
    }
    folder = Path(f"xlsx-{key}-{month}")
    file, record = folder / "sales.xlsx", folder / "receipt.json"
    if check:
        if not stat.S_ISDIR(folder.lstat().st_mode):
            raise ValueError("Expected the original directory.")
        regular(record)
        if record.stat().st_size > 1024 or record.read_bytes() != receipt(source, file).encode():
            raise ValueError("Workbook or source changed.")
    else:
        if os.path.lexists(folder):
            raise FileExistsError
        with tempfile.TemporaryDirectory(dir=".") as tmp:
            temp = Path(tmp) / "book.xlsx"
            write_book(data, month, temp)
            # Reserve the folder once. The final link appears after both files close.
            folder.mkdir(mode=0o700)
            with record.open("x", encoding="utf-8") as saved:
                saved.write(receipt(source, temp))
            os.link(temp, file)
    print("Verified" if check else "Saved", file, f"rows={ROWS} total_cents={cents}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("id", metavar="ID")
    parser.add_argument("month", metavar="YYYY-MM")
    args = parser.parse_args()
    os.umask(0o077)
    try:
        run(args.id, args.month, args.check)
    except FileExistsError:
        sys.exit("Keep the existing folder. Use --check with the original ID and month.")
    except ImportError:
        sys.exit("Use the Python environment with openpyxl and et-xmlfile installed.")
    except (OSError, ValueError, subprocess.SubprocessError):
        sys.exit("No verified workbook. Keep the original folder and check the source and receipt.")
