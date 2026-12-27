from contextlib import closing
import hashlib
import json
import os
from pathlib import Path
import shutil
import sqlite3
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

# Only the public first-export sample may enter the dashboard.
DIGEST = "0521686ea4ff8ff6890666933705c377ba11b5cbc4a9bc39f91a015d6b43b10e"
SIZE = 2_377_880


def snapshot(database, data):
    target = data / "report.zip"
    if not database.is_file() or database.is_symlink():
        raise ValueError("Use the original first-export.sqlite file.")
    if any(p.name == "report" or p.name.startswith("report.zip") for p in data.iterdir()):
        raise ValueError("Keep the existing report or loader. Choose a fresh data folder.")

    # Hold one read snapshot across the receipt check and both reads of the CSV.
    uri = database.resolve(strict=True).as_uri() + "?mode=ro"
    with closing(sqlite3.connect(uri, uri=True)) as db:
        db.execute("BEGIN")
        row = db.execute(
            """SELECT rowid, id, month, bytes, sha256 FROM exports
               WHERE id = 'november' AND month = '2026-11' AND rows = 100000
               AND bytes = ? AND sha256 = ? AND typeof(csv) = 'text'""",
            (SIZE, DIGEST),
        ).fetchone()
        if not row:
            raise ValueError("No completed November sample. Check its status in the original queue.")
        rowid, job, month, size, digest = row
        receipt = dict(id=job, month=month, status="succeeded", bytes=size, sha256=digest)
        metadata = json.dumps(receipt, separators=(",", ":"))
        with db.blobopen("exports", "csv", rowid, readonly=True) as csv:
            if len(csv) != size:
                raise ValueError("The stored CSV length differs from the receipt.")
            check = hashlib.sha256()
            while chunk := csv.read(65536):
                check.update(chunk)
            if check.hexdigest() != digest:
                raise ValueError("The stored CSV differs from the receipt.")

            # Verify before writing anything under the site's source root.
            csv.seek(0)
            with TemporaryDirectory(dir=data) as folder:
                staged = Path(folder) / "report.zip"
                with ZipFile(staged, "x") as archive:
                    member = ZipInfo("sales.csv")
                    member.compress_type = ZIP_DEFLATED
                    with archive.open(member, "w") as output:
                        shutil.copyfileobj(csv, output, length=65536)
                    archive.writestr(ZipInfo("receipt.json"), metadata)
                os.link(staged, target)  # Never replace a file from a competing build.
    return target


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit("Usage: python3 snapshot.py FIRST_EXPORT_SQLITE DATA_DIRECTORY")
    try:
        print(snapshot(Path(sys.argv[1]), Path(sys.argv[2])))
    except (OSError, sqlite3.Error, ValueError) as error:
        sys.exit(f"Cannot package the report: {error}")
