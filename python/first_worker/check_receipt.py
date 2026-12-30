"""Recover a CSV and check five FastAPI receipt cases, with no listening port."""

import asyncio
import hashlib
import json
import multiprocessing
import os
import sys
import unittest
from functools import partial
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from .app_jobs import calculation
from .app_jobs.jobs import Jobs, encode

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


def client(path, identity, approval=None, *, disconnect=False, callback=None):
    from fastapi import BackgroundTasks, Depends, FastAPI
    from httpx import ASGITransport, AsyncClient

    from .app_jobs.routes import reports

    def approved(owner, key, revision, batch):
        return (owner, key, revision, batch) == approval

    sent = False

    def after_response():
        if not sent:
            raise AssertionError("Expected a complete 202 before the callback.")
        callback()

    def schedule(tasks: BackgroundTasks):
        tasks.add_task(after_response)

    app = FastAPI(dependencies=[Depends(schedule)] if callback else [])
    app.include_router(reports(path, lambda: identity, approved), prefix="/api")

    async def observe(scope, receive, send):
        accepted = False

        async def intercept(event):
            nonlocal accepted, sent
            if event["type"] == "http.response.start":
                accepted = event["status"] == 202
                if disconnect and accepted:
                    leave_child(LOST_REPLY)  # The test client sees neither headers nor body.
            await send(event)
            if event["type"] == "http.response.body" and not event.get("more_body"):
                sent = accepted

        await app(scope, receive, intercept)

    transport = ASGITransport(app=observe if disconnect or callback else app)
    return AsyncClient(transport=transport, base_url="http://test", trust_env=False)


def submit(path):
    async def send():
        async with client(path, OWNER, (OWNER, "march", REVISION, BATCH), disconnect=True) as api:
            await api.post(URL, json=BATCH)

    asyncio.run(send())


def work(path, interrupt, record=None):
    jobs = Jobs(path)
    take = jobs.work_one
    if record is not None:
        # The worker has the server's original approval, independent of the queue.
        owner, key, revision, batch = json.loads(record.read_bytes())
        take = partial(jobs.work_approved, owner, key, revision, batch)
    original = calculation.calculate

    def observe(batch):
        answer = original(batch)
        if interrupt and batch == BATCH and answer == ANSWER:
            leave_child(LOST_WORKER)  # Exit before Jobs can commit the answer.
        return answer

    with patch.object(calculation, "calculate", side_effect=observe) as run:
        if not take():
            raise AssertionError("The replacement missed the pending request.")
        if take():
            raise AssertionError("The completed request was picked up again.")
        run.assert_called_once_with(BATCH)


def start_export(path, record):
    async def send():
        async with client(path, OTHER, (OTHER, "march", REVISION, BATCH)) as api:
            if (await api.post(URL, json=BATCH)).status_code != 202:
                raise AssertionError("Expected an earlier request.")
        approval = tuple(json.loads(record.read_bytes()))
        interrupt = partial(work, path, True, record)
        async with client(path, OWNER, approval, callback=interrupt) as api:
            await api.post(URL, json=BATCH)

    asyncio.run(send())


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
        async with client(path, OWNER, (OWNER, "march", REVISION, changed)) as api:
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

    def export_after_callback(self):
        async def read(identity):
            async with client(path, identity) as api:
                response = await api.get(URL)
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.headers["cache-control"], "no-store")
                return response.json()

        with TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            path = root / "sample.sqlite"
            Jobs(path).init()
            # Synthetic trusted approval, persisted before the POST. Never use browser input here.
            record = root / "approval.json"
            record.write_text(json.dumps([OWNER, "march", REVISION, BATCH]), encoding="utf-8")
            owner, key, revision, batch = json.loads(record.read_bytes())
            pending = {
                "id": key, "revision": revision, "state": "pending",
                "inputSha256": hashlib.sha256(encode(batch).encode()).hexdigest(),
            }
            self.expect_exit(LOST_WORKER, start_export, path, record)
            self.assertEqual(asyncio.run(read(owner)), pending)
            self.assertEqual(asyncio.run(read(OTHER)), pending)
            self.expect_exit(0, work, path, False, record)
            self.assertEqual(asyncio.run(read(OTHER)), pending)
            saved = asyncio.run(read(owner))
            self.assertEqual(saved, {**pending, "state": "succeeded", "result": ANSWER})
            count = saved["result"]["minimumInvoices"]
            return (
                "payment_cents,matched,minimum_invoices\r\n"
                f"{batch['payment']},yes,{count}\r\n"
            ).encode("ascii")

    def test_export_after_callback(self):
        self.assertEqual(
            self.export_after_callback(),
            b"payment_cents,matched,minimum_invoices\r\n125,yes,2\r\n",
        )


if __name__ == "__main__":
    if len(sys.argv) != 1:
        raise SystemExit("This example takes no arguments and uses only a temporary queue.")
    sys.stdout.buffer.write(ReceiptTest().export_after_callback())
