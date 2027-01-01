"""Build the source-only November workbook ZIP from a reviewed examples checkout."""
import hashlib
import io
import os
import sys
from pathlib import Path
from zipfile import ZipFile, ZipInfo

NAME = "fastapi-november-xlsx-v1"
ROOT = Path(__file__).resolve().parents[3]

# Review each file for release. Never collect files from a working export.
SOURCES = {
    "LICENSE": "e50040d3e65743d8190ef804b93462ebbc8759d954a616d8d5dc54b27e5f6f7c",
    "python/first_worker/november-xlsx/README.md":
        "994732d5441889587168967965dd64eec9c66745b11ea15059cb6d5888ff9604",
    "examples/first-export/worker.mjs":
        "dcc2b9e1dba0be3d67d2642fd4261ec48cf893a696c3f191788d158c4293bfbc",
    "examples/first-export/save-csv.mjs":
        "9bc6206e99d184aa1b37e648d70579fecb3a55d1b6c10eebd66ca94e250006a5",
    "examples/first-export/check-csv.mjs":
        "801da98c13b89f8f95ac7b64a9048e4e892544f85c3bb664f6ff70e941f39a57",
    "python/month_end_total.py":
        "9b730a5facccdc91633c05a84bb323747a848f9ced5f3ab7ac9fe663255a3bf8",
    "python/save_xlsx.py":
        "f713a697e069c54ccd7eaa767d60ba19471be2510f74314b5656df73a10cda05",
    "python/first_worker/november_xlsx.py":
        "5ed7a45439202aa8900233ce02e07d6aeac1a9424a755fc00d35bdb6f5600d7f",
    "python/first_worker/check_november_xlsx.py":
        "1ba810e62cc4acdca66ff5c7aff17efa4d354cba1928fa6c543ddf4b399c2424",
}


def build():
    output = io.BytesIO()
    with ZipFile(output, "w") as archive:
        for source, digest in SOURCES.items():
            path = ROOT / source
            if path.resolve() != path or not path.is_file() or path.stat().st_size > 65536:
                raise SystemExit(f"Check the original file {source}.")
            data = path.read_bytes()
            if hashlib.sha256(data).hexdigest() != digest:
                raise SystemExit(f"Review changed source before packaging {source}.")
            folder = "first-export/" if path.suffix in (".py", ".mjs") else ""
            entry = ZipInfo(f"{NAME}/{folder}{path.name}", (2026, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100600 << 16
            archive.writestr(entry, data)  # Store unchanged, independent of zlib.
    return output.getvalue()


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Run python3 -ISB build.py NEW_OUTPUT_DIRECTORY")
    os.umask(0o077)
    target = Path(sys.argv[1])
    try:
        data = build()
        target.mkdir(mode=0o700)
        with (target / f"{NAME}.zip").open("xb") as f:
            f.write(data)
        line = f"{hashlib.sha256(data).hexdigest()}  {NAME}.zip\n"
        with (target / "SHA256SUMS").open("xb") as f:
            f.write(line.encode("ascii"))
    except OSError:
        raise SystemExit("Check the checkout and use a fresh output directory.") from None
    print(line, end="")
