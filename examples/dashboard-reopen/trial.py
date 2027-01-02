"""Create a private copy or check the restart sequence in a temporary folder."""

import argparse
import shutil
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
SOURCE = HERE.parents[1] / "python" / "first_worker" / "app_jobs"
EXPECTED = ("Saved 560 ms across 24 traces. "
            "28 of 16,777,216 assignments matched or beat that saving.")


def run(folder, *args, panel=False):
    return subprocess.check_output(
        [sys.executable, "-EB" if panel else "-EBS", *args], cwd=folder, text=True
    ).strip()


def prepare(folder):
    folder.mkdir(mode=0o700)
    package = folder / "timing_jobs"
    package.mkdir()
    for name in ("__init__.py", "jobs.py"):
        shutil.copyfile(SOURCE / name, package / name)
    shutil.copyfile(HERE / "calculation.py", package / "calculation.py")
    for name in ("benchmark.py", "dashboard.py"):
        shutil.copyfile(HERE / name, folder / name)
    return run(folder, "benchmark.py", "init")


def expect(actual, expected):
    if actual != expected:
        raise AssertionError(f"Expected {expected!r}, got {actual!r}")


def check(folder, panel):
    empty = "No saved request."
    pending = "Pending. A worker may already be running."
    expect(prepare(folder), empty)

    def reopen(click=False):
        if panel:
            # Real Panel widgets, with no browser or listening port.
            code = """
from dashboard import view
page = view()
save, check = page[-2].objects
initial = page[-1].object, save.disabled
check.clicks += 1
if initial != (page[-1].object, save.disabled):
    raise AssertionError("Initial view disagrees with Check result")
print(page[-1].object)
print(save.disabled)
"""
            if click:
                code += "save.clicks += 1\n"
            return run(folder, "-c", code, panel=True)
        before = run(folder, "benchmark.py", "status")
        if click:
            run(folder, "-c", "from benchmark import save; save()")
        return before

    # The saving process exits without reporting the result of the write.
    expect(reopen(click=True), empty + ("\nFalse" if panel else ""))
    expect(reopen(), pending + ("\nTrue" if panel else ""))
    expect(run(folder, "benchmark.py", "work"), EXPECTED)
    expect(reopen(), EXPECTED + ("\nTrue" if panel else ""))
    # A completed receipt must prevent a second calculation.
    run(folder, "-c", """
from benchmark import QUEUE, OWNER, KEY, REVISION, BATCH
if QUEUE.work_approved(OWNER, KEY, REVISION, BATCH):
    raise AssertionError("Ran a completed request")
if QUEUE.pending_counts() != (0, 0):
    raise AssertionError("Unexpected pending request")
""")
    print(EXPECTED)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", nargs="?", type=Path)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--check-panel", action="store_true")
    args = parser.parse_args()
    if sum((args.folder is not None, args.check, args.check_panel)) != 1:
        parser.error("Choose one new folder, --check or --check-panel.")
    if args.folder is not None:
        print(prepare(args.folder))
    else:
        with TemporaryDirectory() as tmp:
            check(Path(tmp) / "trial", args.check_panel)
