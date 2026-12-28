"""Exercise the local Python comparison without opening a real project."""

import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

SCRIPT = Path(__file__).resolve().with_name("worker.py")
sys.path.insert(0, str(SCRIPT.parents[2] / "python/first_worker"))
from app_jobs.jobs import Jobs  # noqa: E402


class WorkerTest(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.stage = self.root / "new stage"

    def run_stage(self, case, body=b""):
        return subprocess.run([sys.executable, "-ISB", SCRIPT, case, self.stage],
                              input=body, capture_output=True, timeout=30, cwd=self.root)

    def test_only_the_completed_sample_can_supply_the_pickup_result(self):
        database = self.root / "reports.sqlite"
        queue = Jobs(database)
        queue.init()
        batch = {"payment": 125, "invoices": [50, 75, 200]}
        pending = queue.submit(1, "november", batch)
        queue.work_request(1, "november")
        saved = queue.read(1, "november")
        original = database.read_bytes()

        for other in [pending, saved | {"id": "march"}, saved | {"revision": "0" * 64},
                      saved | {"inputSha256": "0" * 64}, saved | {"result": {"minimumInvoices": 1}},
                      saved | {"private": "sensitive"}]:
            rejected = self.run_stage("november", json.dumps(other).encode())
            self.assertNotEqual(rejected.returncode, 0)
            self.assertNotIn(b"sensitive", rejected.stdout + rejected.stderr)
            self.assertFalse(self.stage.exists())

        body = json.dumps(saved).encode()
        for invalid in [b'{"id":"other",' + body[1:], b" " * 4096 + body, b"{"]:
            self.assertNotEqual(self.run_stage("november", invalid).returncode, 0)
            self.assertFalse(self.stage.exists())
        result = self.run_stage("november", body)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(json.loads((self.stage / "input.json").read_bytes()), batch)
        self.assertEqual(json.loads((self.stage / "result.json").read_bytes()), saved["result"])
        self.assertNotEqual(self.run_stage("measure").returncode, 0)
        self.assertEqual(database.read_bytes(), original)

    def test_measure_uses_a_known_larger_batch_without_a_queue(self):
        result = self.run_stage("measure")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(list(self.root.iterdir()), [self.stage])
        self.assertGreaterEqual(json.loads(result.stdout)["localCalculationMs"], 0)
        sample = json.loads((self.stage / "input.json").read_bytes())
        self.assertEqual(sample, {"payment": 250_000, "invoices": [2_500] * 98 + [125_000] * 2})
        self.assertEqual((self.stage / "result.json").read_bytes(), b'{"minimumInvoices":2}')


if __name__ == "__main__":
    unittest.main()
