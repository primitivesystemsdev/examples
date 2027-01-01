import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from compare import example, report
from score import calculate

HERE = Path(__file__).resolve().parent
SAMPLE = {"ranks": [[0, 1], [0, 1], [1, 2], [1, 1], [1, 1], [1, 1]]}


class Search(unittest.TestCase):
    def test_lancedb_ranks(self):
        self.assertEqual(example(), SAMPLE)


class Scores(unittest.TestCase):
    def test_two_improvements_and_one_regression(self):
        result = report(SAMPLE)
        self.assertEqual(
            result["changed_ranks"],
            [
                {"query": 1, "l2": 0, "cosine": 1},
                {"query": 2, "l2": 0, "cosine": 1},
                {"query": 3, "l2": 1, "cosine": 2},
            ],
        )
        self.assertEqual(result["improved"], 2)
        self.assertEqual(result["regressed"], 1)
        self.assertEqual(result["l2_mrr"], 0.6667)
        self.assertEqual(result["cosine_mrr"], 0.9167)
        self.assertEqual(result["change"], 0.25)
        lower, upper = result["interval_95"]
        self.assertLess(lower, 0)
        self.assertGreater(upper, 0)

    def test_resampling_keeps_the_two_ranks_paired(self):
        result = calculate({"ranks": [[1, 1], [2, 2], [3, 3], [0, 0]]})
        self.assertEqual(result["interval_95"], [0, 0])
        self.assertEqual(result["l2_mrr"], 0.4583)

    def test_rejects_bad_pairs(self):
        for ranks in ([], [[1]], [[-1, 2]], [[3, 4]], [[True, 1]]):
            with self.assertRaises(ValueError):
                calculate({"ranks": ranks})


@unittest.skipUnless((HERE / "report_jobs").is_dir(), "Optional worker setup")
class Worker(unittest.TestCase):
    def test_pickup_needs_neither_a_table_nor_a_search_client(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            shutil.copyfile(HERE / "resume.py", root / "resume.py")
            (root / "report_jobs").mkdir()
            for name in ("__init__.py", "jobs.py", "calculation.py"):
                source = HERE / "report_jobs" / name
                shutil.copyfile(source, root / "report_jobs" / name)

            def run(*args, fails=False):
                result = subprocess.run(
                    [sys.executable, "-EBS", "resume.py", *args],
                    cwd=root,
                    capture_output=True,
                    text=True,
                    timeout=10,
                )
                if fails:
                    self.assertNotEqual(result.returncode, 0)
                    self.assertEqual(result.stdout, "")
                    return result.stderr
                self.assertEqual(result.returncode, 0, result.stderr)
                return json.loads(result.stdout) if result.stdout else None

            source = root / "ranks.json"
            source.write_text(json.dumps(SAMPLE))
            run("check", source.name, fails=True)
            database = root / "rankings.sqlite"
            self.assertFalse(database.exists())
            run("init")
            self.assertIn("No saved receipt", run("check", source.name, fails=True))
            source.write_text(json.dumps({**SAMPLE, "text": "exclude this"}))
            error = run("save", source.name, fails=True)
            self.assertIn("only a ranks array", error)
            self.assertEqual(run("status"), {"state": "absent"})
            source.write_text(json.dumps(SAMPLE))
            pending = run("save", source.name)
            self.assertEqual(pending["state"], "pending")
            before = database.read_bytes()
            source.write_text(json.dumps(SAMPLE, indent=2))
            self.assertEqual(
                run("check", source.name), {**pending, "matchesSnapshot": True}
            )
            source.write_text(json.dumps({"ranks": SAMPLE["ranks"][::-1]}))
            self.assertIn("Snapshot differs", run("check", source.name, fails=True))
            self.assertIn("original queue", run("work", source.name, fails=True))
            self.assertEqual(run("status"), pending)
            source.write_text('{"ranks": [], ' + json.dumps(SAMPLE)[1:])
            self.assertIn("Duplicate JSON key", run("check", source.name, fails=True))
            self.assertEqual(database.read_bytes(), before)
            self.assertIn("Already saved", run("save", fails=True))
            calculation = root / "report_jobs" / "calculation.py"
            original = calculation.read_bytes()
            calculation.write_text("raise AssertionError('Unexpected import')\n")
            self.assertEqual(run("status"), pending)
            source.write_text(json.dumps(SAMPLE))
            self.assertIn("Calculation changed", run("check", source.name, fails=True))
            source.unlink()
            self.assertIn("Check the original", run("work", fails=True))
            calculation.write_bytes(original)
            source.write_text(json.dumps(SAMPLE))
            done = run("work", source.name)
            self.assertEqual(run("work", source.name), done)
            source.unlink()
            self.assertEqual(done["state"], "succeeded")
            self.assertEqual(done["inputSha256"], pending["inputSha256"])
            self.assertEqual(done["result"], calculate(SAMPLE))
            source.write_text(json.dumps(SAMPLE))
            self.assertEqual(
                run("check", source.name), {**done, "matchesSnapshot": True}
            )
            source.write_text(json.dumps({"ranks": [[0, 1]]}))
            self.assertIn("Snapshot differs", run("check", source.name, fails=True))
            self.assertEqual(run("work"), done)


if __name__ == "__main__":
    unittest.main()
