"""Run python3 -m unittest test_invoice_widget from python/ with ipywidgets 8."""

import sqlite3
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from first_worker.app_jobs.jobs import Jobs
from invoice_widget import invoice_match


class InvoiceWidgetTest(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.database = Path(folder.name) / "jobs.sqlite"
        self.jobs = Jobs(self.database)

    def test_reload_after_lost_reply(self):
        self.jobs.init()
        buttons, status = invoice_match(self.database).children
        other, _ = invoice_match(self.database).children
        stale, _ = invoice_match(self.database).children
        self.assertIsNone(self.jobs.read(1, "march"))
        submit = Jobs.submit

        def lose_reply(*args):
            submit(*args)
            raise sqlite3.OperationalError("Reply lost after commit")

        with patch.object(Jobs, "submit", lose_reply):
            buttons.children[0].click()
        self.assertIn("unclear", status.value)

        # A different queue at the same path must not enable a second submission.
        original = self.database.rename(self.database.with_name("original.sqlite"))
        self.jobs.init()
        buttons.children[1].click()
        self.assertIn("Queue changed", status.value)
        self.assertTrue(buttons.children[0].disabled)
        stale.children[0].click()
        self.assertIsNone(self.jobs.read(1, "march"))

        self.database.rename(self.database.with_name("replacement.sqlite"))
        original.rename(self.database)
        buttons.children[1].click()
        self.assertIn("Pending", status.value)
        other.children[0].click()  # The other tab still offered the same request.
        self.assertTrue(self.jobs.work_one())
        self.assertFalse(self.jobs.work_one())
        reopened, answer = invoice_match(self.database).children
        self.assertTrue(reopened.children[0].disabled)
        self.assertEqual(answer.value, "Complete. Fewest invoices: 2")
        buttons.children[1].click()
        self.assertEqual(status.value, answer.value)

    def test_missing_queue_or_different_input(self):
        controls, _ = invoice_match(self.database).children
        self.assertTrue(controls.children[0].disabled)
        self.assertFalse(self.database.exists())
        self.jobs.init()
        self.jobs.submit(1, "march", {"payment": 125, "invoices": [125]})
        self.assertTrue(self.jobs.work_one())
        controls, answer = invoice_match(self.database).children
        self.assertTrue(controls.children[0].disabled)
        self.assertIn("Different input", answer.value)
