"""Build a FastAPI report ZIP from a reviewed checkout. Never overwrite."""

import argparse
import hashlib
import io
import stat
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FOLDER = "fastapi-postgres-worker/"
SHARED = (
    "first_worker/__init__.py",
    "first_worker/app_jobs/__init__.py",
    "first_worker/app_jobs/calculation.py",
    "first_worker/app_jobs/jobs.py",
    "first_worker/app_jobs/routes.py",
    "postgres_reports/__init__.py",
    "postgres_reports/db.py",
    "postgres_reports/routes.py",
    "postgres_reports/schema.sql",
    "postgres_reports/worker.py",
)
FILES = (
    "LICENSE",
    *SHARED,
    "postgres_reports/preview.py",
    "postgres_reports/service.py",
    "postgres_reports/SERVICE.md",
    "postgres_reports/test_reports.py",
    "postgres_reports/test_service.py",
)
FULL_STACK = (
    "postgres_reports/full_stack/__init__.py",
    "postgres_reports/full_stack/adapter.py",
    "postgres_reports/full_stack/approvals.sql",
    "postgres_reports/full_stack/check.py",
    "postgres_reports/full_stack/SavedMarchReport.tsx",
)


def build(*, full_stack=False):
    if full_stack:
        # Keep the template guide's $examples/python path for the app and worker.
        folder = "fastapi-template-reports/"
        sources = {"python/" + name: name for name in SHARED + FULL_STACK}
        sources["LICENSE"] = "LICENSE"
        sources["README.md"] = "postgres_reports/full_stack/DOWNLOAD.md"
    else:
        folder = FOLDER
        sources = {name: name for name in FILES}
        sources["README.md"] = "postgres_reports/DOWNLOAD.md"
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_STORED) as archive:
        for name, source in sorted(sources.items()):
            path = ROOT / source
            if path.resolve(strict=True) != path or not path.is_file():
                raise OSError(f"Expected a regular file inside the example: {source}")
            info = zipfile.ZipInfo(folder + name, (1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = (stat.S_IFREG | 0o644) << 16
            archive.writestr(info, path.read_bytes())
    return buffer.getvalue()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", metavar="OUTPUT.zip", type=Path)
    parser.add_argument("--full-stack", action="store_true",
                        help="Bundle the Full Stack FastAPI Template adapter and dashboard")
    args = parser.parse_args()
    path = args.output
    try:
        data = build(full_stack=args.full_stack)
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
