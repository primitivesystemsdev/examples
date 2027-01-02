"""Offline tests. Use python3 -EBS test_compare.py in this directory."""

import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from compare import TrialError, compare

HERE = Path(__file__).resolve().parent


class CompareTest(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        directory = Path(tmp.name)
        self.module = directory / "report.py"
        self.module.write_text("def calculate(batch): return batch\n")
        self.input = directory / "input.json"
        self.input.write_text('{"items":[false]}')
        self.expected = directory / "expected.json"
        self.expected.write_text('{"items":[false]}')

    def cli(self, *args):
        return subprocess.run(
            [sys.executable, "-ISB", str(HERE / "compare.py"), str(self.module),
             "--input-file", str(self.input), "--expect-file", str(self.expected), *args],
            capture_output=True, text=True, timeout=10,
        )

    def test_example(self):
        self.module = HERE / "report.py"
        self.input = HERE / "input.json"
        self.expected = HERE / "expected.json"
        response = self.cli("--function", "build_report", "--run-trusted")
        self.assertEqual((response.returncode, response.stderr), (0, ""))
        self.assertEqual(json.loads(response.stdout), {"resultMatches": True, "resultBytes": 40})

    def test_preflight(self):
        with patch("compare.subprocess.run") as pickup:
            with self.assertRaisesRegex(TrialError, "--run-trusted"):
                compare(self.module, self.input, self.expected)
            for invalid in (
                b'{"x":{"a":1,"a":2}}', b'{"a":NaN}', b'{"a":1e999}', b'{"a":1e-999}',
                b'{"a":"\\ud800"}', b'{"a":"\xff"}', b'[]', b'{}', b'{"a":0}' + b' ' * 65536,
            ):
                with self.subTest(case=invalid[:8]), self.assertRaisesRegex(TrialError, "expected"):
                    self.expected.write_bytes(invalid)
                    compare(self.module, self.input, self.expected, run_trusted=True)
            self.expected.unlink()
            self.expected.symlink_to(self.input)
            with self.assertRaisesRegex(TrialError, "expected"):
                compare(self.module, self.input, self.expected, run_trusted=True)
            self.input.write_text('{"duplicate":true,"duplicate":false}')
            with self.assertRaisesRegex(TrialError, "input"):
                compare(self.module, self.input, self.expected, run_trusted=True)
            pickup.assert_not_called()

    def test_strict_match_and_no_child_output(self):
        self.module.write_text(
            "import os\nos.write(1, b'hidden')\nos.write(2, b'hidden')\n"
            "def calculate(batch): return batch\n"
        )
        response = self.cli("--run-trusted")
        self.assertEqual((response.returncode, response.stderr), (0, ""))
        self.assertEqual(json.loads(response.stdout), {"resultMatches": True, "resultBytes": 17})
        self.expected.write_text('{"items":[0]}')
        response = self.cli("--run-trusted")
        self.assertEqual((response.returncode, response.stdout), (1, ""))
        self.assertEqual(response.stderr, "The saved result does not match the expected JSON.\n")

    def test_failed_report(self):
        for body in ("raise ValueError('hidden')", "return {'hidden':'x'*65536}", "return []"):
            self.module.write_text("def calculate(batch): " + body + "\n")
            response = self.cli("--run-trusted")
            self.assertEqual((response.returncode, response.stdout), (1, ""))
            self.assertTrue(response.stderr.startswith("The report failed."))
            self.assertNotIn("hidden", response.stderr)
            self.assertNotIn(str(self.module), response.stderr)

    def test_repeated_importable_call_uses_its_own_report(self):
        result = compare(self.module, self.input, self.expected, run_trusted=True)
        self.assertTrue(result["resultMatches"])
        with self.assertRaisesRegex(TrialError, "report failed"):
            compare(self.module, self.input, self.expected, function="dict", run_trusted=True)
        self.module.write_text("def calculate(batch): return {'items':[0]}\n")
        with self.assertRaisesRegex(TrialError, "does not match"):
            compare(self.module, self.input, self.expected, run_trusted=True)


if __name__ == "__main__":
    unittest.main()
