"""Exercise the five invoice receipt cases against FastAPI, with no listening port."""

import asyncio
import hashlib
import multiprocessing
import os
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from .app_jobs import calculation
from .app_jobs.jobs import Jobs

BATCH = {"invoices": [50, 75, 100], "payment": 125}
ANSWER = {"minimumInvoices": 2}
OWNER, OTHER = 11, 12
URL = "/api/reports/march"
REVISION = hashlib.sha256(Path(calculation.__file__).read_bytes()).hexdigest()
LOST_REPLY, LOST_WORKER = 71, 72


def leave_child(code):
    if multiprocessing.parent_process() is None:
        raise RuntimeError("Only a disposable test process may exit here.")
    os._exit(code)


def client(path, identity, grant=None, *, disconnect=False):
    from fastapi import FastAPI
    from httpx import ASGITransport, AsyncClient

    from .app_jobs.routes import reports

    def approved(owner, key, revision, batch):
        return (owner, key, revision, batch) == (OWNER, "march", REVISION, grant)

    app = FastAPI()
    app.include_router(reports(path, lambda: identity, approved), prefix="/api")

    async def lose_reply(scope, receive, send):
        async def intercept(event):
            if event["type"] == "http.response.start" and event["status"] == 202:
                leave_child(LOST_REPLY)  # The test client receives neither headers nor body.
            await send(event)

        await app(scope, receive, intercept)

    transport = ASGITransport(app=lose_reply if disconnect else app)
    return AsyncClient(transport=transport, base_url="http://test", trust_env=False)


def submit(path):
    async def send():
        async with client(path, OWNER, BATCH, disconnect=True) as api:
            await api.post(URL, json=BATCH)

    asyncio.run(send())


def work(path, interrupt):
    jobs = Jobs(path)
    original = calculation.calculate

    def observe(batch):
        answer = original(batch)
        if interrupt and batch == BATCH and answer == ANSWER:
            leave_child(LOST_WORKER)  # Exit before Jobs can commit the answer.
        return answer

    with patch.object(calculation, "calculate", side_effect=observe) as run:
        if not jobs.work_one():
            raise AssertionError("The replacement missed the pending request.")
        if jobs.work_one():
            raise AssertionError("The completed request was picked up again.")
        run.assert_called_once_with(BATCH)


class ReceiptTest(unittest.TestCase):
    def expect_exit(self, expected, target, *args):
        child = multiprocessing.get_context("spawn").Process(target=target, args=args)
        child.start()
        try:
            child.join(20)
            self.assertEqual(child.exitcode, expected, target.__name__)
        finally:
            if child.is_alive():
                child.kill()
                child.join()
            child.close()

    async def check_reads(self, path, expected):
        # Each read session has a fresh app and no permission to submit.
        async with client(path, OWNER) as api:
            reply = await api.get(URL)
            self.assertEqual(reply.status_code, 200)
            self.assertEqual(reply.headers["cache-control"], "no-store")
            self.assertEqual(reply.json(), expected)
        async with client(path, OTHER) as api:
            hidden = await api.get(URL)
            missing = await api.get("/api/reports/absent")
            self.assertEqual(missing.status_code, 404)
            self.assertEqual(hidden.status_code, 404)
            self.assertNotIn("location", hidden.headers)
            self.assertEqual(hidden.content, missing.content)
            self.assertEqual(hidden.headers["cache-control"], "no-store")

    async def check_conflict(self, path):
        # Approve the changed payment so the request reaches the ID check.
        changed = {**BATCH, "payment": 100}
        async with client(path, OWNER, changed) as api:
            self.assertEqual((await api.post(URL, json=changed)).status_code, 409)

    def test_recover_after_lost_reply_and_interrupted_calculation(self):
        path = Path(self.enterContext(TemporaryDirectory())).resolve() / "sample.sqlite"
        jobs = Jobs(path)
        jobs.init()

        def counts():
            with jobs.connect("ro") as db:
                return db.execute("SELECT count(*), count(result) FROM app_jobs").fetchone()

        pending = {
            "id": "march", "revision": REVISION, "state": "pending",
            "inputSha256": hashlib.sha256(b'{"invoices":[50,75,100],"payment":125}').hexdigest(),
        }
        self.expect_exit(LOST_REPLY, submit, path)
        self.assertEqual(counts(), (1, 0))
        asyncio.run(self.check_reads(path, pending))  # R1, R3

        self.expect_exit(LOST_WORKER, work, path, True)
        self.assertEqual(counts(), (1, 0))
        asyncio.run(self.check_reads(path, pending))
        self.expect_exit(0, work, path, False)  # R2, R5
        done = {**pending, "state": "succeeded", "result": ANSWER}
        asyncio.run(self.check_reads(path, done))  # R3
        self.assertEqual(counts(), (1, 1))

        with self.subTest(case="R4 changed payment"):
            asyncio.run(self.check_conflict(path))
            asyncio.run(self.check_reads(path, done))
            self.assertEqual(counts(), (1, 1))
