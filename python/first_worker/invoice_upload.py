"""Save one approved invoice CSV, then let a worker finish it.

Use the report_jobs package generated with --invoice-upload. Include this
router only under your app's current authentication and CSRF checks.

    app.include_router(invoice_uploads(database, current_owner, approved))

Send a small UTF-8 text/csv body to POST /invoice-uploads/march. For example,

    kind,cents
    payment,125
    invoice,50
    invoice,75

Keep a trusted server record of the approved file digest before the upload.
Use one current approval per owner and request ID. Never take that digest
from the request. Check current access inside approved after reading the body.
Use a private persistent absolute database path. Limit request size and
duration at your server too.

After a lost reply, GET /invoice-uploads/march as the same owner. Never
upload again just to check. Keep the original queue even after a 404.
Start the worker only for a confirmed pending request with no active worker.
FastAPI can be stopped by then. The sample matches invoices without paying them.

current_owner must authorize every read and upload. approved(owner, key, revision,
file_sha256) returns True only if a trusted server record matches all four values.
Approval permits saving and never grants read access.

file_sha256 covers the exact uploaded bytes. It is checked but not saved.
The receipt's inputSha256 covers the normalized JSON saved by Jobs. LF and CRLF
copies of a file differ in the first and match in the second.
"""

import csv
import io
import re
from hashlib import sha256

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.concurrency import run_in_threadpool
from starlette.requests import ClientDisconnect

from report_jobs.jobs import Conflict, Jobs, owner_key
from report_jobs.routes import Batch, Key, Pending, Succeeded

MAX_BYTES = 4096  # Room for the 100 invoices and one payment that Batch allows.
NO_STORE = {"Cache-Control": "no-store"}


def refuse(status, detail):
    return HTTPException(status, detail, headers=NO_STORE)


def parse_batch(data: bytes) -> dict:
    """Read kind,cents rows with exactly one payment and at least one invoice."""
    rows = csv.reader(io.StringIO(data.decode("utf-8"), newline=""), strict=True)
    if next(rows, None) != ["kind", "cents"]:
        raise ValueError("Expected a kind,cents header.")
    amounts = {"payment": [], "invoice": []}
    for kind, cents in rows:
        if kind not in amounts or not re.fullmatch(r"[1-9][0-9]{0,5}", cents):
            raise ValueError("Expected a payment or invoice in whole cents.")
        amounts[kind].append(int(cents))
    [payment] = amounts["payment"]  # Raises ValueError unless there is exactly one.
    return Batch(invoices=amounts["invoice"], payment=payment).model_dump()


async def read_upload(request: Request) -> bytes:
    """Return only a complete body within the limit."""
    body = bytearray()
    try:
        async for chunk in request.stream():
            if len(body) + len(chunk) > MAX_BYTES:
                raise refuse(413, f"Expected at most {MAX_BYTES} bytes.")
            body += chunk
    except ClientDisconnect:
        raise refuse(400, "Upload interrupted. Nothing was saved.") from None
    return bytes(body)


def invoice_uploads(database, current_owner, approved):
    jobs = Jobs(database)
    router = APIRouter()

    def owner(value=Depends(current_owner)):
        try:
            owner_key(value)
        except ValueError:
            raise refuse(403, "Access required.") from None
        return value

    def save(user, key, data):
        # Check approval first so unapproved bytes never reach the CSV parser.
        if approved(user, key, jobs.revision, sha256(data).hexdigest()) is not True:
            raise refuse(403, "Approval required for this exact file.")
        try:
            return jobs.submit(user, key, parse_batch(data))
        except (ValueError, csv.Error):
            raise refuse(422, "Invalid invoice CSV.") from None
        except Conflict:
            raise refuse(409, "Request ID already used for different work.") from None

    @router.post(
        "/invoice-uploads/{key}", status_code=202, response_model=Pending | Succeeded,
        openapi_extra={"requestBody": {"required": True, "content": {
            "text/csv": {"schema": {"type": "string", "maxLength": MAX_BYTES}},
        }}},
        responses={200: {"model": Succeeded}, 409: {"description": "Different work saved"},
                   413: {"description": "File too large"}, 415: {"description": "Expected text/csv"}},
    )
    async def upload(key: Key, request: Request, response: Response, user=Depends(owner)):
        media_type = request.headers.get("content-type", "").partition(";")[0]
        if media_type.strip().lower() != "text/csv":
            raise refuse(415, "Expected text/csv.")
        data = await read_upload(request)
        # The approval lookup and SQLite are synchronous. Keep both off the event loop.
        receipt = await run_in_threadpool(save, user, key, data)
        response.headers.update(NO_STORE)
        response.headers["Location"] = f"./{key}"
        response.status_code = 202 if receipt["state"] == "pending" else 200
        return receipt

    @router.get("/invoice-uploads/{key}", response_model=Pending | Succeeded)
    def read(key: Key, response: Response, user=Depends(owner)):  # Runs in a thread pool.
        receipt = jobs.read(user, key)
        if receipt is None:
            raise refuse(404, "No receipt for this owner and ID.")
        response.headers.update(NO_STORE)
        return receipt

    return router
