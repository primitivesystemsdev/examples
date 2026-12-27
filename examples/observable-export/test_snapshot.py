import json
from pathlib import Path
import sqlite3
import subprocess
import tempfile
import unittest
from zipfile import ZipFile

from snapshot import snapshot

WORKER = Path(__file__).resolve().parents[1] / "first-export" / "worker.mjs"


class SnapshotTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory(prefix="November queue ")
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.queue = self.root / "first-export.sqlite"
        self.data = self.root / "data"
        self.data.mkdir()

    def worker(self, *args):
        return subprocess.check_output(["node", WORKER, *args], cwd=self.root, timeout=15)

    def test_pick_up_only_the_finished_snapshot(self):
        self.worker("request", "november", "2026-11")
        self.worker("request", "december", "2026-12")
        with self.assertRaises(ValueError):
            snapshot(self.queue, self.data)
        self.assertEqual(list(self.data.iterdir()), [])

        self.worker("work", "november")  # Ignore the completion reply.
        receipt = json.loads(self.worker("status", "november"))
        before = self.queue.read_bytes()
        output = snapshot(self.queue, self.data)
        with ZipFile(output) as archive:
            self.assertEqual(archive.namelist(), ["sales.csv", "receipt.json"])
            self.assertEqual(archive.read("sales.csv"), self.worker("csv", "november"))
            self.assertEqual(json.loads(archive.read("receipt.json")), {
                key: receipt[key] for key in ("id", "month", "status", "bytes", "sha256")
            })
        with self.assertRaises(ValueError):
            snapshot(self.queue, self.data)
        self.assertEqual(json.loads(self.worker("status", "december"))["status"], "pending")
        self.assertEqual(self.queue.read_bytes(), before)

    def test_same_length_edit_never_reaches_the_site(self):
        self.worker("request", "november", "2026-11")
        self.worker("work", "november")
        db = sqlite3.connect(self.queue)
        try:
            db.execute("UPDATE exports SET csv = 'A' || substr(csv, 2)")
            db.commit()
        finally:
            db.close()
        with self.assertRaisesRegex(ValueError, "differs from the receipt"):
            snapshot(self.queue, self.data)
        self.assertEqual(list(self.data.iterdir()), [])


if __name__ == "__main__":
    unittest.main()
