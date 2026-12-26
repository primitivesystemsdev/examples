"""Exercise the real SQLAdmin routes in memory and the worker in a subprocess."""

import sqlite3
import subprocess
import sys
from contextlib import asynccontextmanager, closing
from pathlib import Path
from secrets import token_urlsafe
from tempfile import TemporaryDirectory

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqladmin import Admin, ModelView
from sqladmin.authentication import AuthenticationBackend, get_current_user_id
from sqladmin.authorization import AuthorizationBackend
from sqlalchemy import JSON, URL, Column, Integer, String
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy.orm import declarative_base

from first_worker.app_jobs.jobs import Jobs

from .view import PaymentReports

Base = declarative_base()


class Payment(Base):
    __tablename__ = "payment"
    id = Column(Integer, primary_key=True)
    owner_id = Column(Integer, nullable=False)
    amount = Column(Integer, nullable=False)
    invoices = Column(JSON, nullable=False)
    approved_revision = Column(String(64))


def verify(folder):
    payments = folder / "payments.sqlite"
    queue = folder / "reports.sqlite"
    marker = object()

    # The TestClient supplies this object in ASGI state. No header can supply it.
    class TestIdentity(AuthenticationBackend):
        async def authenticate(self, request):
            return getattr(request.state, "fixture", None) is marker

        async def get_user_id(self, request):
            return request.state.operator

    class Permissions(AuthorizationBackend):
        def has_permission(self, request, identity, action, obj=None):
            denied = request.state.denied
            if action == "action:match":
                return denied != "match" and (obj is None or denied != "row")
            if action == "details" and obj is not None:
                return denied != "details" and obj.owner_id == get_current_user_id(request)
            return action in ("list", "details")

    def client(seed=False):
        url = URL.create("sqlite+aiosqlite", database=str(payments))
        engine = create_async_engine(url)

        class PaymentAdmin(PaymentReports, ModelView, model=Payment):
            report_jobs = Jobs(queue)
            can_create = can_edit = can_delete = can_import = can_export = False

            def details_query(self, request):
                stmt = super().details_query(request)
                if request.state.denied == "query":
                    stmt = stmt.where(Payment.id != 7)
                return stmt.where(Payment.owner_id == get_current_user_id(request))

            def list_query(self, request):
                return super().list_query(request).where(
                    Payment.owner_id == get_current_user_id(request)
                )

        @asynccontextmanager
        async def lifespan(app):
            try:
                if seed:
                    async with engine.begin() as db:
                        await db.run_sync(Base.metadata.create_all)
                        await db.execute(Payment.__table__.insert(), [
                            dict(id=pk, owner_id=owner, amount=125, invoices=[50, 75],
                                 approved_revision=PaymentAdmin.report_jobs.revision)
                            for pk, owner in [(7, 1), (8, 1), (9, 2)]
                        ])
                yield
            finally:
                await engine.dispose()

        app = FastAPI(lifespan=lifespan)
        admin = Admin(app, engine, authentication_backend=TestIdentity(token_urlsafe()),
                      authorization_backend=Permissions())
        admin.add_view(PaymentAdmin)
        api = TestClient(app, follow_redirects=False)
        api.app_state.update(operator=1, denied=None)
        return api

    def worker(command):
        subprocess.run(
            [sys.executable, "-EBS", "-m", "first_worker.app_jobs", command, str(queue)],
            check=True, timeout=30,
        )

    worker("init")
    jobs = Jobs(queue)
    action = "/admin/payment/action/match?pks=7"
    status = "/admin/payment/matches/7"
    with client(seed=True) as api:
        assert api.get(status).status_code == 302
        api.app_state["fixture"] = marker
        detail = api.get("/admin/payment/details/7")
        assert detail.status_code == 200 and action in detail.text
        assert "Match invoices" in detail.text and 'method="post"' in detail.text
        assert api.get(action).status_code == 405
        assert api.get(status).status_code == 404
        for tail in (",8", "&pks=7", "0000000000000000000"):
            assert api.post(action + tail).status_code == 400
        assert api.post("/admin/payment/action/match?pks=9").status_code == 404
        assert api.post(action, json={"invoices": [125]}).status_code == 303
        pending = api.get(status).json()  # Recover without the redirect.
        assert pending == jobs.read(1, "payment-7") and pending["state"] == "pending"
        retry = api.post(action)
        assert retry.status_code == 303 and retry.headers["location"].endswith(status)
        assert api.get(status).json() == pending

    worker("work")

    with client() as api:
        api.app_state["fixture"] = marker
        reply = api.get(status)
        assert reply.status_code == 200 and reply.headers["cache-control"] == "no-store"
        done = {**pending, "state": "succeeded", "result": {"minimumInvoices": 2}}
        assert reply.json() == api.post(action, follow_redirects=True).json() == done
        assert api.get("/admin/payment/matches/8").status_code == 404
        with jobs.connect("ro") as db:
            assert db.execute("SELECT count(*) FROM app_jobs").fetchone() == (1,)

        def refused(code):
            for response in (api.get(status), api.post(action)):
                assert response.status_code == code
                for value in ("minimumInvoices", done["inputSha256"], done["revision"]):
                    assert value not in response.text

        api.app_state["operator"] = 2
        refused(404)
        api.app_state["operator"] = True
        refused(403)
        api.app_state["operator"] = 1
        for denied in ("query", "details", "row", "match"):
            api.app_state["denied"] = denied
            refused(403 if denied == "match" else 404)
        api.app_state["denied"] = None

        # Simulate a revoked approval, then an inconsistent application record.
        with closing(sqlite3.connect(payments)) as db:
            with db:
                db.execute("UPDATE payment SET approved_revision = NULL WHERE id = 7")
            refused(403)
            with db:
                db.execute("UPDATE payment SET approved_revision = ?, amount = 126 WHERE id = 7",
                           (jobs.revision,))
            refused(409)

        # A receipt for matching inputs under a different release is also stale.
        older = Jobs(queue)
        older.revision = "0" * 64
        older.submit(1, "payment-8", {"payment": 125, "invoices": [50, 75]})
        assert api.get("/admin/payment/matches/8").status_code == 409
        assert api.post("/admin/payment/action/match?pks=8").status_code == 409
        assert jobs.read(1, "payment-7") == done
    print("PASS. Payment 7 was queued once. After restart, minimumInvoices = 2.")


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Run without -O so the checks execute.")
    with TemporaryDirectory(dir=Path.cwd()) as temp:
        verify(Path(temp))
