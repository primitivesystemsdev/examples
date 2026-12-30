"""A signed-in app approves one station and UTC day before POSTing the request ID."""

from datetime import date, datetime, timezone
from hashlib import sha256
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, Response

from first_worker.app_jobs.jobs import owner_key

from ..db import transaction

Key = Annotated[str, Path(pattern=r"^[a-zA-Z0-9_-]{1,64}$")]
NO_STORE = {"Cache-Control": "no-store"}


def refuse(code=404):
    raise HTTPException(code, headers=NO_STORE)


def receipt(db, identity, key):
    return db.execute("""
        SELECT station_id, day, state, rows, parts, bytes, sha256, expires_at
        FROM daily_exports WHERE owner_key = %s AND request_id = %s
    """, (identity, key)).fetchone()


def exports(database, current_owner, approved, can_read):
    """All callbacks use the app's current permissions. Keep its CSRF checks on POST.

    current_owner is a FastAPI dependency returning an int or UUID.
    approved(owner, key) returns the approved (station_id, day) or None.
    can_read(owner, station_id, day) must return True to deliver a receipt or part.
    """
    if not database.strip():
        raise ValueError("Choose the app database explicitly.")
    router = APIRouter()

    def owner(value=Depends(current_owner)):
        try:
            return value, owner_key(value)
        except ValueError:
            refuse(403)

    def present(user, key, saved, response):
        if saved is None or can_read(user, saved[0], saved[1]) is not True:
            refuse()
        _, _, state, rows, parts, size, digest, expiry = saved
        if state == "ready" and expiry <= datetime.now(timezone.utc):
            state = "expired"
        response.headers.update(NO_STORE)
        data = {"id": key, "state": state}
        if state == "ready":
            data.update(rows=rows, parts=parts, bytes=size, sha256=digest)
        return data

    @router.post("/exports/{key}", responses={202: {"description": "Pending"}})
    def save(key: Key, response: Response, actor=Depends(owner)):
        user, identity = actor
        grant = approved(user, key)
        if not (type(grant) is tuple and len(grant) == 2
                and type(grant[0]) is int and 0 < grant[0] < 2**63
                and type(grant[1]) is date):
            refuse(403)
        with transaction(database) as db:
            db.execute("""
                INSERT INTO daily_exports (owner_key, request_id, station_id, day)
                VALUES (%s, %s, %s, %s)
                ON CONFLICT (owner_key, request_id) DO NOTHING
            """, (identity, key, *grant))
            saved = receipt(db, identity, key)
            if not saved or saved[:2] != grant:
                refuse(409)
        data = present(user, key, saved, response)
        response.headers["Location"] = f"./{key}"
        if data["state"] == "pending":
            response.status_code = 202
        return data

    @router.get("/exports/{key}")
    def read(key: Key, response: Response, actor=Depends(owner)):
        user, identity = actor
        with transaction(database) as db:
            saved = receipt(db, identity, key)
        return present(user, key, saved, response)

    @router.get("/exports/{key}/parts/{part}")
    def download(key: Key, part: int, actor=Depends(owner)):
        user, identity = actor
        if not 0 <= part < 2**31:
            refuse()
        with transaction(database) as db:
            saved = db.execute("""
                SELECT station_id, day, expires_at, data, p.sha256
                FROM daily_exports e JOIN daily_parts p USING (owner_key, request_id)
                WHERE owner_key = %s AND request_id = %s AND p.part = %s
                  AND state = 'ready' AND expires_at > clock_timestamp()
            """, (identity, key, part)).fetchone()
        if saved is None or can_read(user, saved[0], saved[1]) is not True:
            refuse()
        _, _, expiry, data, digest = saved
        if expiry <= datetime.now(timezone.utc):
            refuse()
        if sha256(data).hexdigest() != digest:
            refuse(500)
        return Response(data, media_type="text/csv", headers={
            **NO_STORE,
            "Content-Disposition": f'attachment; filename="readings-{part}.csv"',
            "X-Part-Sha256": digest,
        })

    return router
