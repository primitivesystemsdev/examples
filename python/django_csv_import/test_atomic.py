from hashlib import sha256
from unittest.mock import patch

from django.contrib.auth.models import User
from django.test import TestCase

from . import jobs
from .models import InvoiceLine, Upload

RAW = b"reference,invoice,cents,target\nmarch,A,50,125\nmarch,B,75,125\n"


class AtomicImportTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="north")
        self.upload = Upload.objects.create(
            owner=self.user, request_id="day-1", payload=RAW,
            digest=sha256(RAW).hexdigest(), revision=jobs.REVISION,
        )

    def receipt(self):
        return Upload.objects.values_list("state", "rows", "summary").get()

    def assert_imported(self):
        self.assertEqual(
            list(Upload.objects.values_list("state", "summary")), [("ready", {"march": 2})])
        lines = InvoiceLine.objects.order_by("invoice").values_list(
            "upload_id", "reference", "invoice", "cents", "target")
        self.assertEqual(list(lines), [
            (self.upload.pk, "march", "A", 50, 125),
            (self.upload.pk, "march", "B", 75, 125),
        ])

    def snapshot(self):
        return self.receipt(), set(InvoiceLine.objects.values_list("pk", flat=True))

    def test_failure_after_insert_rolls_back_then_retry_commits_once(self):
        insert = jobs.insert_rows

        def insert_then_fail(upload, rows):
            insert(upload, rows)
            self.assertEqual(InvoiceLine.objects.count(), 2)
            self.assertEqual(self.receipt(), ("writing", 0, None))
            raise RuntimeError("after insert")

        with patch.object(jobs, "insert_rows", side_effect=insert_then_fail) as failing:
            with self.assertRaisesMessage(RuntimeError, "after insert"):
                jobs.work_one()
        failing.assert_called_once()
        self.assertEqual(self.snapshot(), (("pending", 0, None), set()))

        self.assertEqual(jobs.work_one(), "ready")
        self.assert_imported()
        committed = self.snapshot()
        self.assertEqual(jobs.work_one(), "idle")
        self.assertEqual(self.snapshot(), committed)

    def test_worker_loses_to_concurrent_winner(self):
        summarize = jobs._summary
        won = []

        def let_winner_finish(rows):
            summary = summarize(rows)
            with patch.object(jobs, "_summary", summarize):
                jobs.work_one()
            self.assert_imported()
            won.append(self.snapshot())
            return summary

        with patch.object(jobs, "_summary", side_effect=let_winner_finish) as outer:
            self.assertEqual(jobs.work_one(), "changed")
        outer.assert_called_once()
        self.assert_imported()
        self.assertEqual([self.snapshot()], won)

    def test_older_revision_stays_pending(self):
        Upload.objects.update(revision="old")
        self.assertEqual(jobs.work_one(), "idle")
        self.assertEqual(self.snapshot(), (("pending", 0, None), set()))
