"""Keep POST /reports and let the signed-in caller check a known ID."""

import hashlib
import re
import sqlite3
from dataclasses import dataclass
from uuid import UUID

from starlette.concurrency import run_in_threadpool
from starlette.responses import JSONResponse
from starlette.routing import Route

from first_worker.app_jobs.jobs import Conflict, Jobs, encode, owner_key


@dataclass(frozen=True)
class Approval:
    owner: int | UUID
    key: str
    revision: str
    invoices: tuple[int, ...]
    payment: int
    may_start: bool = False


def reply(status, body, **headers):
    return JSONResponse(body, status, {"Cache-Control": "private, no-store", **headers})


def report_routes(database, load_approval):
    """load_approval(owner, key) returns a readable Approval or None, synchronously."""
    jobs = Jobs(database)

    def handle(owner, key, start):
        grant = load_approval(owner, key)
        if (not isinstance(grant, Approval) or grant.key != key
                or type(grant.owner) is not type(owner) or grant.owner != owner):
            return reply(404, {"error": "not found"})
        if start and grant.may_start is not True:
            return reply(403, {"error": "read only"})
        if (type(grant.invoices) is not tuple or not 1 <= len(grant.invoices) <= 100
                or any(type(n) is not int or not 1 <= n <= 250_000
                       for n in (*grant.invoices, grant.payment))):
            return reply(409, {"error": "check the approved amounts"})
        batch = {"invoices": list(grant.invoices), "payment": grant.payment}
        if start:
            if grant.revision != jobs.revision:
                raise Conflict
            saved = jobs.submit(owner, key, batch)
            status = 202 if saved["state"] == "pending" else 200
            return reply(status, saved, Location=f"./reports/{key}")

        saved = jobs.read(owner, key)
        if saved is None:
            return reply(404, {"error": "not found"})
        if (saved["revision"] != grant.revision
                or saved["inputSha256"] != hashlib.sha256(encode(batch).encode()).hexdigest()):
            raise Conflict
        return reply(200, saved)

    async def report(request):
        user = request.scope.get("user")
        if user is None or not user.is_authenticated:
            return reply(403, {"error": "sign in"})
        owner = getattr(user, "id", None)
        try:
            owner_key(owner)
        except ValueError:
            return reply(403, {"error": "account required"})

        start = request.method == "POST"
        keys = request.headers.getlist("idempotency-key") if start else [request.path_params["key"]]
        if len(keys) != 1 or not re.fullmatch(r"[A-Za-z0-9_-]{1,64}", keys[0]):
            return reply(400, {"error": "expected one approved ID"})
        async for chunk in request.stream():
            if chunk:
                return reply(400, {"error": "send no body"})
        try:
            return await run_in_threadpool(handle, owner, keys[0], start)
        except Conflict:
            return reply(409, {"error": "check the original approval and worker version"})
        except sqlite3.Error:
            return reply(503, {"error": "check the original queue before continuing"})

    return [
        Route("/reports", report, methods=["POST"]),
        Route("/reports/{key}", report, methods=["GET"]),
    ]
