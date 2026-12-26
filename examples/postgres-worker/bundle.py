"""Build or verify postgres-worker.zip from a reviewed Git commit or tree.

Run at the examples repository root with the full object ID and a ZIP path.
Use --verify to compare an existing download instead of creating a new file.
Only reads local Git objects. Never runs the worker, installs packages or connects to a database.
"""

import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import re
import stat
import subprocess
import tempfile
import zipfile

SERVER = (
    "README.md", "demo-orders.sql", "demo.mjs", "input.d.mts", "input.mjs",
    "queue.d.mts", "queue.mjs",
    "report.mts", "route.d.mts", "route.md", "route.mjs", "route.test.mjs", "schema.sql",
)
SOURCES = {
    "LICENSE": "LICENSE",
    "examples/check-job-input.mjs": "check-job-input.mjs",
    **{f"examples/postgres-worker/{name}": f"server/{name}" for name in SERVER},
}
PACKAGE = {
    "name": "primitive-postgres-worker",
    "private": True,
    "engines": {"node": ">=24.24.0 <25 || >=26.15.1 <27"},
    "dependencies": {"pg": "8.23.1"},
}


def git(*args):
    return subprocess.check_output(
        ["git", "--no-replace-objects", *args],
        env={**os.environ, "GIT_NO_LAZY_FETCH": "1", "GIT_ALLOW_PROTOCOL": ""},
    )


def build(revision):
    if not re.fullmatch(r"[0-9a-f]{40}([0-9a-f]{24})?", revision):
        raise ValueError("Provide a full Git commit or tree ID")
    files = {"package.json": (json.dumps(PACKAGE, indent=2) + "\n").encode()}
    entries = git("ls-tree", "-rz", "--full-tree", revision, "--", *SOURCES)
    for entry in entries.split(b"\0")[:-1]:
        metadata, source = entry.decode().split("\t", 1)
        mode, kind, oid = metadata.split()
        if source not in SOURCES or (mode, kind) != ("100644", "blob"):
            raise ValueError(f"Expected an ordinary source file: {source}")
        files[SOURCES[source]] = git("cat-file", "blob", oid)
    if len(files) != len(SOURCES) + 1:
        raise ValueError("Missing a required file in the requested tree")

    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_STORED) as archive:
        for name, data in sorted(files.items()):
            info = zipfile.ZipInfo("postgres-worker/" + name, (1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = (stat.S_IFREG | 0o644) << 16
            archive.writestr(info, data)
    return buffer.getvalue()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("revision")
    parser.add_argument("archive", type=Path)
    parser.add_argument("--verify", action="store_true", help="Compare an existing ZIP byte for byte")
    args = parser.parse_args()
    path = args.archive
    try:
        data = build(args.revision)
        if args.verify:
            if path.is_symlink() or not path.is_file() or path.read_bytes() != data:
                raise ValueError("Expected the exact ZIP for this revision")
        else:
            # Link only the complete archive into place, never replacing an existing path.
            with tempfile.TemporaryDirectory(dir=path.parent) as work:
                staged = Path(work) / "worker.zip"
                staged.write_bytes(data)
                os.link(staged, path)
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        parser.error(str(error))
    print(hashlib.sha256(data).hexdigest())


if __name__ == "__main__":
    main()
