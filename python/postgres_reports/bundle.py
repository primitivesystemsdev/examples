"""Build fastapi-postgres-worker.zip from a reviewed checkout. Never overwrite."""

import argparse
import hashlib
import io
import stat
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FOLDER = "fastapi-postgres-worker/"
FILES = (
    "LICENSE",
    "first_worker/__init__.py",
    "first_worker/app_jobs/__init__.py",
    "first_worker/app_jobs/calculation.py",
    "first_worker/app_jobs/jobs.py",
    "first_worker/app_jobs/routes.py",
    "postgres_reports/__init__.py",
    "postgres_reports/db.py",
    "postgres_reports/preview.py",
    "postgres_reports/routes.py",
    "postgres_reports/schema.sql",
    "postgres_reports/service.py",
    "postgres_reports/SERVICE.md",
    "postgres_reports/test_reports.py",
    "postgres_reports/test_service.py",
    "postgres_reports/worker.py",
)


def build():
    sources = {name: name for name in FILES}
    sources["README.md"] = "postgres_reports/DOWNLOAD.md"
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_STORED) as archive:
        for name, source in sorted(sources.items()):
            path = ROOT / source
            if path.resolve(strict=True) != path or not path.is_file():
                raise OSError(f"Expected a regular file inside the example: {source}")
            info = zipfile.ZipInfo(FOLDER + name, (1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = (stat.S_IFREG | 0o644) << 16
            archive.writestr(info, path.read_bytes())
    return buffer.getvalue()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", metavar="OUTPUT.zip", type=Path)
    path = parser.parse_args().output
    try:
        data = build()
        output = path.open("xb")
    except OSError as error:
        raise SystemExit(f"No ZIP created: {error}") from None
    try:
        with output:
            output.write(data)
    except OSError as error:
        raise SystemExit(f"Incomplete ZIP at {path}: {error}") from None
    print(hashlib.sha256(data).hexdigest())


if __name__ == "__main__":
    main()
