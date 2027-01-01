"""Create an editable FastAPI project in a new child directory."""

import argparse
import json
import keyword
import os
import sys
from importlib.machinery import all_suffixes
from importlib.metadata import distribution
from pathlib import Path

APP_FILES = (
    "first_worker/__init__.py",
    "first_worker/__main__.py",
    "first_worker/app.py",
    "first_worker/local.py",
    "forecast_routes.py",
    "forecasts.py",
    "inventory_api.py",
)


def project_files(*, with_pdf=False, calculation=False):
    if calculation and with_pdf:
        raise ValueError("PDF reports require the forecast example.")
    package = distribution("primitive-fastapi-forecast-demo")
    files = {name: package.locate_file(name).read_bytes() for name in APP_FILES}
    license_text = package.read_text("licenses/LICENSE")
    if not license_text:
        raise SystemExit("Missing package license. No project created.")
    files["LICENSE"] = license_text.encode()
    files["README.md"] = package.locate_file("first_worker/PROJECT.md").read_bytes()
    files[".gitignore"] = b".venv/\n__pycache__/\nfirst-worker.sqlite*\n"
    files["pyproject.toml"] = f"""[project]
name = "{'local-calculation' if calculation else 'stock-forecast'}"
version = "0.0.0"
classifiers = ["Private :: Do Not Upload"]
requires-python = {json.dumps(package.metadata["Requires-Python"])}
dependencies = {json.dumps(package.requires)}
""".encode()
    if with_pdf:
        script = package.locate_file("forecast_pdf/forecast_pdf.py")
        files["forecast_pdf.py"] = script.read_bytes()
        files[".gitignore"] += b"stock-risk.pdf\n"
    if calculation:
        files["first_worker/__init__.py"] = b"from . import calculation as CALCULATION\n"
        for source, destination in (
            ("calculation.py", "first_worker/calculation.py"),
            ("example_model.py", "first_worker/model.py"),
            ("run_batch.py", "run_batch.py"),
            ("CALCULATION.md", "README.md"),
        ):
            files[destination] = package.locate_file("first_worker/" + source).read_bytes()
        files[".gitignore"] += b"calculation.sqlite*\n"
    return files


def app_files(*, invoice_csv=False, invoice_upload=False):
    if invoice_csv and invoice_upload:
        raise ValueError("Choose either the invoice download or upload example.")
    package = distribution("primitive-fastapi-forecast-demo")
    license_text = package.read_text("licenses/LICENSE")
    if not license_text:
        raise SystemExit("Missing package license. No project created.")
    files = {"LICENSE": license_text.encode()}
    for name in ("__init__.py", "__main__.py", "jobs.py", "routes.py",
                 "calculation.py", "test_jobs.py", "README.md"):
        files[name] = package.locate_file("first_worker/app_jobs/" + name).read_bytes()
    if invoice_csv or invoice_upload:
        files = {"report_jobs/" + name: data for name, data in files.items()}
        example = "invoice_upload.py" if invoice_upload else "invoice_csv.py"
        for name in (example, "check_" + example):
            files[name] = package.locate_file("first_worker/" + name + ".txt").read_bytes()
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("directory", type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument(
        "--calculation",
        action="store_true",
        help="Create a one-batch FastAPI project with an editable Python function.",
    )
    mode.add_argument(
        "--with-pdf",
        action="store_true",
        help="Include forecast_pdf.py. Only building a PDF needs ReportLab.",
    )
    mode.add_argument(
        "--app-jobs",
        action="store_true",
        help="Create an importable router and worker for an existing FastAPI app.",
    )
    mode.add_argument(
        "--invoice-csv",
        action="store_true",
        help="Create a new folder with report_jobs/, an invoice CSV download and its offline test.",
    )
    mode.add_argument(
        "--invoice-upload",
        action="store_true",
        help="Create a new folder with report_jobs/, an invoice CSV upload and its offline test.",
    )
    args = parser.parse_args()
    folder = args.directory
    if folder.parent != Path(".") or folder.name in ("", ".."):
        parser.error("Choose a new folder name in the current directory.")

    if args.invoice_csv:
        files = app_files(invoice_csv=True)
    elif args.invoice_upload:
        files = app_files(invoice_upload=True)
    elif args.app_jobs:
        if not folder.name.isidentifier() or keyword.iskeyword(folder.name):
            parser.error("Choose a valid Python package name, for example report_jobs.")
        if folder.name in sys.stdlib_module_names:
            parser.error("Choose a name that does not shadow Python modules, e.g. report_jobs.")
        # Python checks for a package before a sibling module of the same name.
        if any(os.path.lexists(folder.name + suffix) for suffix in all_suffixes()):
            parser.error(
                f"A new package could hide an existing {folder.name} module. Choose an unused name."
            )
        files = app_files()
        # The default name may already point to a different module in this app.
        files["README.md"] = files["README.md"].replace(b"report_jobs", folder.name.encode())
    else:
        files = project_files(with_pdf=args.with_pdf, calculation=args.calculation)
    try:
        folder.mkdir(mode=0o700)
    except FileExistsError:
        parser.error("Destination exists. Choose a new folder name.")
    except OSError as error:
        parser.error(f"Cannot create the project directory. {error.strerror}")
    try:
        if args.invoice_csv or args.invoice_upload:
            (folder / "report_jobs").mkdir()
        elif not args.app_jobs:
            (folder / "first_worker").mkdir()
        for name, data in files.items():
            with (folder / name).open("xb") as stream:
                stream.write(data)
    except OSError as error:
        parser.error(f"Incomplete project. Check the new directory. {error.strerror}")
    if args.invoice_csv:
        print(f"Created {folder}. Review report_jobs/, invoice_csv.py and check_invoice_csv.py.")
        print("From that folder with FastAPI, Pydantic 2 and HTTPX installed, run:")
        print("python3 -EsB -m unittest -v check_invoice_csv")
        return
    if args.invoice_upload:
        print(f"Created {folder}. Review report_jobs/, invoice_upload.py and check_invoice_upload.py.")
        print("Run the offline check from that folder in your app's Python environment with HTTPX.")
        print("python3 -EsB -m unittest -v check_invoice_upload")
        return
    if args.app_jobs:
        print(f"Created {folder}. Review {folder}/README.md before adding the router.")
        return
    if args.calculation:
        print(f"Created {folder}. Review first_worker/model.py and follow README.md.")
        return
    print(f"Created {folder}. See README.md to run the worker without HTTP.")
    print("For FastAPI, open it in two terminals.")
    print("Start with uv run python -m first_worker serve")
