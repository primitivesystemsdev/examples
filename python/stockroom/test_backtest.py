"""Run python3 -EBS -m unittest stockroom.test_backtest from python/."""

import json
import sqlite3
import subprocess
import sys
import unittest
from contextlib import closing
from datetime import date, timedelta
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
CSV = ROOT / "stockroom/weeks.csv"


class BacktestTest(unittest.TestCase):
    def setUp(self):
        self.folder = Path(self.enterContext(TemporaryDirectory())).resolve()
        self.project = self.folder / "review"
        self.db = self.project / "results.sqlite"

    def command(self, *args, setup=False, code="", answer="", expected=0):
        module = "stockroom.backtest" if setup else "backtest"
        script = ("import runpy, sys\nsys.path.insert(0, '.')\n" + code
                  + f"\nrunpy.run_module({module!r}, run_name='__main__')")
        result = subprocess.run(
            [sys.executable, "-ISB", "-c", script, *args],
            cwd=ROOT if setup else self.project, text=True, input=answer,
            capture_output=True, timeout=15,
        )
        self.assertEqual(result.returncode, expected, result.stderr)
        self.assertNotIn("Traceback", result.stderr)
        if expected:
            self.assertEqual(result.stdout, "")
            self.assertNotIn("PRIVATE", result.stderr)
        return result.stdout

    def prepare(self, *args, source=CSV, expected=0):
        return self.command(source, self.project, *args, setup=True, expected=expected)

    def test_restart_after_losing_two_replies(self):
        self.prepare()
        self.assertIn("Unapproved 8", self.command("status"))
        self.command("work", expected=1)
        # End the process after a real queue commit but before the caller sees it.
        stop = """
import os
from backtest.jobs import Jobs
original = Jobs.{method}
def drop(*args):
    original(*args)
    os._exit(17)
Jobs.{method} = drop
"""
        self.command("approve", code=stop.format(method="submit"), expected=17)
        self.assertIn("Pending 1. Unapproved 7.", self.command("status"))
        self.command("work", expected=1)
        self.command("approve")
        self.command("work", code=stop.format(method="work_request"), expected=17)
        partial = self.command("status")
        self.assertIn("Saved 1/8. Pending 7.", partial)
        self.assertNotIn("Covered", partial)
        self.assertIn("Saved 1 of 7", self.command("work", "--limit", "1"))
        self.assertIn("Saved 6 of 6", self.command("work"))
        original = self.db.read_bytes()
        result = self.command("status", "--interactive", answer="-1\n4\n\nq\n")
        self.assertIn("Covered 7/8 periods.", result)
        self.assertIn("2026-02-09        51        55         4", result)
        self.assertEqual(result.count("Covered 8/8 periods."), 2)
        self.assertIn("No pending periods", self.command("work"))
        self.command("approve")
        self.assertEqual(original, self.db.read_bytes())

    def test_disjoint_periods_never_train_on_their_own_sales(self):
        self.prepare("--horizon", "3")
        self.command("approve")
        with closing(sqlite3.connect(self.db)) as db:
            rows = db.execute(
                "SELECT request_id, payload FROM app_jobs ORDER BY request_id"
            ).fetchall()
        self.assertEqual([key for key, _ in rows], ["2026-02-16", "2026-03-09"])
        training = [42, 38, 51, 47, 40, 55]
        for (_, raw), values in zip(rows, [training, training + [49, 44, 53]]):
            self.assertEqual(json.loads(raw), dict(history=values, horizon=3, trials=5000, seed=7))
        self.command("work")
        output = self.command("status")
        self.assertIn("2026-02-16       149       146", output)
        self.assertIn("2026-03-09       152       137", output)

    def test_changed_history_model_or_receipt_is_rejected(self):
        self.prepare()
        self.command("approve")
        for name in ("history.json", "backtest/calculation.py"):
            path = self.project / name
            original = path.read_bytes()
            path.write_bytes(original + b"\n")
            for action in ("status", "approve", "work"):
                self.command(action, expected=2)
            path.write_bytes(original)
        with closing(sqlite3.connect(self.db)) as db, db:
            db.execute("UPDATE app_jobs SET payload='{}' WHERE request_id='2026-03-23'")
        self.command("status", expected=2)
        self.command("work", expected=2)
        with closing(sqlite3.connect(self.db)) as db:
            self.assertEqual(db.execute("SELECT count(result) FROM app_jobs").fetchone(), (0,))

    def test_input_limits_and_missing_queue(self):
        source = self.folder / "PRIVATE.csv"
        source.write_bytes(CSV.read_bytes().replace(b"2026-01-12", b"2026-01-13"))
        self.prepare(source=source, expected=2)
        self.prepare("--horizon", "9", expected=2)
        self.assertFalse(self.project.exists())
        rows = [f"{date(2015, 1, 5) + timedelta(weeks=i)},1000000" for i in range(520)]
        source.write_text("week,units\n" + "\n".join(rows), encoding="ascii")
        self.prepare("--horizon", "12", source=source)
        self.prepare(expected=2)
        source.unlink()
        self.assertIn("Unapproved 43", self.command("status"))
        self.db.unlink()
        self.command("approve", expected=2)
        self.assertFalse(self.db.exists())


if __name__ == "__main__":
    unittest.main()
