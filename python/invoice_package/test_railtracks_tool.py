"""From python/: python3 -EBS -m unittest invoice_package.test_railtracks_tool"""

import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from first_worker.app_jobs.jobs import Jobs
from invoice_package.__main__ import OWNER, PAYMENTS
from invoice_package.railtracks_tool import UNCONFIRMED, status_reader


class ExportStatusTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name).resolve() / "receipts.sqlite"
        self.jobs = Jobs(self.path)
        self.jobs.init()
        self.selection = self.jobs, OWNER, PAYMENTS
        self.read = status_reader(lambda: self.selection)

    def test_one_unmatched_payment_is_a_finished_check(self):
        for ref, batch in PAYMENTS.items():
            self.jobs.submit(OWNER, ref, batch)
        for n in (0, 1):
            before = self.path.read_bytes()
            self.assertEqual(json.loads(self.read()), {"state": "pending", "finished": n, "total": 2})
            self.assertEqual(self.path.read_bytes(), before)
            self.jobs.work_one()
        before = self.path.read_bytes()
        self.assertEqual(json.loads(self.read()), {"state": "ready", "total": 2, "unmatched": 1})
        self.assertEqual(self.path.read_bytes(), before)

    def test_incomplete_approval_or_revoked_access_hides_even_partial_counts(self):
        self.jobs.submit(OWNER, "A", PAYMENTS["A"])
        self.jobs.work_one()
        self.jobs.submit(2, "B", PAYMENTS["B"])
        self.assertEqual(self.read(), UNCONFIRMED)
        self.jobs.submit(OWNER, "B", PAYMENTS["B"])
        self.assertEqual(json.loads(self.read())["finished"], 1)
        with self.assertRaises(TypeError):
            self.read(owner=2)
        self.selection = None
        self.assertEqual(self.read(), UNCONFIRMED)

    def test_wrong_input_revision_or_invalid_count_blocks_the_report(self):
        for ref, batch in PAYMENTS.items():
            self.jobs.submit(OWNER, ref, batch)
        changed = {**PAYMENTS, "B": {"payment": 80, "invoices": [80]}}
        self.selection = self.jobs, OWNER, changed
        self.assertEqual(self.read(), UNCONFIRMED)
        self.selection = self.jobs, OWNER, PAYMENTS
        with patch.object(self.jobs, "revision", "different"):
            self.assertEqual(self.read(), UNCONFIRMED)
        receipt = self.jobs.read(OWNER, "B")
        receipt.update(state="succeeded", result={"minimumInvoices": True})
        with patch.object(self.jobs, "read", side_effect=[self.jobs.read(OWNER, "A"), receipt]):
            self.assertEqual(self.read(), UNCONFIRMED)

    def test_no_new_queue_and_no_private_errors(self):
        self.path.unlink()
        self.assertEqual(self.read(), UNCONFIRMED)
        self.assertFalse(self.path.exists())

        def denied():
            raise PermissionError("private account")

        self.assertEqual(status_reader(denied)(), UNCONFIRMED)
