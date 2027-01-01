"""Offline checks. Each CLI call starts a new Python process."""

import json
import shutil
import subprocess
import sys
import unittest
from itertools import product
from pathlib import Path
from tempfile import TemporaryDirectory

from .calculation import SAMPLE, calculate, change_pp, validate

HERE = Path(__file__).resolve().parent
REPORT = {"change_pp": -12.5, "middle_95_pp": [-33.33, 14.29]}


class Bootstrap(unittest.TestCase):
    def test_four_speakers(self):
        self.assertEqual(list(map(sum, zip(*SAMPLE))), [16, 3, 1])
        self.assertEqual(change_pp(SAMPLE[1:]), 0)
        self.assertAlmostEqual(change_pp([SAMPLE[1], *SAMPLE[1:]]), 100 / 14)
        draws = [change_pp(draw) for draw in product(SAMPLE, repeat=4)]
        self.assertEqual(
            (sum(x < 0 for x in draws), draws.count(0), sum(x > 0 for x in draws)),
            (190, 31, 35),
        )
        self.assertEqual(calculate({"rows": SAMPLE}), REPORT)

    def test_counts(self):
        validate([[1, 2, 0], [1_000_000, 0, 1_000_000]] * 1_000)
        for invalid in ([], SAMPLE[:1], SAMPLE * 501, {"rows": SAMPLE}):
            with self.assertRaises(ValueError):
                validate(invalid)
        for row in ([0, 0, 0], [1, -1, 0], [1, 0, 1_000_001], [1, False, 0],
                    [1, 0.0, 0], ["1", 0, 0], [1, 0], [1, 0, 0, "label"], "abc"):
            with self.assertRaises(ValueError):
                validate([SAMPLE[0], row])


class Worker(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.package = self.root / "paired_evaluation"
        self.package.mkdir()
        for name in ("__init__.py", "__main__.py", "calculation.py"):
            shutil.copyfile(HERE / name, self.package / name)
        helper = HERE / "jobs.py"
        if not helper.exists():
            helper = HERE.parent / "first_worker/app_jobs/jobs.py"
        shutil.copyfile(helper, self.package / "jobs.py")
        self.snapshot = self.root / "approved-counts.json"
        self.queue = self.root / "speakers.sqlite"

    def cli(self, *args, error=None):
        reply = subprocess.run(
            [sys.executable, "-EBS", "-m", "paired_evaluation", *args],
            cwd=self.root, capture_output=True, text=True, timeout=15,
        )
        if error is None:
            self.assertEqual(reply.returncode, 0, reply.stderr)
        else:
            self.assertNotEqual(reply.returncode, 0)
            self.assertIn(error, reply.stderr)
            self.assertEqual(reply.stdout, "")
        return reply.stdout.strip()

    def test_lost_reply(self):
        self.cli("submit")  # Discard the reply and check in a new process.
        self.assertEqual(json.loads(self.snapshot.read_text()), SAMPLE)
        status = self.cli("confirm")
        self.assertTrue(status.startswith("pending"))
        self.assertIn("18.75% -> 6.25%", status)
        self.cli("result", error="pending")
        self.assertEqual(self.cli("run"), "Saved the result.")
        self.assertTrue(self.cli("confirm").startswith("succeeded"))
        self.cli("submit", error="existing trial")
        self.assertEqual(self.cli("run"), "Result already saved.")
        self.assertEqual(json.loads(self.cli("result")), REPORT)

    def test_custom_counts_outlive_the_export(self):
        path = self.root / "counts.json"
        path.write_text("[[2,0,1],[4,0,2]]")
        self.cli("submit", "--counts", path)
        path.unlink()
        self.cli("run")
        self.assertEqual(json.loads(self.cli("result")),
                         {"change_pp": 50.0, "middle_95_pp": [50.0, 50.0]})
        self.snapshot.write_text(json.dumps(SAMPLE))
        self.cli("result", error="No match")

    def test_mismatches_leave_work_pending(self):
        self.cli("submit")
        code = self.package / "calculation.py"
        for path, changed in ((self.snapshot, json.dumps(SAMPLE[::-1])),
                              (code, code.read_text() + "\n# edit\n")):
            original = path.read_bytes()
            path.write_text(changed)
            self.cli("confirm", error="No match")
            self.cli("run", error="No match")
            path.write_bytes(original)
            self.assertTrue(self.cli("confirm").startswith("pending"))

    def test_queue_disappears(self):
        self.cli("submit")
        self.queue.rename(self.root / "offline.sqlite")
        for action in ("confirm", "run", "result"):
            self.cli(action, error="original folder")
            self.assertFalse(self.queue.exists())

    def test_invalid_export_creates_nothing(self):
        path = self.root / "counts.json"
        for data, message in ((b"[" * 4_000, "UTF-8"), (b"[[2,0,0],[3,0,true]]", "Row 2"),
                              (b"[[2,0,0],[3,0,0]]" + b" " * 65_536, "64 KiB")):
            path.write_bytes(data)
            self.cli("submit", "--counts", path, error=message)
            self.assertFalse(self.queue.exists())
            self.assertFalse(self.snapshot.exists())
