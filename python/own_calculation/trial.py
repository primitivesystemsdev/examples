"""Check one standalone calculate(batch) with the 0.0.15 FastAPI trial helper."""

import argparse
import asyncio
from hashlib import sha256
import json
from pathlib import Path
import sys
from time import monotonic


def unique(items):
    obj = dict(items)
    if len(obj) != len(items):
        raise ValueError("Duplicate JSON field.")
    return obj


def load(path):
    return json.loads(path.read_bytes(), object_pairs_hook=unique)


def encode(obj):
    return json.dumps(obj, sort_keys=True, allow_nan=False, separators=(",", ":")).encode()


def run(folder, source, request, answer):
    if folder.exists() or folder.is_symlink():
        raise SystemExit("Trial folder already exists. Use check. Do not run again.")
    from pydantic import RootModel

    # Freeze the four Python files from 0.0.15 that handle the offline trial.
    template = Path("report_jobs")
    names = ("__init__.py", "jobs.py", "routes.py", "test_jobs.py")
    files = {name: (template / name).read_bytes() for name in names}
    digest = sha256(b"".join(data + b"\0" for data in files.values())).hexdigest()
    if digest != "65749b1d2375e54481cc45536e4886f6c6f309ecdc96db3caa76b884193d8299":
        raise SystemExit("Use the checked 0.0.15 report_jobs from --app-jobs.")
    files["LICENSE"] = (template / "LICENSE").read_bytes()
    files["calculation.py"] = source
    # The directory is the attempt marker, even if the process stops before saving.
    try:
        folder.mkdir(mode=0o700)
    except FileExistsError:
        raise SystemExit("Trial folder already exists. Use check. Do not run again.") from None

    package = folder / "report_jobs"
    package.mkdir(mode=0o700)
    for name, data in files.items():
        with (package / name).open("xb") as output:
            output.write(data)

    sys.path.insert(0, str(folder.resolve()))
    from report_jobs.test_jobs import check_calculation

    # Use the exact JSON object the existing function expects. No sales schema.
    trial = check_calculation(RootModel[dict[str, object]], request, answer)
    started = monotonic()
    receipt = asyncio.run(asyncio.wait_for(trial, timeout=120))
    with (folder / "trial.json").open("xb") as output:
        output.write(encode(receipt))
    print(f"Local trial including startup and HTTP checks took {monotonic() - started:.3f}s.")


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("action", choices=("run", "check"))
    parser.add_argument("module", type=Path)
    parser.add_argument("case", type=Path)
    parser.add_argument("folder", type=Path)
    args = parser.parse_args()
    source = args.module.read_bytes()
    case = load(args.case)
    if not isinstance(case, dict) or set(case) != {"input", "expected"}:
        parser.error("The case must contain input and expected.")
    for value in case.values():
        if not isinstance(value, dict) or not value or len(encode(value)) > 65536:
            parser.error("Use nonempty JSON objects up to 64 KiB.")
    if args.action == "run":
        run(args.folder, source, case["input"], case["expected"])

    # No app imports, installed packages, approvals or job submissions on check.
    expected = {
        "id": "trial",
        "state": "succeeded",
        "revision": sha256(source).hexdigest(),
        "inputSha256": sha256(encode(case["input"])).hexdigest(),
        "result": case["expected"],
    }
    try:
        staged = (args.folder / "report_jobs/calculation.py").read_bytes()
        saved = load(args.folder / "trial.json")
        if staged == source and encode(saved) == encode(expected):
            print(json.dumps(saved["result"], sort_keys=True))
            return
    except (OSError, ValueError):
        pass
    raise SystemExit("Cannot confirm this trial. Keep the files. Do not repeat the run.")


if __name__ == "__main__":
    main()
