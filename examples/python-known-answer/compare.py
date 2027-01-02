"""Check a trusted Python report on a disposable Primitive SQLite worker."""

import argparse
from decimal import Decimal
from hashlib import sha256
import json
import keyword
import os
from pathlib import Path
import runpy
import stat
import subprocess
import sys
from tempfile import TemporaryDirectory

WORKER = Path(__file__).resolve().parents[2] / "python/first_worker/app_jobs"
PICKUP = """
import json, sys
from report_jobs.jobs import Jobs
jobs = Jobs(sys.argv[1])
sys.exit(0 if jobs.work_approved(*json.load(sys.stdin)) else 1)
"""


class TrialError(Exception):
    """A fixed diagnostic safe to show without the report or its inputs."""


def snapshot(path, suffix, limit):
    if Path(path).suffix != suffix:
        raise ValueError
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, "rb") as stream:
        info = os.fstat(fd)
        if not stat.S_ISREG(info.st_mode) or info.st_size > limit:
            raise ValueError
        data = stream.read(limit + 1)
        if len(data) != info.st_size:
            raise ValueError
        return data


def unique(pairs):
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError
    return obj


def checked_float(token):
    value = float(token)
    if Decimal(str(value)) != Decimal(token):
        raise ValueError
    return value


def fixture(path):
    text = snapshot(path, ".json", 65536).decode("utf-8")
    value = json.loads(text, object_pairs_hook=unique, parse_float=checked_float)
    # Reject non-finite numbers and unpaired surrogate escapes before pickup.
    json.dumps(value, allow_nan=False, ensure_ascii=False).encode("utf-8")
    return value


def compare(module, input_file, expect_file, *, function="calculate", run_trusted=False):
    """Run one reviewed pure function. Raise TrialError on any failed check."""
    if run_trusted is not True:
        raise TrialError("Review the function and imports before using --run-trusted.")

    problem = "Check the standalone .py file and function name."
    try:
        source = snapshot(module, ".py", 262144)
        if not function.isascii() or not function.isidentifier() or keyword.iskeyword(function):
            raise ValueError
        # Keep the selected function and its source together in the worker revision.
        if function != "calculate":
            source += f"\ncalculate = globals()[{function!r}]\n".encode("ascii")

        problem = "Could not stage the worker. Check the checkout and temporary disk."
        with TemporaryDirectory(prefix="primitive-trial-") as tmp:
            directory = Path(tmp).resolve()
            package = directory / "report_jobs"
            package.mkdir(mode=0o700)
            for name in ("__init__.py", "jobs.py"):
                (package / name).write_bytes((WORKER / name).read_bytes())
            (package / "calculation.py").write_bytes(source)

            # Load only the queue code. The child imports the report at pickup.
            worker = runpy.run_path(str(package / "jobs.py"))
            encode = worker["encode"]
            jobs = worker["Jobs"](directory / "trial.sqlite")

            problem = "Check the input. Use one nonempty JSON object up to 64 KiB."
            batch = fixture(input_file)
            digest = sha256(encode(batch).encode()).hexdigest()
            problem = "Check the expected file. Use one nonempty JSON object up to 64 KiB."
            expected = encode(fixture(expect_file))

            problem = "Could not confirm the temporary request."
            jobs.init()
            jobs.submit(7, "trial", batch)
            receipt = dict(id="trial", revision=sha256(source).hexdigest(), inputSha256=digest)
            if jobs.read(7, "trial") != {**receipt, "state": "pending"}:
                raise ValueError

            problem = "The report failed. Check imports, function, input and return type."
            approval = [7, "trial", receipt["revision"], batch]
            subprocess.run(
                [sys.executable, "-EBS", "-c", PICKUP, str(jobs.path)],
                cwd=directory, env={}, input=json.dumps(approval).encode(),
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True, timeout=120,
            )

            problem = "Could not verify the saved result."
            saved = jobs.read(7, "trial")
            result = encode(saved.pop("result"))
            if saved != {**receipt, "state": "succeeded"}:
                raise ValueError
            # Python equality alone treats false and 0 as interchangeable.
            if result != expected:
                raise TrialError("The saved result does not match the expected JSON.")
            problem = "Could not remove the temporary trial."
        return {"resultMatches": True, "resultBytes": len(result.encode())}
    except TrialError:
        raise
    except subprocess.TimeoutExpired:
        raise TrialError("The report timed out after 120 seconds.") from None
    except Exception:
        raise TrialError(problem) from None


class Parser(argparse.ArgumentParser):
    def error(self, message):
        self.print_usage(sys.stderr)  # Never echo a malformed argument.
        raise SystemExit(2)


def main():
    parser = Parser(description=__doc__, allow_abbrev=False)
    parser.add_argument("module", help="standalone .py file with standard-library imports")
    parser.add_argument("--function", default="calculate", help="report name (default: calculate)")
    parser.add_argument("--input-file", required=True, help="synthetic JSON object")
    parser.add_argument("--expect-file", required=True, help="known JSON answer")
    parser.add_argument("--run-trusted", action="store_true",
                        help="run reviewed code with your permissions and discard the trial")
    args = parser.parse_args()
    try:
        print(json.dumps(compare(**vars(args))))
    except TrialError as error:
        raise SystemExit(str(error)) from None


if __name__ == "__main__":
    main()
