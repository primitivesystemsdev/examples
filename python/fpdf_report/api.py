"""Add the saved PDF to the existing first_worker FastAPI routes."""

from typing import Annotated

from fastapi import Depends, HTTPException, Response
from pydantic import BaseModel, ConfigDict, Field

from .jobs import Conflict, Jobs, owner_key
from .report import download
from .routes import Key, reports

Count = Annotated[int, Field(strict=True, ge=0, le=1_000_000)]
PRIVATE = {"Cache-Control": "no-store"}


class Sales(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    units: list[Count] = Field(min_length=1, max_length=366)


def sales_reports(database, current_owner, approved, original):
    """Look up the retained (revision, validated batch) by owner and key on the server."""
    jobs = Jobs(database)
    router = reports(database, current_owner, approved, batch_model=Sales)

    @router.get("/reports/{key}/sales.pdf", response_class=Response, responses={
        200: {"content": {"application/pdf": {"schema": {"type": "string", "format": "binary"}}}},
        404: {"description": "No such report for this owner"},
        409: {"description": "Pending or inconsistent with the original request"},
    })
    def get_pdf(key: Key, user=Depends(current_owner)):
        try:
            owner_key(user)
        except ValueError:
            raise HTTPException(403, headers=PRIVATE) from None
        receipt = jobs.read(user, key)
        if receipt is None:
            raise HTTPException(404, headers=PRIVATE)
        snapshot = original(user, key)
        if snapshot is None:
            raise HTTPException(409, "Check the saved approval.", headers=PRIVATE)
        revision, batch = snapshot
        try:
            data = download(receipt, key, revision, Sales.model_validate(batch).model_dump())
        except (Conflict, ValueError):
            raise HTTPException(409, "Check the original report.", headers=PRIVATE) from None
        return Response(data, media_type="application/pdf", headers={
            **PRIVATE, "Content-Disposition": 'attachment; filename="sales.pdf"',
        })

    return router
