"""Run with Node, openpyxl and Python 3.11+ from a reviewed checkout."""
import hashlib
import importlib.util
import shutil
import sqlite3
import subprocess
import sys
import unittest
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory

PYTHON = Path(__file__).resolve().parent
STARTER = PYTHON.parent / "examples" / "first-export"


@unittest.skipUnless(importlib.util.find_spec("openpyxl"), "install the optional Excel reader")
class ExcelTest(unittest.TestCase):
    def test_open_after_restart(self):
        from openpyxl import load_workbook

        root = Path(self.enterContext(TemporaryDirectory())).resolve()
        for file in ("save_xlsx.py", "month_end_total.py"):
            shutil.copy(PYTHON / file, root)
        shutil.copy(STARTER / "save-csv.mjs", root)
        queue = root / "first-export.sqlite"
        output = root / "xlsx-november-2026-11" / "sales.xlsx"

        def worker(command):
            subprocess.run(["node", STARTER / "worker.mjs", command, "november", "2026-11"],
                           cwd=root, check=True, capture_output=True, timeout=30)

        def excel(*args, month="2026-11", ok=False):
            result = subprocess.run([sys.executable, "-EsB", "save_xlsx.py", *args,
                                     "november", month], cwd=root, capture_output=True, timeout=90)
            self.assertEqual(result.returncode, 0 if ok else 1, result.stderr)
            if ok:
                self.assertIn(b"rows=100000 total_cents=49796904", result.stdout)
            else:
                self.assertEqual(result.stdout, b"")

        worker("request")
        excel()
        self.assertFalse(output.parent.exists())
        worker("work-checked")
        original = queue.read_bytes()
        excel(month="2026-12")
        excel(ok=True)
        excel()  # Never overwrite, even after losing the first reply.
        excel("--check", ok=True)
        self.assertEqual(queue.read_bytes(), original)

        with closing(load_workbook(output, read_only=True)) as book:
            rows = book["Sales"].values
            self.assertEqual(next(rows), ("account", "month", "row", "total_cents"))
            for i in range(100_000):
                self.assertEqual(next(rows), ("alice", "2026-11", i, 17 * i % 997))
            self.assertIsNone(next(rows, None))

        receipt = output.with_name("receipt.json")
        saved = receipt.read_bytes()
        receipt.write_bytes(b"{}")
        excel("--check")
        receipt.write_bytes(saved)
        output.write_bytes(b"damaged")
        excel("--check")
        self.assertEqual(output.read_bytes(), b"damaged")
        with closing(sqlite3.connect(queue)) as db, db:
            # Even a matching stored checksum cannot make a formula a valid amount.
            csv = db.execute("SELECT csv FROM exports").fetchone()[0]
            csv = csv.replace(",0,0\n", ",0,=1\n", 1).encode()
            db.execute("UPDATE exports SET csv=?, bytes=?, sha256=?",
                       (csv.decode(), len(csv), hashlib.sha256(csv).hexdigest()))
        output.parent.rename(root / "keep")
        excel()
        self.assertFalse(output.parent.exists())


if __name__ == "__main__":
    unittest.main()
