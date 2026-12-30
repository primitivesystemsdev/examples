import sqlite3
import unittest
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory

from first_worker.app_jobs.jobs import Conflict, Jobs
from match import CASES, Match, download, read, save, work

NORTH, SOUTH = CASES["north"], CASES["south"]
ACTIONS = read, save, work, download


class MatchTest(unittest.TestCase):
    """Every adapter call opens the same database file afresh."""

    def setUp(self):
        folder = Path(self.enterContext(TemporaryDirectory())).resolve()
        self.missing = folder / "missing.db"
        self.database = folder / "jobs.db"
        Jobs(self.database).init()

    def sql(self, statement, *params):
        with closing(sqlite3.connect(self.database)) as db, db:
            return db.execute(statement, params).fetchall()

    def assert_conflict(self, case, actions=ACTIONS):
        for action in actions:
            with self.subTest(action=action.__name__), self.assertRaises(Conflict):
                action(self.database, case)

    def test_two_owners_share_a_key(self):
        for case in CASES.values():
            self.assertIsNone(read(self.database, case))
            self.assertIsNone(download(self.database, case))
            self.assertEqual(save(self.database, case)["state"], "pending")
            self.assertIsNone(download(self.database, case))

        self.assertTrue(work(self.database, NORTH))
        self.assertEqual(read(self.database, NORTH)["result"], {"minimumInvoices": 2})
        self.assertEqual(read(self.database, SOUTH)["state"], "pending")
        self.assertIsNone(download(self.database, SOUTH))

        self.assertTrue(work(self.database, SOUTH))
        self.assertEqual(read(self.database, SOUTH)["result"], {"minimumInvoices": 3})
        header = b"owner,payment_cents,invoice_cents,minimum_invoices\r\n"
        self.assertEqual(download(self.database, NORTH), header + b"7,125,50 75 35,2\r\n")
        self.assertEqual(download(self.database, SOUTH), header + b"11,125,25 40 60,3\r\n")

    def test_dropped_reply_and_duplicates(self):
        save(self.database, NORTH)  # The caller never sees this reply.
        pending = read(self.database, NORTH)
        self.assertEqual(pending["state"], "pending")
        self.assertEqual(save(self.database, NORTH), pending)

        self.assertTrue(work(self.database, NORTH))
        self.assertFalse(work(self.database, NORTH))
        finished = read(self.database, NORTH)
        self.assertEqual(finished["state"], "succeeded")
        self.assertEqual(save(self.database, NORTH), finished)
        self.assertEqual(self.sql("SELECT count(*) FROM app_jobs"), [(1,)])

    def test_changed_invoices_conflict(self):
        saved = save(self.database, NORTH)
        self.assert_conflict(Match(NORTH.owner, SOUTH.invoices))
        self.assertEqual(read(self.database, NORTH), saved)

    def test_revision_drift_conflicts(self):
        save(self.database, NORTH)
        work(self.database, NORTH)
        self.sql("UPDATE app_jobs SET revision='old'")
        self.assert_conflict(NORTH)

    def test_malformed_results_conflict(self):
        save(self.database, NORTH)
        for result in (
            "not json", "null", "[]", "{}",
            '{"minimumInvoices":null}', '{"minimumInvoices":true}',
            '{"minimumInvoices":2.0}', '{"minimumInvoices":0}',
            '{"minimumInvoices":4}', '{"minimumInvoices":2,"extra":1}',
        ):
            with self.subTest(result=result):
                self.sql("UPDATE app_jobs SET result=?", result)
                self.assert_conflict(NORTH, (read, save, download))

    def test_work_requires_a_saved_request(self):
        self.assert_conflict(NORTH, (work,))

    def test_missing_queue_is_not_created(self):
        for action in ACTIONS:
            with self.subTest(action=action.__name__):
                with self.assertRaises(sqlite3.OperationalError):
                    action(self.missing, NORTH)
                self.assertFalse(self.missing.exists())


if __name__ == "__main__":
    unittest.main()
