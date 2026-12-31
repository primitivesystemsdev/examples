"""Package the offline CLI with the same calculation as the Dify tool."""

import hashlib
import io
import sys
from pathlib import Path
from zipfile import ZipFile, ZipInfo


def build():
    root = Path(__file__).resolve().parent
    files = {
        "__main__.py": (root / "plan.py").read_bytes(),
        "worker_planner/__init__.py": b"",
        "worker_planner/planner.py": (root / "worker_planner/planner.py").read_bytes(),
        "LICENSE": (root / "worker_planner/LICENSE").read_bytes(),
    }
    data = io.BytesIO()
    with ZipFile(data, "w") as archive:
        for name, body in files.items():
            member = ZipInfo(name)  # Fixed timestamp and no compression.
            member.create_system = 3
            member.external_attr = 0o100644 << 16
            archive.writestr(member, body)
    return data.getvalue()


if __name__ == "__main__":
    if len(sys.argv) != 1:
        raise SystemExit("Build with no arguments in a new directory.")
    output = Path("report-workers.pyz")
    data = build()
    try:
        with output.open("xb") as dest:
            dest.write(data)
    except FileExistsError:
        raise SystemExit("report-workers.pyz exists. Use a new directory.") from None
    print(f"{hashlib.sha256(data).hexdigest()}  {output.name}")
