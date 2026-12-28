import hashlib
import tempfile
import unittest
from dataclasses import replace
from pathlib import Path

from first_worker.app_jobs.jobs import Jobs, encode
from pydantic import ValidationError

from report_tool import CheckReport, InvoiceReportTool, ReportStatus, Selection


class ReportTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.jobs = Jobs(Path(directory.name) / "private.sqlite")
        self.batch = {"invoices": [50, 75, 100], "payment": 125}
        digest = hashlib.sha256(encode(self.batch).encode()).hexdigest()
        self.selection = Selection(11, "march", self.jobs.revision, digest)
        self.tool = InvoiceReportTool(self.jobs, lambda: self.selection)

    def check(self):
        status = self.tool.run(self.tool.input_schema.model_validate_json("{}"))
        return status.model_dump(exclude_none=True)

    def test_only_empty_arguments(self):
        self.assertIs(self.tool.input_schema, CheckReport)
        self.assertIs(self.tool.output_schema, ReportStatus)
        self.assertEqual(self.tool.tool_name, "check_invoice_report")
        for key in ["database", "owner", "key", "share_answer", "work"]:
            with self.assertRaises(ValidationError):
                self.tool.input_schema.model_validate({key: 1})

    def test_owner_isolation_and_revocation(self):
        self.jobs.init()
        self.jobs.submit(11, "march", self.batch)  # Drop the reply.
        self.jobs.submit(12, "march", {"invoices": [125], "payment": 125})
        self.jobs.work_request(12, "march")
        self.assertEqual(self.check(), {"state": "pending"})
        self.assertTrue(self.jobs.work_request(11, "march"))
        self.assertEqual(self.check(), {"state": "succeeded"})
        self.selection = replace(self.selection, share_answer=True)
        self.assertEqual(self.check(), {"state": "succeeded", "answer": 2})
        self.selection = None
        self.assertEqual(self.check(), {"state": "unavailable"})

    def test_missing_or_different_work(self):
        self.assertEqual(self.check(), {"state": "unavailable"})
        self.assertFalse(self.jobs.path.exists())
        self.jobs.init()
        self.jobs.submit(11, "march", self.batch)
        approved = self.selection
        for change in (
            {"owner": 12}, {"key": "april"}, {"revision": "old"}, {"input_sha256": "other"},
        ):
            self.selection = replace(approved, **change)
            self.assertEqual(self.check(), {"state": "unavailable"})
        self.assertEqual(self.jobs.read(11, "march")["state"], "pending")

    def test_no_combination(self):
        self.jobs.init()
        batch = {"invoices": [50], "payment": 100}
        digest = hashlib.sha256(encode(batch).encode()).hexdigest()
        self.selection = replace(self.selection, input_sha256=digest, share_answer=True)
        self.jobs.submit(11, "march", batch)
        self.jobs.work_request(11, "march")
        self.assertEqual(self.check(), {"state": "succeeded", "answer": "no_match"})


if __name__ == "__main__":
    unittest.main()
