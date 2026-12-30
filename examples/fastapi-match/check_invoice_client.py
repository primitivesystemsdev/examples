"""Run with a reviewed, unmodified 0.0.10 invoice-demo directory."""

import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from types import SimpleNamespace
import unittest
from uuid import UUID

from fastapi import FastAPI, Response
from fastapi.testclient import TestClient

if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Pass the reviewed invoice-demo directory.")
    demo = Path(sys.argv.pop()).resolve(strict=True)
    if not (demo / "invoice_csv.py").is_file() or not (demo / "report_jobs").is_dir():
        raise SystemExit("Expected both generated routes in invoice-demo.")
    sys.path[:0] = [str(demo), str(Path(__file__).resolve().parent)]

from invoice_client import Stop, march_csv
from invoice_csv import INVOICES, invoice_downloads
from report_jobs.jobs import Jobs
from report_jobs.routes import reports

MATCH = {"invoices": [50, 75, 100], "payment": 125}
DOWNLOAD = "/api/reports/march/download.csv"


class MarchTest(unittest.TestCase):
    def setUp(self):
        root = Path(self.enterContext(TemporaryDirectory())).resolve()
        self.folder = root / "client"
        self.folder.mkdir(mode=0o700)
        self.output = self.folder / "invoice-match.csv"
        self.db = root / "jobs.sqlite"
        Jobs(self.db).init()
        self.identity = 7

    def owner(self):
        return self.identity

    def app(self, *, approve=False, override=None):
        app = FastAPI()

        def allowed(owner, key, revision, batch):
            return approve and (owner, key, revision, batch) == (7, "march", INVOICES, MATCH)

        def original(owner, key):
            return MATCH if (owner, key) == (7, "march") else None

        if override:
            app.get(DOWNLOAD)(override)
        app.include_router(reports(self.db, self.owner, allowed), prefix="/api")
        app.include_router(invoice_downloads(self.db, self.owner, original), prefix="/api")
        return TestClient(app)

    def test_lost_reply_then_reopen(self):
        with self.app(approve=True) as api:
            sent = []

            def drop(method, path, **kwargs):
                record = json.loads((self.folder / "invoice-request.json").read_bytes())
                sent.append((method, record["id"], api.request(method, path, **kwargs).status_code))
                raise TimeoutError("private transport detail")

            with self.assertRaisesRegex(Stop, "^Reply lost") as error:
                march_csv(drop, self.owner, self.folder, submit=True)
            self.assertNotIn("private transport detail", str(error.exception))
            self.assertEqual(sent, [("POST", "march", 202)])

        with self.app() as api:
            with self.assertRaisesRegex(Stop, "Prior files"):
                march_csv(api.request, self.owner, self.folder, submit=True)
            self.identity = UUID(int=7)
            with self.assertRaisesRegex(Stop, "original account"):
                march_csv(api.request, self.owner, self.folder)
            self.identity = 7
            self.assertEqual(march_csv(api.request, self.owner, self.folder), "pending")
            self.assertFalse(self.output.exists())

        self.assertTrue(Jobs(self.db).work_approved(7, "march", INVOICES, MATCH))
        with self.app() as api:
            self.assertEqual(march_csv(api.request, self.owner, self.folder), "saved")
            self.assertEqual(self.output.read_bytes(), b"payment_cents,matched,minimum_invoices\r\n125,yes,2\r\n")
            self.assertEqual(march_csv(api.request, self.owner, self.folder), "verified")
            receipt = self.folder / "receipt.json"
            self.assertEqual(json.loads(receipt.read_bytes())["result"], {"minimumInvoices": 2})
            body = receipt.read_bytes()
            receipt.write_bytes(b"earlier receipt")
            with self.assertRaisesRegex(Stop, "receipt differs"):
                march_csv(api.request, self.owner, self.folder)
            self.assertEqual(receipt.read_bytes(), b"earlier receipt")
            receipt.write_bytes(body)
            self.output.write_bytes(b"earlier copy")
            with self.assertRaisesRegex(Stop, "differs"):
                march_csv(api.request, self.owner, self.folder)
            self.assertEqual(self.output.read_bytes(), b"earlier copy")

    def test_wrong_batch_or_switch_during_poll(self):
        with self.app(approve=True) as api:
            self.assertEqual(march_csv(api.request, self.owner, self.folder, submit=True), "pending")
            self.assertTrue(Jobs(self.db).work_approved(7, "march", INVOICES, MATCH))

            def stale(method, path, **kwargs):
                reply = api.request(method, path, **kwargs)
                altered = {**reply.json(), "inputSha256": "0" * 64}
                return SimpleNamespace(status_code=200, history=[], headers=reply.headers,
                                       content=json.dumps(altered).encode())

            with self.assertRaisesRegex(Stop, "Receipt does not match"):
                march_csv(stale, self.owner, self.folder)

            def switch(method, path, **kwargs):
                response = api.request(method, path, **kwargs)
                self.identity = 8
                return response

            with self.assertRaisesRegex(Stop, "Account changed"):
                march_csv(switch, self.owner, self.folder)
            self.assertFalse(self.output.exists())

    def test_bad_download(self):
        with self.app(approve=True) as api:
            self.assertEqual(march_csv(api.request, self.owner, self.folder, submit=True), "pending")
        self.assertTrue(Jobs(self.db).work_approved(7, "march", INVOICES, MATCH))
        for status in (307, 409, 200):
            def wrong():
                return Response(
                    b"payment_cents,matched,minimum_invoices\r\n126,yes,2\r\n",
                    status_code=status, media_type="text/csv",
                    headers={"Cache-Control": "no-store", "Location": "/unexpected",
                             "Content-Disposition": 'attachment; filename="invoice-match.csv"'},
                )

            with self.subTest(status=status), self.app(override=wrong) as api:
                seen = []
                api.event_hooks["request"].append(lambda req: seen.append((req.method, req.url.path)))
                reason = "Unexpected invoice CSV" if status == 200 else "Unexpected reply"
                with self.assertRaisesRegex(Stop, reason):
                    march_csv(api.request, self.owner, self.folder)
                self.assertEqual(seen, [("GET", "/api/reports/march"), ("GET", DOWNLOAD)])
                self.assertFalse(self.output.exists())
                self.assertFalse((self.folder / "receipt.json").exists())


if __name__ == "__main__":
    unittest.main(verbosity=2)
