"""Synthetic identities only, no login. Keep this demo inside the container.
Run from /app with uvicorn api:app --host 127.0.0.1 --port 8000.
"""

import os
from datetime import date

import psycopg
from fastapi import FastAPI, HTTPException, Request, Response

from postgres_reports.db import transaction
from postgres_reports.readings.routes import exports

DATABASE = os.environ["REPORT_DSN"]
STATION_DAY = (7, date(2026, 3, 8))  # UTC
app = FastAPI(openapi_url=None)


def current_owner(request: Request) -> int:
    accounts = request.headers.getlist("x-demo-account")
    if accounts == ["north"]:
        return 1
    if accounts == ["south"]:
        return 2
    raise HTTPException(403, headers={"Cache-Control": "no-store"})


def approved(owner, key):
    return STATION_DAY if owner == 1 and key == "daily-1" else None


def can_read(owner, station_id, day):
    return owner == 1 and (station_id, day) == STATION_DAY


app.include_router(exports(DATABASE, current_owner, approved, can_read))


@app.get("/health")
def health():
    # The app reads receipts and parts. Only the worker can read the source.
    try:
        with transaction(DATABASE) as db:
            db.execute("""
                SELECT owner_key, request_id, station_id, day, state, created_at,
                       rows, parts, bytes, sha256, expires_at
                FROM daily_exports LIMIT 0
            """)
            db.execute("""
                SELECT owner_key, request_id, part, data, sha256
                FROM daily_parts LIMIT 0
            """)
    except psycopg.Error:
        raise HTTPException(503, headers={"Cache-Control": "no-store"}) from None
    return Response(status_code=200, headers={"Cache-Control": "no-store"})
