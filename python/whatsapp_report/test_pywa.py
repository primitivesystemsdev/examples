"""Run from python/ with python -B -m unittest -v whatsapp_report.test_pywa."""

import asyncio
import sqlite3
import subprocess
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from first_worker.app_jobs.jobs import Conflict, Jobs

from .pywa_job import KEY, OWNER, batch, finish, save, status

ANSWER = "The smallest match uses 99 invoices."


class Queue(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / "jobs.sqlite"
        self.jobs = Jobs(self.path)
        self.jobs.init()

    def worker(self):
        subprocess.run(
            [sys.executable, "-EBS", "-m", "whatsapp_report.pywa_job", "finish", str(self.path)],
            check=True, capture_output=True,
        )


class Approval(Queue):
    def test_read_only_recovery_and_exact_pickup(self):
        jobs = self.jobs
        jobs.submit(8, KEY, batch())
        jobs.submit(OWNER, "other", batch())
        before = self.path.read_bytes()
        with self.assertRaises(Conflict):
            status(jobs, OWNER)
        with self.assertRaises(Conflict):
            finish(jobs)
        self.assertEqual(before, self.path.read_bytes())
        save(jobs, OWNER)  # Drop the reply.
        self.assertEqual(status(Jobs(self.path), OWNER), "pending")
        self.worker()
        before = self.path.read_bytes()
        self.assertEqual(status(jobs, OWNER), ANSWER)
        self.assertFalse(finish(jobs))
        self.assertEqual(status(jobs, 8), "pending")
        self.assertEqual(jobs.read(OWNER, "other")["state"], "pending")
        self.assertEqual(before, self.path.read_bytes())

    def test_changed_input_revision_and_missing_database(self):
        jobs = self.jobs
        jobs.submit(OWNER, KEY, {"payment": 50, "invoices": [50]})
        for operation in (save, status):
            with self.assertRaises(Conflict):
                operation(jobs, OWNER)
        with self.assertRaises(Conflict):
            finish(jobs)
        jobs.revision = "changed"
        with self.assertRaises(Conflict):
            save(jobs, 8)
        self.assertIsNone(jobs.read(8, KEY))
        self.path.unlink()
        with self.assertRaises(FileNotFoundError):
            status(jobs, OWNER)
        self.assertFalse(self.path.exists())


class Delivery(Queue, unittest.IsolatedAsyncioTestCase):
    async def test_redelivery_across_fresh_clients(self):
        from .pywa_demo import ACCOUNT, BOOKKEEPER, PHONE, dispatch, update

        event = update("match a7")
        def lose_reply(jobs, owner):
            save(jobs, owner)
            raise RuntimeError("Reply lost after commit.")

        with patch("whatsapp_report.pywa_demo.save", lose_reply):
            with self.assertLogs("pywa", level="ERROR"):
                _, observed = await dispatch(self.path, event)
        self.assertEqual(observed, [])
        self.assertEqual(status(self.jobs, OWNER), "pending")
        for delivery in (event, update("match a7", id="wamid.new")):
            _, observed = await dispatch(self.path, delivery)
            self.assertEqual(observed, ["pending"])
        self.assertEqual(self.jobs.pending_counts(), (1, 0))
        await asyncio.to_thread(self.worker)
        before = self.path.read_bytes()
        _, observed = await dispatch(self.path, update("status a7", id="wamid.read"))
        self.assertEqual(observed, [ANSWER])
        self.assertEqual(before, self.path.read_bytes())
        for value in (ACCOUNT, BOOKKEEPER, PHONE, "Demo shop", "wamid.", "match a7"):
            self.assertNotIn(value.encode(), before)

    async def test_current_access_private_chat_and_destination(self):
        from .pywa_demo import dispatch, update

        for fields in ({"group_id": "group"}, {"sender": "US.other"},
                       {"account": "other"}, {"phone": "other"}):
            _, observed = await dispatch(self.path, update("match a7", **fields))
            self.assertEqual(observed, [])
        self.assertEqual(self.jobs.pending_counts(), (0, 0))
        save(self.jobs, OWNER)
        for command in ("match a7", "status a7"):
            _, observed = await dispatch(self.path, update(command), lookup=lambda *_: None)
            self.assertEqual(observed, [])

    async def test_callback_exception_still_returns_ok(self):
        from .pywa_demo import dispatch, update

        with patch.object(Jobs, "submit", side_effect=sqlite3.OperationalError) as submit:
            with self.assertLogs("pywa", level="ERROR"):
                response, observed = await dispatch(self.path, update("match a7"))
        submit.assert_called_once()
        self.assertEqual(response, ("ok", 200))
        self.assertEqual(observed, [])
        with self.assertRaises(Conflict):
            status(self.jobs, OWNER)
        self.assertEqual(self.jobs.pending_counts(), (0, 0))
