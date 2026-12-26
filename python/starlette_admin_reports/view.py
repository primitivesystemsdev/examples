"""Starlette-Admin 1.0.5 actions for a read-only SQLAlchemy payment view."""

import hashlib
import re
import sqlite3

from sqlalchemy import and_, false, select
from sqlalchemy.exc import SQLAlchemyError
from starlette.concurrency import run_in_threadpool
from starlette.requests import Request
from starlette.responses import JSONResponse
from starlette_admin import ActionSelection, action
from starlette_admin.contrib.sqla import ModelView
from starlette_admin.exceptions import ActionFailed

from first_worker.app_jobs.jobs import Conflict, Jobs, encode

MATCH_ACTIONS = ("queue_match", "check_match")


def owner_id(request):
    # Set by the app after authentication and a fresh permission check.
    value = getattr(request.state, "match_owner_id", None)
    return value if type(value) is int and 0 < value < 2**63 else None


class InvoiceView(ModelView):
    fields = ["id", "amount"]
    actions = MATCH_ACTIONS
    action_select_all_limit = 1

    def __init__(self, model, sessions, jobs: Jobs):
        self.sessions = sessions
        self.jobs = jobs
        super().__init__(model)

    def is_accessible(self, request):
        return owner_id(request) is not None

    async def is_action_allowed(self, request, name):
        # The framework adds export to self.actions even for an explicit list.
        return name in MATCH_ACTIONS and self.is_accessible(request)

    def can_create(self, request):
        return False

    can_edit = can_delete = can_export = can_import = can_create

    def _scope(self, owner):
        if owner is None:
            return false()
        return and_(self.model.owner_id == owner, self.model.approved_revision == self.jobs.revision)

    # Starlette-Admin's detail query also uses get_list_query.
    def get_list_query(self, request):
        return super().get_list_query(request).where(self._scope(owner_id(request)))

    def get_count_query(self, request):
        return super().get_count_query(request).where(self._scope(owner_id(request)))

    def _receipt(self, owner, pk, submit):
        # Never enqueue from a draft in the request's uncommitted session.
        with self.sessions() as session:
            row = session.scalar(select(self.model).where(self.model.id == pk, self._scope(owner)))
            if row is None:
                raise ActionFailed("Approved payment unavailable.")
            amounts = row.invoices
            if (
                type(amounts) is not list or not 1 <= len(amounts) <= 100
                or any(type(n) is not int or not 1 <= n <= 250_000 for n in [row.amount, *amounts])
            ):
                raise ActionFailed("Check the approved amounts in whole cents.")
            batch = {"payment": row.amount, "invoices": amounts}

        key = f"payment-{pk}"
        try:
            if submit:
                return self.jobs.submit(owner, key, batch)
            receipt = self.jobs.read(owner, key)
            if receipt and (
                receipt["revision"] != self.jobs.revision
                or receipt["inputSha256"] != hashlib.sha256(encode(batch).encode()).hexdigest()
            ):
                raise Conflict
            return receipt
        except Conflict:
            raise ActionFailed("The saved request differs from this approval.") from None
        except sqlite3.Error:
            raise ActionFailed("Check the original queue, then read the saved match.") from None

    async def _match(self, request, selection, *, submit):
        owner = owner_id(request)
        if owner is None or selection.is_select_all or await selection.count() != 1:
            raise ActionFailed("Select exactly one approved payment.")
        (pk,) = await selection.pks()
        if type(pk) is not str or not re.fullmatch(r"[1-9][0-9]{0,18}", pk) or int(pk) >= 2**63:
            raise ActionFailed("Invalid payment ID.")
        try:
            receipt = await run_in_threadpool(self._receipt, owner, int(pk), submit)
        except SQLAlchemyError:
            raise ActionFailed("Could not verify this payment.") from None
        return JSONResponse(
            receipt or {"state": "missing"}, headers={"Cache-Control": "private, no-store"}
        )

    @action(
        name="queue_match", text="Queue invoice match",
        confirmation="Queue a read-only invoice match?", custom_response=True,
    )
    async def queue_match(self, request: Request, selection: ActionSelection):
        return await self._match(request, selection, submit=True)

    @action(name="check_match", text="Read saved match", custom_response=True)
    async def check_match(self, request: Request, selection: ActionSelection):
        return await self._match(request, selection, submit=False)
