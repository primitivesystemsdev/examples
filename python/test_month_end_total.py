"""Run python3 -ISB python/test_month_end_total.py with Node 24.24+ on 24.x."""

import shutil
import subprocess
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

PYTHON = Path(__file__).resolve().parent
STARTER = PYTHON.parent / "examples" / "first-export"


class ExportTotalTest(unittest.TestCase):
    def test_separate_reader_and_original_export(self):
        root = Path(self.enterContext(TemporaryDirectory())).resolve()
        data = root / "original export"
        tools = root / "trusted readers"
        data.mkdir()
        tools.mkdir()
        checker = shutil.copy(PYTHON / "month_end_total.py", tools)
        shutil.copy(STARTER / "save-csv.mjs", tools)
        # Nothing in the selected export directory should supply executable code.
        (data / "save-csv.mjs").write_text("throw Error('wrong reader');\n")
        for command in (["request", "november", "2026-11"], ["work", "november"]):
            subprocess.run(["node", STARTER / "worker.mjs", *command], cwd=data,
                           capture_output=True, check=True, timeout=30)

        def check(*args, expected="49796904", success=False):
            result = subprocess.run(
                [sys.executable, "-ISB", checker, *args, "november", "2026-11", expected],
                cwd=root, capture_output=True, text=True, timeout=40,
            )
            self.assertEqual(result.returncode == 0, success, result.stderr)
            self.assertEqual(result.stdout, "rows=100000 total_cents=49796904\n" if success else "")

        database = data / "first-export.sqlite"
        before = database.read_bytes()
        check("--export-dir", data, success=True)
        check("--export-dir", data, expected="49796905")
        check("--export-dir", data.name)  # Existing relative path.
        self.assertEqual(database.read_bytes(), before)
        self.assertEqual(sorted(p.name for p in data.iterdir()), ["first-export.sqlite", "save-csv.mjs"])

        # The original invocation still works for colocated files. A bad path
        # must never silently use this other database.
        shutil.copy(database, tools)
        check(success=True)
        check("--export-dir", root / "absent")
        self.assertFalse((root / "absent").exists())


if __name__ == "__main__":
    unittest.main()
