"""Synthetic, offline tests. Run python3 -EsB -m unittest -v check_invoice_upload."""

import threading
import unittest
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import AsyncMock, patch

from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from report_jobs.jobs import REVISION, Jobs, encode
from invoice_upload import MAX_BYTES, invoice_uploads, parse_batch

KEY = "march"
URL = f"/invoice-uploads/{KEY}"
PREFIX = b"kind,cents\npayment,125\ninvoice,50\n"
CSV = PREFIX + b"invoice,75\n"


def part(data, more=False):
    return {"type": "http.request", "body": data, "more_body": more}


async def raw_post(app, *messages):
    """Drive ASGI directly to control how the upload ends. Return the status."""
    scope = {"type": "http", "asgi": {"version": "3.0"}, "http_version": "1.1", "path": URL,
             "method": "POST", "query_string": b"", "headers": [(b"content-type", b"text/csv")]}
    send = AsyncMock()
    await app(scope, AsyncMock(side_effect=messages), send)
    return send.call_args_list[0].args[0]["status"]


class InvoiceUploadTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        folder = TemporaryDirectory()  # Private to this user.
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name).resolve() / "jobs.sqlite"
        Jobs(self.path).init()
        self.grants = set()

    def approve(self, data, owner=1):
        self.grants.add((owner, KEY, REVISION, sha256(data).hexdigest()))

    def app(self, owner=1):
        app = FastAPI()
        app.include_router(invoice_uploads(
            self.path, lambda: owner, lambda *request: request in self.grants))
        return app

    async def call(self, method, owner=1, **kwargs):
        """Use a new app for every request and check that no reply is cacheable."""
        transport = ASGITransport(app=self.app(owner))
        async with AsyncClient(transport=transport, base_url="http://test") as api:
            reply = await api.request(method, URL, **kwargs)
        self.assertEqual(reply.headers["cache-control"], "no-store")
        return reply

    async def post(self, data, owner=1, media_type="text/csv"):
        return await self.call("POST", owner, content=data, headers={"Content-Type": media_type})

    def assert_jobs(self, count):
        with Jobs(self.path).connect("ro") as db:
            self.assertEqual(db.execute("SELECT count(*) FROM app_jobs").fetchone()[0], count)

    async def test_valid_truncated_prefix_never_creates_work(self):
        self.assertEqual(parse_batch(PREFIX), {"invoices": [50], "payment": 125})
        self.approve(CSV)
        # A proxy could present the prefix as a complete body. The digest stops it.
        self.assertEqual((await self.post(PREFIX)).status_code, 403)
        # Even an approved prefix is refused if the upload was interrupted.
        self.approve(PREFIX)
        status = await raw_post(self.app(), part(PREFIX, more=True), {"type": "http.disconnect"})
        self.assertEqual(status, 400)
        self.assert_jobs(0)

    async def test_bytes_in_multiple_chunks_and_a_changed_approval(self):
        self.approve(CSV)
        saved = await raw_post(self.app(), part(PREFIX, more=True), part(CSV[len(PREFIX):]))
        self.assertEqual(saved, 202)
        previous = (await self.call("GET")).json()
        other = CSV.replace(b"75", b"90")
        self.grants.clear()
        self.approve(other)
        self.assertEqual((await self.post(other)).status_code, 409)
        self.assertEqual((await self.call("GET")).json(), previous)
        self.assert_jobs(1)

    async def test_receipt_path_and_openapi(self):
        self.approve(CSV)
        saved = await self.post(CSV)
        self.assertEqual(saved.status_code, 202)
        self.assertEqual(saved.headers["location"], "./march")
        route = self.app().openapi()["paths"]["/invoice-uploads/{key}"]["post"]
        self.assertEqual(list(route["requestBody"]["content"]), ["text/csv"])
        self.assertEqual((await self.call("GET")).json(), saved.json())

    async def test_excessive_bytes_stop_the_read(self):
        full = b"x" * MAX_BYTES
        self.approve(full + b"x")
        # There is no third message, so another read would raise an error.
        self.assertEqual(await raw_post(self.app(), part(full, True), part(b"x", True)), 413)
        self.assertEqual((await self.post(full)).status_code, 403)  # Within the size limit.
        self.assert_jobs(0)

    async def test_approval_and_owner_are_required(self):
        self.assertEqual((await self.post(CSV)).status_code, 403)
        self.approve(CSV)
        self.assertEqual((await self.post(CSV, owner=2)).status_code, 403)
        self.assert_jobs(0)
        self.assertEqual((await self.post(CSV)).status_code, 202)
        self.assertEqual((await self.call("GET", owner=2)).status_code, 404)
        self.assertEqual((await self.call("GET", owner="1")).status_code, 403)

    async def test_approved_file_must_still_be_valid(self):
        for data in (
            b"", b"kind,cents\ninvoice,50\n", CSV + b"payment,125\n", CSV + b"\n",
            CSV + b"invoice,+5\n", CSV + b"invoice,250001\n", CSV + b"invoice,1,2\n",
            CSV + b'invoice,"5', CSV + b"\xff", PREFIX + b"invoice,1\n" * 100,
        ):
            with self.subTest(data=data[-20:]):
                self.approve(data)
                self.assertEqual((await self.post(data)).status_code, 422)
        self.approve(CSV)
        self.assertEqual((await self.post(CSV, media_type="text/plain")).status_code, 415)
        self.assert_jobs(0)

    async def test_file_and_input_digests_are_distinct(self):
        self.approve(CSV)
        first = await self.post(CSV)
        crlf = CSV.replace(b"\n", b"\r\n")
        self.assertEqual((await self.post(crlf)).status_code, 403)  # Different bytes.
        self.approve(crlf)
        self.assertEqual((await self.post(crlf)).json(), first.json())  # Same input.
        self.approve(PREFIX)
        self.assertEqual((await self.post(PREFIX)).status_code, 409)

    async def test_lost_reply_then_finish_without_fastapi(self):
        self.approve(CSV)
        await raw_post(self.app(), part(CSV))  # Ignore the reply as if it were lost.
        self.grants.clear()  # Recovery needs the owner, not another approval.
        batch = {"invoices": [50, 75], "payment": 125}
        pending = {"id": KEY, "revision": REVISION, "state": "pending",
                   "inputSha256": sha256(encode(batch).encode()).hexdigest()}
        self.assertEqual((await self.call("GET")).json(), pending)
        # No app is in use here. The worker needs only the saved queue.
        worker = Jobs(self.path)
        self.assertTrue(worker.work_one())
        done = {**pending, "state": "succeeded", "result": {"minimumInvoices": 2}}
        self.assertEqual((await self.call("GET")).json(), done)
        self.approve(CSV)
        replay = await self.post(CSV)
        self.assertEqual((replay.status_code, replay.json()), (200, done))
        self.assertFalse(worker.work_one())
        self.assert_jobs(1)

    async def test_sqlite_stays_off_the_event_loop(self):
        self.approve(CSV)
        threads, connect = [], Jobs.connect

        def record(jobs, mode="rw"):
            threads.append(threading.get_ident())
            return connect(jobs, mode)

        with patch.object(Jobs, "connect", record):
            await self.post(CSV)
            await self.call("GET")
        self.assertEqual(len(threads), 2)
        self.assertNotIn(threading.get_ident(), threads)
