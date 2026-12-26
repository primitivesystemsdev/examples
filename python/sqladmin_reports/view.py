"""Add invoice matching to an authenticated, read-only SQLAdmin Payment view."""

import hashlib
import re

from pydantic import ValidationError
from sqladmin import action, expose
from sqladmin.authentication import get_current_user_id
from sqladmin.authorization import custom_action
from starlette.concurrency import run_in_threadpool
from starlette.exceptions import HTTPException
from starlette.requests import Request
from starlette.responses import JSONResponse, RedirectResponse

from first_worker.app_jobs.jobs import Conflict, Jobs, encode
from first_worker.app_jobs.routes import Batch


class PaymentReports:
    report_jobs: Jobs

    async def _approved_payment(self, request, pk):
        owner = get_current_user_id(request)
        if type(owner) is not int or not 0 < owner < 2**63:
            raise HTTPException(403)
        if not re.fullmatch(r"[1-9][0-9]{0,18}", pk) or int(pk) >= 2**63:
            raise HTTPException(400)
        grant = custom_action("match")
        if not self.can_view_details or not self.has_permission(request, grant):
            raise HTTPException(403)

        # SQLAdmin's normal details query looks for pk in the path, even on POST.
        params = dict(request.path_params, identity=self.identity, pk=pk)
        details = Request(dict(request.scope, path_params=params))
        row = await self.get_object_for_details(details)
        if (
            row is None
            or row.id != int(pk)
            or row.owner_id != owner
            or await self.check_can_view_details(details, row) is not True
            or not self.has_permission(request, grant, row)
        ):
            raise HTTPException(404)
        if row.approved_revision != self.report_jobs.revision:
            raise HTTPException(403)
        try:
            batch = Batch(payment=row.amount, invoices=row.invoices)
        except ValidationError:
            raise HTTPException(409) from None
        return owner, f"payment-{pk}", batch.model_dump()

    @action(name="match", label="Match invoices", method="POST", add_in_list=False)
    async def match_invoices(self, request):
        keys = request.query_params.getlist("pks")
        if len(keys) != 1:
            raise HTTPException(400)
        owner, key, payload = await self._approved_payment(request, keys[0])
        try:
            await run_in_threadpool(self.report_jobs.submit, owner, key, payload)
        except Conflict:
            raise HTTPException(409) from None
        url = request.url_for(f"admin:view-{self.identity}-match_status", pk=keys[0])
        return RedirectResponse(url, status_code=303, headers={"Cache-Control": "no-store"})

    @expose("/matches/{pk}")
    async def match_status(self, request):
        owner, key, payload = await self._approved_payment(request, request.path_params["pk"])
        receipt = await run_in_threadpool(self.report_jobs.read, owner, key)
        if receipt is None:
            raise HTTPException(404)
        if (
            receipt["id"] != key
            or receipt["revision"] != self.report_jobs.revision
            or receipt["inputSha256"] != hashlib.sha256(encode(payload).encode()).hexdigest()
        ):
            raise HTTPException(409)
        return JSONResponse(receipt, headers={"Cache-Control": "no-store"})
