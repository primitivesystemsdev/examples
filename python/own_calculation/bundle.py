"""Build python-calculation-trial.zip from local sources without importing them."""

import argparse
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import stat
import sys
from zipfile import ZIP_STORED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
FOLDER = "python-calculation-trial/"
# Keep this order and the trailing NUL after each file in sync with trial.py.
FROZEN = ("__init__.py", "jobs.py", "routes.py", "test_jobs.py")
HELPER_SHA256 = "65749b1d2375e54481cc45536e4886f6c6f309ecdc96db3caa76b884193d8299"
SOURCES = {
    "LICENSE": "LICENSE",
    "README.md": "own_calculation/ZIP.md",
    "trial.py": "own_calculation/trial.py",
    "score.py": "rank_report/score.py",
    "ranks.json": "own_calculation/ranks.json",
    "cartons.py": "own_calculation/cartons.py",
    "cartons.json": "own_calculation/cartons.json",
    "report_jobs/LICENSE": "LICENSE",
    **{
        "report_jobs/" + name: "first_worker/app_jobs/" + name
        for name in (*FROZEN, "__main__.py", "calculation.py", "README.md")
    },
}
CSV_FOLDER = "csv-calculation-trial/"
CSV_SOURCES = {
    **{
        name: source
        for name, source in SOURCES.items()
        if name in ("LICENSE", "trial.py") or name.startswith("report_jobs/")
    },
    "README.md": "own_calculation/CSV-DEMO.md",
    "csv_case.py": "own_calculation/csv_case.py",
    "large_totals.py": "own_calculation/large_totals.py",
    "free_export.py": "free_export.py",
}


def build(root=ROOT, *, csv=False):
    folder, sources = (CSV_FOLDER, CSV_SOURCES) if csv else (FOLDER, SOURCES)
    files = {}
    for name, source in sources.items():
        path = root / source
        if path.resolve(strict=True) != path or not path.is_file():
            raise OSError(f"Expected a regular file at {source}")
        files[name] = path.read_bytes()
    helper = b"".join(files["report_jobs/" + name] + b"\0" for name in FROZEN)
    if sha256(helper).hexdigest() != HELPER_SHA256:
        raise ValueError("The trial requires the original 0.0.15 report_jobs files.")

    buffer = BytesIO()
    with ZipFile(buffer, "w", ZIP_STORED) as archive:
        for name, data in sorted(files.items()):
            info = ZipInfo(folder + name, (1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = (stat.S_IFREG | 0o644) << 16
            archive.writestr(info, data)
    return buffer.getvalue()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, metavar="OUTPUT.zip")
    parser.add_argument("--csv", action="store_true", help="build the CSV trial instead")
    args = parser.parse_args()
    path = args.output
    try:
        data = build(csv=args.csv)
        output = path.open("xb")
    except (OSError, ValueError) as exc:
        sys.exit(f"No ZIP created. {exc}")
    try:
        with output:
            output.write(data)
    except OSError as exc:
        sys.exit(f"Incomplete ZIP at {path}. {exc}")
    print(sha256(data).hexdigest())


if __name__ == "__main__":
    main()
