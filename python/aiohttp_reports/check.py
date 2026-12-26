"""Run real aiohttp handlers over connected sockets without a listening port."""

import asyncio
import json
import socket
import subprocess
import sys
import unittest
from contextlib import asynccontextmanager
from pathlib import Path
from tempfile import TemporaryDirectory

from aiohttp import web

from first_worker.app_jobs.jobs import Jobs

from .app import create_app, demo_payment


@asynccontextmanager
async def running(app):
    runner = web.AppRunner(app, handler_cancellation=True, shutdown_timeout=1)
    await runner.setup()
    try:
        yield runner.server
    finally:
        await runner.cleanup()


async def request(server, method, path, *, disconnect=None, body=b""):
    accepted, client = socket.socketpair()
    accepted.setblocking(False)
    client.setblocking(False)
    loop = asyncio.get_running_loop()
    # asyncio takes ownership of each socket once the transport is established.
    try:
        transport, _ = await loop.connect_accepted_socket(server, accepted)
        reader, writer = await asyncio.open_connection(sock=client)
    except BaseException:
        accepted.close()
        client.close()
        raise
    try:
        headers = (
            f"{method} {path} HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n"
            f"Content-Length: {len(body)}\r\n\r\n"
        )
        writer.write(headers.encode("ascii") + body)
        await writer.drain()
        if disconnect is not None:
            await asyncio.wait_for(disconnect.wait(), 5)
            # Drop the connection at a known point in the handler.
            return
        raw = await asyncio.wait_for(reader.read(), 5)
        head, data = raw.split(b"\r\n\r\n", 1)
        status, *fields = head.decode("ascii").split("\r\n")
        response = dict(line.split(": ", 1) for line in fields)
        return int(status.split()[1]), response, data
    finally:
        writer.close()
        await writer.wait_closed()
        # Let the server see the peer disconnect before cleanup.
        if disconnect is None:
            transport.close()


class ReportTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name).resolve() / "my reports.sqlite"
        self.jobs = Jobs(self.path)
        self.jobs.init()

    def worker(self, key):
        result = subprocess.run(
            [sys.executable, "-EBS", "-m", "aiohttp_reports.worker",
             str(self.path), key],
            cwd=Path(__file__).resolve().parents[1],
            capture_output=True, text=True, timeout=10,
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        return result.stdout.strip()

    async def test_disconnect_before_approval_leaves_no_job(self):
        started, cancelled = asyncio.Event(), asyncio.Event()

        async def waiting_for_approval(request):
            started.set()
            try:
                await asyncio.Future()
            except asyncio.CancelledError:
                cancelled.set()
                raise

        async with running(create_app(self.path, waiting_for_approval)) as server:
            await request(server, "POST", "/reports/march", disconnect=started)
            await asyncio.wait_for(cancelled.wait(), 5)
        self.assertIsNone(self.jobs.read(1, "march"))

    async def test_disconnect_restart_and_download(self):
        ready, cancelled = asyncio.Event(), asyncio.Event()

        async def before_headers(request, response):
            if response.status == 202:
                ready.set()
                try:
                    await asyncio.Future()
                except asyncio.CancelledError:
                    cancelled.set()
                    raise

        app = create_app(self.path)
        app.on_response_prepare.append(before_headers)
        path = "/reports/march"
        async with running(app) as server:
            await request(server, "POST", path, disconnect=ready)
            await asyncio.wait_for(cancelled.wait(), 5)

        async with running(create_app(self.path)) as server:
            status, headers, body = await request(server, "GET", path)
            self.assertEqual(status, 202)
            self.assertEqual(json.loads(body)["state"], "pending")
            self.assertIn("no-store", headers["Cache-Control"])
            retry, headers, replay = await request(server, "POST", path)
            self.assertEqual((retry, headers["Location"], replay), (202, path, body))
            pending = await request(server, "GET", path + "/report.csv")
            self.assertEqual((pending[0], pending[2]), (202, body))

        # No aiohttp application is running while the worker calculates.
        self.assertEqual(self.worker("march"), "Saved a result.")
        async with running(create_app(self.path)) as server:
            status, headers, csv = await request(server, "GET", path + "/report.csv")
            self.assertEqual(status, 200)
            expected = b"payment_id,payment_cents,minimum_invoices\nmarch,125,2\n"
            self.assertEqual(csv, expected)
            self.assertIn("no-store", headers["Cache-Control"])
            self.assertTrue(headers["Content-Type"].startswith("text/csv"))
            status, _, completed = await request(server, "POST", path)
            self.assertEqual(status, 200)
            self.assertEqual(json.loads(completed)["result"], {"minimumInvoices": 2})
        self.assertEqual(self.worker("march"), "Already complete.")
        with self.jobs.connect("ro") as db:
            count = db.execute("SELECT count(*) FROM app_jobs").fetchone()
            self.assertEqual(count, (1,))

    async def test_no_match_and_unavailable_queue(self):
        path = "/reports/may"
        async with running(create_app(self.path)) as server:
            self.assertEqual((await request(server, "POST", path))[0], 202)
        self.worker("may")
        async with running(create_app(self.path)) as server:
            code, _, csv = await request(server, "GET", path + "/report.csv")
            self.assertEqual(code, 200)
            self.assertTrue(csv.endswith(b"may,125,no match\n"))
        missing = self.path.with_name("missing.db")
        async with running(create_app(missing)) as server:
            for method in ("GET", "POST"):
                self.assertEqual((await request(server, method, path))[0], 503)
        self.assertFalse(missing.exists())

    async def test_invalid_approval_never_queues(self):
        valid = {"payment": 125, "invoices": [50, 75]}

        async def lookup(request):
            return owner, batch

        async with running(create_app(self.path, lookup)) as server:
            for owner, batch, expected in [
                (True, valid, 404),
                (1, {"invoices": [125]}, 409),
                (1, {**valid, "payment": 250_001}, 409),
                (1, {**valid, "invoices": [True]}, 409),
                (1, {**valid, "invoices": [1] * 101}, 409),
                (1, {**valid, "extra": 1}, 409),
            ]:
                with self.subTest(batch=batch, owner=owner):
                    status, headers, _ = await request(server, "POST", "/reports/march")
                    self.assertEqual(status, expected)
                    self.assertIn("no-store", headers["Cache-Control"])
        self.assertIsNone(self.jobs.read(1, "march"))

    async def test_owner_input_and_specific_pickup(self):
        async def changed(request):
            return 1, {"payment": 125, "invoices": [125]}

        async def other_owner(request):
            _, batch = await demo_payment(request)
            return 2, batch

        async def revoked(request):
            return None

        path = "/reports/march"
        async with running(create_app(self.path)) as server:
            self.assertEqual((await request(server, "GET", path))[0], 404)
            self.assertEqual((await request(server, "POST", path, body=b"125"))[0], 400)
            self.assertEqual((await request(server, "POST", path + "?owner=2"))[0], 400)
            self.assertIsNone(self.jobs.read(1, "march"))
            self.assertEqual((await request(server, "POST", "/reports/april"))[0], 202)
            self.assertEqual((await request(server, "POST", path))[0], 202)

        self.worker("march")
        self.assertEqual(self.jobs.read(1, "april")["state"], "pending")
        for lookup, expected in [(changed, 409), (other_owner, 404), (revoked, 404)]:
            async with running(create_app(self.path, lookup)) as server:
                for suffix in ("", "/report.csv"):
                    code, headers, _ = await request(server, "GET", path + suffix)
                    self.assertEqual(code, expected)
                    self.assertIn("no-store", headers["Cache-Control"])
                if lookup is not other_owner:
                    self.assertEqual((await request(server, "POST", path))[0], expected)
        self.assertIsNone(self.jobs.read(2, "march"))


if __name__ == "__main__":
    unittest.main()
