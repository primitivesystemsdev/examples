"""Build fastapi-cartons.zip from a reviewed checkout without importing the app."""

import argparse
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import stat
from zipfile import ZIP_STORED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
FOLDER = "fastapi-cartons/"
SOURCES = {
    "LICENSE": "LICENSE",
    "README.md": "own_calculation/CARTON-DEMO.md",
    "fastapi_cartons.py": "own_calculation/fastapi_cartons.py",
    "recover_cartons.py": "own_calculation/recover_cartons.py",
    "report_jobs/calculation.py": "own_calculation/cartons.py",
    **{
        "report_jobs/" + name: "first_worker/app_jobs/" + name
        for name in ("__init__.py", "__main__.py", "jobs.py", "routes.py")
    },
}


def build(root=ROOT):
    buffer = BytesIO()
    with ZipFile(buffer, "w", ZIP_STORED) as archive:
        for name, source in sorted(SOURCES.items()):
            path = root / source
            if path.resolve(strict=True) != path.absolute() or not path.is_file():
                raise ValueError(f"Expected a regular file without symlinks at {source}")
            # Preserve the exact calculation bytes used to identify its revision.
            info = ZipInfo(FOLDER + name, (1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = (stat.S_IFREG | 0o644) << 16
            archive.writestr(info, path.read_bytes())
    return buffer.getvalue()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, metavar="OUTPUT.zip")
    path = parser.parse_args().output
    try:
        if path.parent.resolve(strict=True) != path.parent.absolute():
            raise ValueError("Use an output directory without symlinks or '..'.")
        data = build()
        output = path.open("xb")
    except (OSError, RuntimeError, ValueError) as exc:
        raise SystemExit(f"No ZIP created. {exc}") from None
    try:
        with output:
            output.write(data)
    except OSError as exc:
        raise SystemExit(f"Incomplete ZIP at {path}. {exc}") from None
    print(sha256(data).hexdigest())


if __name__ == "__main__":
    main()
