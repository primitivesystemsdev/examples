"""Run from python/ with python -B -m starlette_admin_reports.check."""

import asyncio
import json
import secrets
import subprocess
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlencode

from sqlalchemy import JSON, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker
from starlette.requests import Request
from starlette_admin.contrib.sqla import Admin

from first_worker.app_jobs.jobs import Jobs
from .view import InvoiceView


class Base(DeclarativeBase):
    pass


class Payment(Base):
    __tablename__ = "payments"
    id: Mapped[int] = mapped_column(primary_key=True)
    owner_id: Mapped[int]
    amount: Mapped[int]
    invoices: Mapped[list[int]] = mapped_column(JSON)
    approved_revision: Mapped[str | None]


def dispatch(sessions, jobs, action, owner=1, pks=("7",), select_all=False, stage=False):
    # Exercise native action dispatch, not the browser or auth middleware.
    admin = Admin(sessions, secret_key=secrets.token_hex(32))
    view = InvoiceView(Payment, sessions, jobs)
    admin.add_view(view)
    query = urlencode({"name": action, "pks": pks, "all": int(select_all)}, doseq=True)
    request = Request({"type": "http", "method": "POST", "headers": [],
                       "path_params": {"key": view.key}, "query_string": query.encode()})
    request.state.match_owner_id = owner
    with sessions() as session:
        request.state.session = session
        if stage:
            session.get(Payment, 8).approved_revision = jobs.revision
            session.flush()
        response = asyncio.run(admin.handle_action(request))
    return response.status_code, json.loads(response.body)


class InvoiceTest(unittest.TestCase):
    def setUp(self):
        self.root = Path(self.enterContext(TemporaryDirectory()))
        self.engine = create_engine(f"sqlite:///{self.root / 'web.db'}")
        self.addCleanup(self.engine.dispose)
        self.sessions = sessionmaker(self.engine)
        self.jobs = Jobs(self.root / "queue.db")
        self.jobs.init()
        Base.metadata.create_all(self.engine)
        with self.sessions.begin() as session:
            session.add_all([
                Payment(id=pk, owner_id=1, amount=125, invoices=[50, 75], approved_revision=revision)
                for pk, revision in [(7, self.jobs.revision), (8, None)]
            ])

    def action(self, name, **options):
        return dispatch(self.sessions, self.jobs, name, **options)

    def child(self, code):
        return subprocess.run(
            [sys.executable, "-B", "-c", code, str(self.root)], check=True,
            cwd=Path(__file__).resolve().parents[1], timeout=15, stdout=subprocess.PIPE, text=True,
        ).stdout

    def test_lost_response(self):
        self.jobs.submit(2, "payment-7", {"payment": 50, "invoices": [50]})
        self.assertEqual(self.action("check_match"), (200, {"state": "missing"}))
        self.action("queue_match")  # Discard the response and rebuild the admin.
        self.assertEqual(self.action("check_match")[1]["state"], "pending")
        runs = self.child("""
from pathlib import Path
import sys
from first_worker.app_jobs.jobs import Jobs
jobs = Jobs(Path(sys.argv[1]) / "queue.db")
print(jobs.work_request(1, "payment-7"), jobs.work_request(1, "payment-7"))
""")
        self.assertEqual(runs.strip(), "True False")
        # New app process, fresh SQLAlchemy connection, no access to the first response.
        receipt = json.loads(self.child("""
import json, sys
from pathlib import Path
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from first_worker.app_jobs.jobs import Jobs
from starlette_admin_reports.check import dispatch
root = Path(sys.argv[1])
engine = create_engine(f"sqlite:///{root / 'web.db'}")
_, receipt = dispatch(sessionmaker(engine), Jobs(root / "queue.db"), "check_match")
print(json.dumps(receipt))
"""))
        self.assertEqual(receipt["state"], "succeeded")
        self.assertEqual(self.action("check_match", owner=2)[0], 400)
        self.assertEqual(receipt["result"], {"minimumInvoices": 2})
        self.assertEqual(self.jobs.read(2, "payment-7")["state"], "pending")
        print("payment-7 pending ->", receipt["state"], json.dumps(receipt["result"]))

    def test_only_match_actions_are_available(self):
        view = InvoiceView(Payment, self.sessions, self.jobs)
        request = Request({"type": "http"})
        request.state.match_owner_id = 1
        actions = asyncio.run(view.get_all_actions(request))
        self.assertEqual([a["name"] for a in actions], ["queue_match", "check_match"])
        request.state.match_owner_id = None
        self.assertEqual(asyncio.run(view.get_all_actions(request)), [])

    def test_scope_and_selection(self):
        for action in ("queue_match", "check_match"):
            for params in (
                {"owner": None}, {"owner": True}, {"owner": 2}, {"pks": ["8"]},
                {"pks": ["7", "7"]}, {"pks": []}, {"pks": ["07"]}, {"select_all": True},
            ):
                with self.subTest(action=action, params=params):
                    self.assertEqual(self.action(action, **params)[0], 400)
        self.assertIsNone(self.jobs.read(1, "payment-7"))
        self.assertIsNone(self.jobs.read(2, "payment-7"))

    def test_uncommitted_approval(self):
        self.assertEqual(self.action("queue_match", pks=["8"], stage=True)[0], 400)
        self.assertIsNone(self.jobs.read(1, "payment-8"))

    def test_bad_amount_or_unreviewed_revision(self):
        for invoices, revision in [([True, 55], self.jobs.revision), ([125], "old")]:
            with self.sessions.begin() as writer:
                row = writer.get(Payment, 7)
                row.invoices, row.approved_revision = invoices, revision
            self.assertEqual(self.action("queue_match")[0], 400)
            self.assertIsNone(self.jobs.read(1, "payment-7"))

    def test_changed_payment(self):
        self.action("queue_match")
        self.assertTrue(self.jobs.work_request(1, "payment-7"))
        with self.sessions.begin() as writer:
            writer.get(Payment, 7).amount = 50
        for action in ("check_match", "queue_match"):
            self.assertEqual(self.action(action)[0], 400)


if __name__ == "__main__":
    unittest.main()
