"""Build the local-only fastapi-match.zip from a reviewed examples checkout."""

import argparse
import hashlib
import io
import stat
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FILES = (
    "LICENSE",
    "examples/bring-a-job/replay.mjs",
    "examples/bring-a-job/sample.mjs",
    "examples/check-job-input.mjs",
    "examples/django-match/jobs/calculation.ts",
    "examples/django-match/jobs/payment-match.json",
    "examples/django-match/jobs/payment-match.ts",
    "examples/fastapi-match/compare.py",
    "examples/fastapi-match/test_compare.py",
    "python/first_worker/app_jobs/__init__.py",
    "python/first_worker/app_jobs/calculation.py",
    "python/first_worker/app_jobs/jobs.py",
)


def build(root=ROOT):
    sources = {name: name for name in FILES}
    sources["README.md"] = "examples/fastapi-match/DOWNLOAD.md"
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        for name, source in sorted(sources.items()):
            path = root / source
            if path.resolve(strict=True) != path or not path.is_file():
                raise OSError(f"Expected a regular file in the checkout: {source}")
            info = zipfile.ZipInfo("fastapi-match/" + name, (1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = (stat.S_IFREG | 0o644) << 16
            archive.writestr(info, path.read_bytes())
    return buffer.getvalue()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, metavar="OUTPUT.zip")
    target = parser.parse_args().output
    try:
        data = build()
        output = target.open("xb")
    except OSError as error:
        raise SystemExit(f"No ZIP created: {error}") from None
    try:
        with output:
            output.write(data)
    except OSError as error:
        raise SystemExit(f"Incomplete ZIP at {target}: {error}") from None
    print(hashlib.sha256(data).hexdigest())


if __name__ == "__main__":
    main()
