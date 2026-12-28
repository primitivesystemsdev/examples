"""Build the source-only VS Code starter from a reviewed examples checkout."""

import argparse
import hashlib
import io
from pathlib import Path
import shutil
import stat
import subprocess
import tempfile
import zipfile

FILES = {
    ".devcontainer/devcontainer.json", "FIRST-WORKER.md",
    *("first-export/" + name for name in (
        ".gitignore", "LICENSE", "README.md", "package.json",
        "worker.mjs", "worker.test.mjs", "save-csv.mjs",
        "check-result.mjs", "check-result-sdk.mjs", "verify-job.mjs",
        "jobs/csv-export.json", "jobs/csv-export.ts",
    )),
}


def bundle(root):
    files = {}
    for path in root.rglob("*"):
        if path.is_symlink() or not (path.is_file() or path.is_dir()):
            raise ValueError("Expected regular project files.")
        if path.is_file():
            files[path.relative_to(root).as_posix()] = path
    if set(files) != FILES:
        raise ValueError("Unexpected generated files. Check the generator and file list.")

    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        for name, path in sorted(files.items()):
            info = zipfile.ZipInfo("first-worker/" + name)
            info.create_system = 3
            info.external_attr = (stat.S_IFREG | 0o644) << 16
            archive.writestr(info, path.read_bytes())
    return buffer.getvalue()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, metavar="OUTPUT.zip")
    args = parser.parse_args()
    node = shutil.which("node")
    if not node:
        parser.error("Node is required to generate the project.")
    try:
        with tempfile.TemporaryDirectory() as empty:
            subprocess.run([node, Path(__file__).resolve().with_name("create.mjs")],
                           cwd=empty, env={}, check=True, stdout=subprocess.DEVNULL, timeout=60)
            data = bundle(Path(empty) / "first-worker")
        with args.output.open("xb") as output:
            output.write(data)
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        raise SystemExit(f"Could not build the dev container ZIP. {error}") from None
    print(hashlib.sha256(data).hexdigest(), args.output, sep="  ")


if __name__ == "__main__":
    main()
