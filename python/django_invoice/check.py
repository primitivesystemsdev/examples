"""Exercise the named backend in a disposable Django process."""

import json
import subprocess
import sys
import unittest
from functools import partial
from pathlib import Path
from tempfile import TemporaryDirectory

import django
from django.db import connection, transaction
from django.tasks import TaskResultStatus, task
from django.tasks.exceptions import InvalidTask, TaskResultDoesNotExist

from first_worker.app_jobs.jobs import Jobs

from .backend import BATCH, KEY


def unrelated():
    raise AssertionError("Unexpected task execution")


class InvoiceTest(unittest.TestCase):
    def test_handoff(self):
        from django.conf import settings

        with TemporaryDirectory() as directory:
            queue = Path(directory) / "reports.sqlite"
            Jobs(queue).init()
            settings.configure(
                DATABASES={"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": ":memory:"}},
                TASKS={"invoices": {
                    "BACKEND": "django_invoice.backend.InvoiceBackend",
                    "OPTIONS": {"DATABASE": queue, "APPROVE_DEMO": True},
                }},
            )
            django.setup()
            self.addCleanup(connection.close)
            from .tasks import match

            with self.assertRaises(InvalidTask):
                task(unrelated, backend="invoices")
            with self.assertRaises(InvalidTask):
                match.enqueue({"invoices": [50, 75], "payment": 125.0})
            submit = partial(match.enqueue, json.loads(BATCH))
            with transaction.atomic():
                with self.assertRaises(InvalidTask):
                    submit()
                transaction.on_commit(submit)
                transaction.set_rollback(True)
            with self.assertRaises(TaskResultDoesNotExist):
                match.get_result(KEY)

            with transaction.atomic():
                transaction.on_commit(submit)  # Discard the reply.
            result = match.get_result(KEY)
            self.assertEqual(result.status, TaskResultStatus.READY)
            with self.assertRaises(ValueError):
                _ = result.return_value
            subprocess.run(
                [sys.executable, "-EBS", "-m", "first_worker.app_jobs", "work", str(queue)],
                check=True,
            )
            result.refresh()
            self.assertEqual(result.status, TaskResultStatus.SUCCESSFUL)
            self.assertEqual(result.return_value, {"minimumInvoices": 2})
            self.assertEqual(submit().id, KEY)
            self.assertFalse(Jobs(queue).work_one())

    def test_targeted_pickup(self):
        with TemporaryDirectory() as directory:
            queue = Path(directory) / "March invoices.sqlite"
            jobs = Jobs(queue)
            jobs.init()
            other = jobs.submit(2, KEY, json.loads(BATCH))
            april = jobs.submit(1, "april-close", json.loads(BATCH))

            def run(*args):
                return subprocess.run(
                    [sys.executable, "-B", "-m", "django_invoice", str(queue), *args],
                    capture_output=True, text=True, timeout=30,
                )

            self.assertNotEqual(run("--work-demo").returncode, 0)
            self.assertNotEqual(run("--approve-demo", "--work-demo").returncode, 0)
            self.assertIsNone(jobs.read(1, KEY))
            self.assertEqual(run("--approve-demo").returncode, 0)
            self.assertEqual(run().stdout, "march-close READY\n")
            for args in [("--work-demo",), (), ("--work-demo",)]:
                result = run(*args)
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertEqual(result.stdout, 'march-close SUCCESSFUL\n{"minimumInvoices": 2}\n')
            self.assertEqual(jobs.read(2, KEY), other)
            self.assertEqual(jobs.read(1, "april-close"), april)

            queue = Path(directory) / "different input.sqlite"
            jobs = Jobs(queue)
            jobs.init()
            changed = jobs.submit(1, KEY, {"invoices": [50], "payment": 50})
            self.assertNotEqual(run("--work-demo").returncode, 0)
            self.assertEqual(jobs.read(1, KEY), changed)


if __name__ == "__main__":
    unittest.main()
