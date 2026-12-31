"""Copy the readings worker into a new readings-worker/ directory.

Run from python/ on macOS or Linux with
python -EBS -m postgres_reports.readings.stage_worker

Add --render to stage render.yaml instead of railway.json.
Use the new directory as the root of a private repo for Render.
Applying that Blueprint creates one paid worker that starts polling at once.
Get separate approval before applying. This command only copies local files.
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
COMMON = {name: name for name in PACKAGE_FILES} | {
    "LICENSE": "LICENSE",
    ".python-version": f"{RAILWAY}/.python-version",
    "requirements.txt": f"{RAILWAY}/requirements.txt",
}
FILES = COMMON | {"railway.json": f"{RAILWAY}/railway.json"}
RENDER_FILES = COMMON | {"render.yaml": "postgres_reports/readings/render-worker.yaml"}


def _read(root, name):
    path = root
    for part in Path(name).parts:
        path /= part
        if path.is_symlink():
            raise ValueError(f"Input uses a symlink at {path}")
    if not path.is_file():
        raise ValueError(f"Input is missing or not a regular file at {path}")
    return path.read_bytes()


def stage(root, *, render=False):
    files = RENDER_FILES if render else FILES
    # Read every input before creating anything.
    contents = {target: _read(root, source) for target, source in files.items()}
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
    if args not in ([], ["--render"]):
        raise SystemExit("Run without arguments or with --render. See --help.")
    try:
        output = stage(Path.cwd(), render=bool(args))
    except (OSError, ValueError) as error:
        raise SystemExit(
            f"Staging failed. {error}\nAny existing {OUTPUT}/ was left in place. Check for a partial copy before deploying."
        ) from None
    print(f"Staged {len(RENDER_FILES if args else FILES)} files in {output}")


if __name__ == "__main__":
    main()
