"""Pack the two fixed synthetic CSVs in memory using Python's standard library."""
import csv
from hashlib import sha256
from io import BytesIO, StringIO
import json
import sys
from zipfile import ZipFile, ZipInfo


def pack(csvs):
    output = BytesIO()
    manifest = []
    with ZipFile(output, "w") as archive:
        for month, text in zip(("2026-10", "2026-11"), csvs, strict=True):
            name = f"posts-{month}.csv"
            data = text.encode("utf-8")
            rows = list(csv.DictReader(StringIO(text, newline="")))
            if len(rows) != 1001 or any(row["month"] != month for row in rows):
                raise ValueError("Incomplete monthly export")
            manifest.append(dict(file=name, rows=len(rows), bytes=len(data), sha256=sha256(data).hexdigest()))
            # Fixed times and stored entries keep repeats byte-identical.
            archive.writestr(ZipInfo(name), data)
        archive.writestr(ZipInfo("manifest.json"), json.dumps(manifest, indent=2) + "\n")
    return output.getvalue()


if __name__ == "__main__":
    sys.stdout.buffer.write(pack(json.load(sys.stdin)))
