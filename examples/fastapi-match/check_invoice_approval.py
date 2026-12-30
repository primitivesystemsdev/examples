"""Offline check. Only this test supplies synthetic sign-in and approvals."""

import sqlite3
import sys
import unittest
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory
from uuid import UUID

from fastapi import FastAPI
from fastapi.testclient import TestClient

if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Pass the reviewed invoice-demo directory.")
    demo = Path(sys.argv.pop()).resolve(strict=True)
    sys.path[:0] = [str(Path(__file__).resolve().parent), str(demo)]

from invoice_approval import SCHEMA, InvoiceReports, record_approval
from invoice_csv import INVOICES
from report_jobs.jobs import Conflict, Jobs

REPORT = "/api/reports/march"
DOWNLOAD = REPORT + "/download.csv"
MATCH = {"invoices": [50, 75, 100], "payment": 125}
OTHER = {**MATCH, "payment": 126}
EARLIER = UUID(int=7)


class ApprovalTest(unittest.TestCase):
    def setUp(self):
        root = Path(self.enterContext(TemporaryDirectory())).resolve()
        self.queue = root / "jobs.sqlite"
        self.database = root / "app.sqlite"
        Jobs(self.queue).init()
        with closing(sqlite3.connect(self.database)) as db, db:
            db.execute(SCHEMA)
            record_approval(db, EARLIER, "march", INVOICES, OTHER)
            record_approval(db, 7, "march", INVOICES, MATCH)

    def open_app(self, owner, **options):
        app = FastAPI()
        InvoiceReports(self.database, self.queue).mount(app, lambda: owner)
        return TestClient(app, **options)

    def test_only_committed_approvals_count(self):
        with closing(sqlite3.connect(self.database)) as db:
            with self.assertRaises(ValueError):
                record_approval(db, 9, "march", "old", MATCH)
            record_approval(db, 9, "march", INVOICES, MATCH)
            db.rollback()
        with self.open_app(9) as api:
            self.assertEqual(api.post(REPORT, json=MATCH).status_code, 403)
            self.assertEqual(api.get(REPORT).status_code, 404)

    def test_reopen(self):
        with closing(sqlite3.connect(self.database)) as db, db:
            with self.assertRaises(sqlite3.IntegrityError):
                record_approval(db, 7, "march", INVOICES, OTHER)
        with self.open_app(EARLIER) as api:
            self.assertEqual(api.post(REPORT, json=OTHER).status_code, 202)
        with self.open_app(7) as api:
            self.assertEqual(api.get(REPORT).status_code, 404)
            self.assertEqual(api.post(REPORT, json=OTHER).status_code, 403)
            self.assertEqual(api.post(REPORT, json=MATCH).status_code, 202)  # Discard the body.

        before = self.database.read_bytes(), self.queue.read_bytes()
        with self.open_app(7) as api:
            receipt = api.get(REPORT).json()
            self.assertEqual((receipt["id"], receipt["state"]), ("march", "pending"))
            self.assertEqual(api.get(DOWNLOAD).status_code, 409)
        self.assertEqual(before, (self.database.read_bytes(), self.queue.read_bytes()))

        worker = InvoiceReports(self.database, self.queue)
        self.assertTrue(worker.finish(7, "march"))
        self.assertFalse(worker.finish(7, "march"))
        with self.open_app(7) as api:
            self.assertEqual(api.get(DOWNLOAD).content,
                             b"payment_cents,matched,minimum_invoices\r\n125,yes,2\r\n")
            self.assertEqual(api.post(REPORT, json=MATCH).status_code, 403)
        with self.open_app(EARLIER) as api:
            self.assertEqual(api.get(REPORT).json()["state"], "pending")
            self.assertEqual(api.get(DOWNLOAD).status_code, 409)

    def test_interrupted_before_queue_write(self):
        with self.open_app(7, raise_server_exceptions=False) as api:
            offline = self.queue.rename(self.queue.with_suffix(".offline"))
            try:
                self.assertEqual(api.post(REPORT, json=MATCH).status_code, 500)
                self.assertFalse(self.queue.exists())
            finally:
                offline.rename(self.queue)

        with self.open_app(7) as api:
            self.assertEqual(api.get(REPORT).status_code, 404)
            # Deliberate negative test. A real caller must stop at the missing receipt.
            self.assertEqual(api.post(REPORT, json=MATCH).status_code, 403)
        with self.assertRaises(Conflict):
            InvoiceReports(self.database, self.queue).finish(7, "march")


if __name__ == "__main__":
    unittest.main(verbosity=2)
