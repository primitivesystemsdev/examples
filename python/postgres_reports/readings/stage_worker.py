"""Copy the readings worker into a new readings-worker/ directory.

Run from python/ on macOS or Linux with
python -EBS -m postgres_reports.readings.stage_worker
"""

import sys
from pathlib import Path

OUTPUT = "readings-worker"
RAILWAY = "postgres_reports/readings/railway"
PACKAGE_FILES = (
    "postgres_reports/__init__.py",
    "postgres_reports/service.py",
    "postgres_reports/db.py",
    "postgres_reports/readings/__init__.py",
    "postgres_reports/readings/worker.py",
    "postgres_reports/readings/service.py",
)
# Destination to source.
FILES = {name: name for name in PACKAGE_FILES} | {
    "LICENSE": "LICENSE",
    "railway.json": f"{RAILWAY}/railway.json",
    ".python-version": f"{RAILWAY}/.python-version",
    "requirements.txt": f"{RAILWAY}/requirements.txt",
}


def _read(root, name):
    path = root
    for part in Path(name).parts:
        path /= part
        if path.is_symlink():
            raise ValueError(f"Input uses a symlink at {path}")
    if not path.is_file():
        raise ValueError(f"Input is missing or not a regular file at {path}")
    return path.read_bytes()


def stage(root):
    # Read every input before creating anything.
    contents = {target: _read(root, source) for target, source in FILES.items()}
    output = root / OUTPUT
    output.mkdir(mode=0o700)  # Also refuses an existing file or dangling symlink.
    for target, data in contents.items():
        path = output / target
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("xb") as file:
            file.write(data)
    return output


def main():
    args = sys.argv[1:]
    if args in (["--help"], ["-h"]):
        print(__doc__.strip())
        return
    if args:
        raise SystemExit("Run without arguments. See --help.")
    try:
        output = stage(Path.cwd())
    except (OSError, ValueError) as error:
        raise SystemExit(
            f"Staging failed. {error}\nAny existing {OUTPUT}/ was left in place. Check for a partial copy before deploying."
        ) from None
    print(f"Staged {len(FILES)} files in {output}")


if __name__ == "__main__":
    main()
