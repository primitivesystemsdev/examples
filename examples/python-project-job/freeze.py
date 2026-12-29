"""Stage job.py and selected modules from one local package in a new batch."""

import argparse
import hashlib
import io
import keyword
from pathlib import Path
import sys
from zipfile import ZipFile, ZipInfo

WHEEL = Path("primitive_fastapi_forecast_demo-0.0.8-py3-none-any.whl")
SHA256 = "fc087366bebf9ab1f2aa4a84e2b3598abc494686d749ad2c0325388b59efc5b0"

# The worker records model.py at prepare. Bind the package and input to it.
MODEL = '''from hashlib import sha256
from pathlib import Path
import sys

archive = Path(__file__).resolve().parents[1] / "project.zip"
if not archive.is_file() or sha256(archive.read_bytes()).hexdigest() != "{digest}":
    raise SystemExit("Restore this batch's original project.zip. Check status before retrying.")
sys.path.insert(0, str(archive))
from _batch_job import INPUT, calculate
'''


def stage():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("package", type=Path, help="Package directory such as ../src/demand")
    parser.add_argument("modules", nargs="+", help="Sibling .py files. __init__.py is included.")
    args = parser.parse_args()
    name = args.package.name
    reserved = {"_batch_job", "first_worker", "forecasts", "inventory_api", "run_batch"}
    if (
        not name.isidentifier() or keyword.iskeyword(name) or args.package.is_symlink()
        or name in sys.stdlib_module_names or name in reserved or name in sys.modules
    ):
        parser.error("Choose a regular Python package with a distinct import name.")
    sources = {"_batch_job.py": Path("job.py")}
    for module in ["__init__.py", *args.modules]:
        if not module.endswith(".py") or not module[:-3].isidentifier():
            parser.error("List sibling filenames like forecast.py, without directories.")
        sources[f"{name}/{module}"] = args.package / module

    buffer = io.BytesIO()
    with ZipFile(buffer, "w") as package:
        for member, path in sources.items():
            if path.is_symlink() or not path.is_file():
                parser.error(f"Expected a regular file at {path}")
            source = path.read_bytes()
            compile(source, member, "exec")
            package.writestr(ZipInfo(member), source)

    if not WHEEL.is_file() or hashlib.sha256(WHEEL.read_bytes()).hexdigest() != SHA256:
        parser.error(f"Check the 0.0.8 release file {WHEEL}")
    sys.path.insert(0, str(WHEEL.resolve()))
    from first_worker.scaffold import project_files

    files = project_files(calculation=True)
    del files["README.md"]  # The stock instructions run a different timesheet model.
    files["project.zip"] = buffer.getvalue()
    digest = hashlib.sha256(files["project.zip"]).hexdigest()
    files["first_worker/model.py"] = MODEL.format(digest=digest).encode()
    batch = Path("batch")
    try:
        batch.mkdir(mode=0o700)
    except FileExistsError:
        parser.error("Keep the existing batch. Check its receipt before starting a new job.")
    (batch / "first_worker").mkdir()
    for member, content in files.items():
        with (batch / member).open("xb") as output:
            output.write(content)
    print(f"Staged job.py and {name} in batch/project.zip (SHA-256 {digest})")


if __name__ == "__main__":
    stage()
