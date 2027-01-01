"""Exercise the same four 0.0.15 helper files in an isolated folder."""

import json
from hashlib import sha256
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

HERE = Path(__file__).resolve().parent
SOURCE = HERE.parent / "rank_report/score.py"
CASE = HERE / "ranks.json"


class Trial(unittest.TestCase):
    def setUp(self):
        work = TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.root = Path(work.name)
        self.folder = self.root / "attempt"
        package = self.root / "report_jobs"
        package.mkdir()
        for name in ("__init__.py", "jobs.py", "routes.py", "test_jobs.py", "calculation.py"):
            shutil.copyfile(HERE.parent / "first_worker/app_jobs" / name, package / name)
        shutil.copyfile(HERE.parent / "LICENSE", package / "LICENSE")

    def command(self, action, case=CASE, *, ok=True):
        completed = subprocess.run(
            [sys.executable, "-IB" if action == "run" else "-ISB",
             HERE / "trial.py", action, SOURCE, case, self.folder],
            cwd=self.root, capture_output=True, text=True, timeout=30,
        )
        if ok:
            self.assertEqual(completed.returncode, 0, completed.stderr)
        else:
            self.assertNotEqual(completed.returncode, 0)
        return completed

    def test_unchanged_function_and_read_only_recovery(self):
        template = self.root / "report_jobs/calculation.py"
        before = template.read_bytes()
        self.command("run")
        self.assertEqual(template.read_bytes(), before)
        calculation = self.folder / "report_jobs/calculation.py"
        self.assertEqual(calculation.read_bytes(), SOURCE.read_bytes())
        path = self.folder / "trial.json"
        saved = path.read_bytes()
        self.assertEqual(json.loads(saved), {
            "id": "trial", "state": "succeeded",
            "revision": sha256(SOURCE.read_bytes()).hexdigest(),
            "inputSha256": sha256(b'{"ranks":[[2,1],[2,1]]}').hexdigest(),
            "result": json.loads(CASE.read_bytes())["expected"],
        })
        self.command("check")
        self.command("check")
        self.assertIn("already exists", self.command("run", ok=False).stderr)
        changed = json.loads(CASE.read_bytes())
        changed["input"]["ranks"] = [[3, 1], [3, 1]]
        different = self.root / "different.json"
        different.write_text(json.dumps(changed))
        self.assertIn("Cannot confirm", self.command("check", different, ok=False).stderr)
        calculation.write_bytes(b'raise RuntimeError("must never import on check")')
        self.assertIn("Cannot confirm", self.command("check", ok=False).stderr)
        self.assertEqual(path.read_bytes(), saved)

    def test_wrong_answer_leaves_an_unconfirmed_attempt(self):
        case = json.loads(CASE.read_bytes())
        case["expected"]["change"] = -0.5
        wrong = self.root / "wrong.json"
        wrong.write_text(json.dumps(case))
        self.assertIn("differs from the fixture", self.command("run", wrong, ok=False).stderr)
        self.assertFalse((self.folder / "trial.json").exists())
        self.assertIn("Cannot confirm", self.command("check", ok=False).stderr)
        self.assertIn("already exists", self.command("run", ok=False).stderr)


if __name__ == "__main__":
    unittest.main()
