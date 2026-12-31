"""Resume a signed-in download against a disposable TEST_REPORT_DSN."""

import unittest

from ..db import transaction
from . import test_routes
from .csv_reader import CsvReader, ExportError, TransportInterrupted
from .worker import work_one

RECEIPT = "/exports/daily-1"
FIRST = f"{RECEIPT}/parts/0"
SECOND = f"{RECEIPT}/parts/1"


class DailyDownloadTest(unittest.TestCase):
    def setUp(self):
        app = self.app = test_routes.DailyExportsTest()
        self.addCleanup(lambda: self.assertTrue(app.doCleanups()))
        app.setUp()
        app.seed_two_parts()  # One signed-in POST, response discarded. Only GET from here.
        self.assertEqual(app.call(200).json(), test_routes.PENDING)
        self.assertEqual(work_one(app.database), "ready")
        receipt = app.call(200).json()
        self.assertEqual((receipt["rows"], receipt["parts"]), (1001, 2))
        self.allowed = True
        self.calls = []
        self.reader = CsvReader("daily-1", receipt, self.get)
        self.expect_error("interrupted", kept=1)
        self.assertEqual(self.calls, [RECEIPT, FIRST, SECOND])

    def get(self, path, max_bytes):
        # Each call uses a fresh FastAPI app and checks the current owner's access.
        part = {RECEIPT: None, FIRST: 0, SECOND: 1}[path]
        self.calls.append(path)
        response = self.app.call(200 if self.allowed else 404, "GET", part=part, allowed=self.allowed)
        if path == SECOND and len(self.calls) == 3:
            raise TransportInterrupted  # The server replied but the bytes never arrived.
        if path == RECEIPT and response.status_code == 200:
            self.last_receipt = response.json()
        media = response.headers["Content-Type"].split(";")[0]
        body = response.content[:max_bytes + 1] if response.status_code == 200 else b""
        return response.status_code, media, response.headers.get("X-Part-Sha256"), body

    def expect_error(self, code, kept=0):
        with self.assertRaises(ExportError) as caught:
            self.reader.read()
        self.assertEqual(caught.exception.code, code)
        self.assertEqual(self.reader.verified_parts, kept)

    def test_revocation_blocks_resume_and_discard_stops_further_reads(self):
        self.allowed = False
        self.expect_error("rejected")
        self.reader.discard()
        self.expect_error("discarded")
        self.assertEqual(self.calls, [RECEIPT, FIRST, SECOND, RECEIPT])

    def test_expired_receipt_blocks_resume_before_cleanup(self):
        with transaction(self.app.database) as db:
            db.execute("UPDATE daily_exports SET expires_at = now() - interval '1 second'")
        self.expect_error("rejected")
        self.assertEqual(self.last_receipt, {"id": "daily-1", "state": "expired"})
        self.assertEqual(self.calls, [RECEIPT, FIRST, SECOND, RECEIPT])
