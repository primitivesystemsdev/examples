"""Smoke tests with generated report_jobs and a new private queue each time."""

import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SOURCE = Path(__file__).resolve().parent


class CoverageTests(unittest.TestCase):
    def test_sweep_matches_each_millisecond(self):
        from report_jobs.calculation import calculate

        spans = [
            [0, 4, "a"], [1, 4, "a"], [2, 4, "b"], [2, 4, "c"],
            [4, 7, "b"], [8, 9, "c"], [8, 9, "c"],
        ]
        active = [
            {speaker for start, end, speaker in spans if start <= ms < end}
            for ms in range(9)
        ]
        expected = {
            "speaker_ms": {s: sum(s in speakers for speakers in active) for s in "abc"},
            "covered_ms": sum(bool(speakers) for speakers in active),
            "overlap_ms": sum(len(speakers) > 1 for speakers in active),
        }
        for order in (spans, spans[::-1]):
            self.assertEqual(calculate({"spans": order}), expected)


class BatchTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        for name in ("batch.py", "call-01.json", "call-02.json"):
            shutil.copyfile(SOURCE / name, self.root / name)
        package = self.root / "report_jobs"
        package.mkdir()
        for name in ("__init__.py", "jobs.py", "calculation.py"):
            shutil.copyfile(SOURCE / "report_jobs" / name, package / name)
        self.command("init")

    def command(self, *args, fail=False):
        proc = subprocess.run(
            [sys.executable, "-EBS", "batch.py", *args],
            cwd=self.root, capture_output=True, text=True, timeout=10,
        )
        if fail:
            self.assertEqual(proc.returncode, 2, proc.stderr)
            return proc.stderr
        self.assertEqual(proc.returncode, 0, proc.stderr)
        return [json.loads(line) for line in proc.stdout.splitlines()]

    def test_resume_without_sources_after_a_worker_stops(self):
        calls = ("call-01", "call-02")
        saved = self.command("save", "call-01.json", "call-02.json")
        self.assertEqual([r["state"] for r in saved], ["pending", "pending"])
        for key in calls:
            (self.root / f"{key}.json").unlink()
        self.assertEqual(self.command("work", "--once"), [{"completed": 1}])
        first, second = self.command("status", *calls)
        self.assertEqual(first["result"]["overlap_ms"], 500)
        self.assertEqual(second, saved[1])
        self.assertEqual(self.command("work"), [{"completed": 1}])
        after = self.command("status", *calls)
        self.assertEqual(after[0], first)
        self.assertEqual(after[1]["result"], {
            "covered_ms": 750, "overlap_ms": 0,
            "speaker_ms": {"speaker_0": 250, "speaker_1": 500},
        })
        self.assertEqual(self.command("work"), [{"completed": 0}])

    def test_retry_and_conflict_after_a_missing_reply(self):
        original = self.command("save", "call-01.json")
        self.assertEqual(self.command("status", "call-01"), original)
        # A spelling correction and sub-millisecond drift preserve the saved spans.
        path = self.root / "call-01.json"
        transcript = json.loads(path.read_text())
        transcript["words"][0].update(text="Won", end=1.0004)
        path.write_text(json.dumps(transcript))
        self.assertEqual(self.command("save", "call-01.json"), original)
        shutil.copyfile(self.root / "call-02.json", self.root / "call-01.json")
        error = self.command("save", "call-01.json", fail=True)
        self.assertIn("already has different timings or code", error)
        self.assertEqual(self.command("status", "call-01"), original)

    def test_partial_save_and_code_change(self):
        (self.root / "call-02.json").write_text('{"words": []}')
        self.command("save", "call-01.json", "call-02.json", fail=True)
        source = self.root / "report_jobs/calculation.py"
        source.write_text('raise AssertionError("wrong revision imported")\n')
        error = self.command("work", fail=True)
        self.assertIn("original calculation", error)
        receipts = self.command("status", "call-01", "call-02")
        self.assertEqual([r["state"] for r in receipts], ["pending", "absent"])

    def test_out_of_range_numbers_and_oversize_input_are_rejected(self):
        path = self.root / "call-01.json"
        words = json.loads(path.read_text())["words"]
        path.write_text(
            '{"words":[{"type":"word","speaker_id":"a",'
            '"start":0,"end":1e9999999999999999999999}]}'
        )
        self.assertIn("out of range", self.command("save", path.name, fail=True))
        path.write_text(json.dumps({"words": [words[0]] * 4000}))
        self.assertIn("64 KiB", self.command("save", path.name, fail=True))
        self.assertEqual(self.command("status", "call-01")[0]["state"], "absent")


if __name__ == "__main__":
    unittest.main()
