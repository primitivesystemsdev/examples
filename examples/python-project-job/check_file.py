"""Run with Python 3.11+ and the local 0.0.12 wheel path. No installation."""

import json
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile


def check_interrupted(batch):
    # Stop after the revision commits but before the queue is created.
    stop = """
from first_worker import local
from first_worker.__main__ import DATABASE
record = local.record_stock
def interrupt(*args):
    print(record(*args))
    raise SystemExit(23)
local.record_stock = interrupt
local.init(DATABASE)
"""
    def invoke(*args):
        return subprocess.run(
            [sys.executable, "-EBS", *args], cwd=batch,
            capture_output=True, text=True, timeout=15,
        )

    stopped = invoke("-c", stop)
    revision = stopped.stdout.strip()
    assert stopped.returncode == 23 and len(revision) == 32
    database = batch / "calculation.sqlite"
    before = database.read_bytes()
    for args in (("-m", "first_worker", "receipt"), ("run_batch.py", "status", revision),
                 ("run_batch.py", "approve", revision), ("run_batch.py", "work", revision)):
        refused = invoke(*args)
        assert refused.returncode == 1 and not refused.stdout
        assert database.read_bytes() == before
    print("Interrupted preparation blocked before approval.")


def check(wheel):
    freeze = Path(__file__).resolve().with_name("freeze.py")
    with TemporaryDirectory() as temp:
        root = Path(temp).resolve()
        app = root / "shop"
        app.mkdir()
        source = app / "shifts.py"
        source.write_text("def total_minutes(entries): return sum(entries)\n")
        (app / "unused.py").write_text("raise AssertionError\n")
        trial = root / "trial"
        trial.mkdir()
        shutil.copyfile(wheel, trial / wheel.name)
        (trial / "job.py").write_text(
            "from shifts import total_minutes\n"
            "INPUT = [30, 45, 75]\n"
            "def calculate(entries): return {'minutes': total_minutes(entries)}\n"
        )
        stage = [sys.executable, "-ISB", freeze]
        batch = trial / "batch"
        for args in ((source, "unused.py"), (app,)):
            refused = subprocess.run(
                [*stage, *args], cwd=trial, stderr=subprocess.PIPE, timeout=15,
            )
            assert refused.returncode == 2 and not batch.exists()
        subprocess.run([*stage, source], cwd=trial, check=True, timeout=15)
        with ZipFile(batch / "project.zip") as archive:
            assert archive.namelist() == ["_batch_job.py", "shifts.py"]
            assert archive.read("shifts.py") == source.read_bytes()

        def run(*args):
            return subprocess.run(
                [sys.executable, "-EBS", "run_batch.py", *args],
                cwd=batch, check=True, stdout=subprocess.PIPE, timeout=15,
            ).stdout.decode().strip()

        check_interrupted(shutil.copytree(batch, root / "interrupted"))
        revision = run("prepare")
        assert json.loads(run("status", revision))["state"] == "ready"
        run("approve", revision)  # Lose the approval reply.
        source.write_text("def total_minutes(entries): return 0\n")
        assert json.loads(run("status", revision))["state"] == "pending"
        run("work", revision)  # Lose the pickup reply too.
        saved = json.loads(run("status", revision))
        assert saved == {"revision": revision, "state": "succeeded", "result": {"minutes": 150}}
        print("Recovered 150 minutes after the original function changed.")


if __name__ == "__main__":
    if not __debug__ or len(sys.argv) != 2:
        raise SystemExit("Use python3 -ISB check_file.py PATH_TO_0.0.12_WHEEL")
    check(Path(sys.argv[1]))
