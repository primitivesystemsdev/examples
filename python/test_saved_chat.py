"""Run with python3 -EBS test_saved_chat.py. No agent packages or network."""

import json
import subprocess
import sys
import unittest
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory

from first_worker import local
from forecasts import connect, record_stock, start
from inventory_api import Stopped

SCRIPT = Path(__file__).with_name("local_chat.py")


class SavedChatTest(unittest.TestCase):
    def setUp(self):
        self.path = Path(self.enterContext(TemporaryDirectory())).resolve() / "demo shop.sqlite"
        self.revision = local.init(self.path)

    def read(self, *extra, error=False):
        before = self.path.read_bytes() if self.path.exists() else None
        result = subprocess.run(
            [sys.executable, "-EBS", str(SCRIPT), "read", str(self.path),
             self.revision, "--saved-only", *extra],
            capture_output=True, text=True, timeout=10,
        )
        self.assertEqual(self.path.read_bytes() if self.path.exists() else None, before)
        if error:
            self.assertNotEqual(result.returncode, 0)
            self.assertEqual(result.stdout, "")
            self.assertNotIn(self.revision, result.stderr)
            return
        self.assertEqual(result.returncode, 0, result.stderr)
        return json.loads(result.stdout)

    def test_no_refresh_or_counts(self):
        self.assertEqual(self.read(), {"state": "ready"})
        local.approve(self.path, self.revision)
        local.work(self.path, self.revision)
        self.assertEqual(self.read(), {"state": "pending"})
        local.status(self.path, self.revision)
        self.assertEqual(self.read(), {"state": "succeeded"})
        self.read("--share-counts", error=True)

    def test_unconfirmed_is_never_retried(self):
        with closing(connect(self.path)) as db, self.assertRaises(Stopped):
            start(db, local.LocalJob(self.path, lose_reply=True), 1, self.revision)
        self.assertEqual(self.read(), {"state": "unconfirmed"})

    def test_missing_store_other_owner_and_stale_revision(self):
        with closing(connect(self.path)) as db:
            other = record_stock(db, 2, 1, 300, local.TARGET)
        self.read(error=True)
        self.revision = other
        self.read(error=True)
        self.path = self.path.with_name("missing")
        self.read(error=True)

    def test_wrong_demo_or_target(self):
        with closing(connect(self.path)) as db:
            db.execute("UPDATE forecasts SET units = 301")
            self.read(error=True)
            db.execute("UPDATE forecasts SET units = 300, workspace = ?", ("ws_" + "9" * 32,))
            self.read(error=True)

    def test_mismatched_calculation(self):
        with closing(connect(self.path)) as db:
            db.execute("UPDATE demo_source SET digest = NULL")
        self.read(error=True)


if __name__ == "__main__":
    unittest.main()
