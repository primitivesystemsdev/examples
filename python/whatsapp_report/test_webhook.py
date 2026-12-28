"""Run from python/ with python -m unittest -v whatsapp_report.test_webhook."""

import sqlite3
import subprocess
import sys
import unittest
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree

from werkzeug.datastructures import MultiDict

from first_worker.app_jobs.jobs import Jobs

from .demo import ACCOUNT, KEY, RECIPIENT, SENDER, client, headers, message
from .webhook import Report


class WhatsAppReport(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / "reports.sqlite"
        self.jobs = Jobs(self.path)
        self.jobs.init()
        self.grants = {SENDER: Report(7, 42, 125, (50, 75, 100))}
        self.checks = []
        self.save = {**message("match a7", 1), "ProfileName": "Synthetic Fixture"}
        self.read = message("status a7", 2)

    def authorize(self, sender, action, code, revision):
        self.checks.append((sender, action, code, revision))
        if code == "a7":
            return self.grants.get(sender)

    def post(self, form, status=200, signed=None):
        # A fresh app every time. The only shared job state is the file.
        response = client(self.path, self.authorize).post(
            "/whatsapp", data=form, headers=headers(form) if signed is None else signed
        )
        self.assertEqual(response.status_code, status)
        if status != 200:
            self.assertEqual(response.data, b"")
            return
        self.assertEqual(response.mimetype, "text/xml")
        self.assertEqual(response.headers["Cache-Control"], "no-store")
        root = ElementTree.fromstring(response.data)
        self.assertEqual(root.tag, "Response")
        self.assertIn([item.tag for item in root], [[], ["Message"]])
        return root.findtext("Message")

    def test_lost_reply_redelivery_and_new_message(self):
        self.assertIn("No saved", self.post(self.read))
        self.assertIsNone(self.jobs.read(7, "whatsapp-42"))
        self.post(self.save)  # Discard the first reply.
        self.assertIn("pending", self.post(self.read))
        self.assertIsNone(self.post(self.save))
        self.assertIsNone(self.post(message("match a7", 3)))
        self.assertEqual(self.checks[-1], (SENDER, "match", "a7", self.jobs.revision))
        subprocess.run(
            [sys.executable, "-EBS", "-m", "first_worker.app_jobs", "work", str(self.path)],
            env={}, check=True, capture_output=True,
        )
        self.assertIsNone(self.post(self.save))
        before = self.path.read_bytes()
        self.assertEqual(self.post(message("status a7", 4)), "The smallest match uses 2 invoices.")
        self.assertEqual(before, self.path.read_bytes())
        self.assertFalse(self.jobs.work_one())
        for value in [SENDER, RECIPIENT, ACCOUNT, KEY, self.save["MessageSid"],
                      self.save["Body"], self.save["ProfileName"]]:
            self.assertNotIn(value.encode(), before)

    def test_another_owner_and_revoked_access(self):
        self.post(self.save)
        self.assertTrue(self.jobs.work_one())
        other = "whatsapp:+12025550102"
        self.grants[other] = Report(8, 42, 80, (50, 50))
        self.assertIn("No saved", self.post({**self.read, "From": other}))
        self.post({**self.save, "From": other})
        self.assertTrue(self.jobs.work_one())
        self.assertIn("No combination", self.post({**self.read, "From": other}))
        del self.grants[SENDER]
        self.assertIsNone(self.post(self.read))
        self.assertIsNone(self.post(self.save))
        self.assertFalse(self.jobs.work_one())

    def test_recheck_batch_and_calculation_version(self):
        self.post(self.save)
        self.assertTrue(self.jobs.work_one())
        self.grants[SENDER] = Report(7, 42, 125, (125,))
        self.post(self.read, 409)
        self.post(self.save, 409)
        self.grants[SENDER] = Report(8, 42, 125, (125,))
        self.jobs.revision = "old-calculation"
        self.jobs.submit(8, "whatsapp-42", self.grants[SENDER].batch())
        self.post(self.read, 409)
        self.post(self.save, 409)

    def test_verify_the_full_form_and_destination_before_authorizing(self):
        self.post(self.save, 403, {})
        self.post(self.save, 403, headers(self.read))
        wrong_key = headers(self.save)
        wrong_key["X-Twilio-Webhooks-Signature-Settings"] = "key=other,algorithm=HMAC_SHA256"
        self.post(self.save, 403, wrong_key)
        self.post({**self.save, "ExtraField": "changed"}, 403, headers(self.save))
        self.post({**self.save, "AccountSid": "AC" + "1" * 32}, 403)
        self.post({**self.save, "To": SENDER}, 403)
        repeated = MultiDict(self.save)
        repeated.add("Body", "match a7")
        self.post(repeated, 400)
        for fields in (
            {"From": "+12025550101"}, {"NumMedia": "1"}, {"Body": "match a7 extra"},
            {"MessageSid": ""}, {"OptOutType": "STOP"}, {"ButtonPayload": "click"},
        ):
            self.assertIsNone(self.post({**self.save, **fields}))
        self.assertEqual(self.checks, [])
        self.assertIsNone(self.jobs.read(7, "whatsapp-42"))

    def test_never_save_invalid_app_data(self):
        for value in (0, -1, True, 250_001):
            self.grants[SENDER] = Report(7, 42, value, (50, 75))
            self.post(self.save, 503)
        self.assertIsNone(self.jobs.read(7, "whatsapp-42"))

    def test_no_acknowledgement_when_storage_is_unavailable(self):
        with closing(sqlite3.connect(self.path)) as writer:
            writer.execute("BEGIN IMMEDIATE")
            self.post(self.save, 503)
        self.assertIsNone(self.jobs.read(7, "whatsapp-42"))
        self.path.unlink()
        self.post(self.save, 503)
        self.post(self.read, 503)
        self.assertFalse(self.path.exists())
