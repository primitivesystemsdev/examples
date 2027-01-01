"""Watch a saved forecast from an existing app's signed-in session."""

import logging
import sqlite3
from collections.abc import Awaitable, Callable
from contextlib import closing
from pathlib import Path

from anyio import fail_after, sleep, to_thread
from fastapi import APIRouter, Depends, Request, Response
from forecasts import MissingForecast, current
from sse_starlette import EventSourceResponse, JSONServerSentEvent

CHECKS = 12
INTERVAL = 5
LOOKUP = 5  # Seconds for each session recheck.
TERMINAL = {"succeeded", "failed", "cancelled", "timed_out"}
log = logging.getLogger(__name__)


def forecast_events(
    database,
    *,
    reader,
    recheck: Callable[[Request], Awaitable[int | None]] | None = None,
):
    """recheck returns the current owner ID from server-side state, or None.

    It runs before the stream opens and before each event. The request keeps the
    cookie that opened the connection. recheck can see that session revoked on the
    server, but not a new cookie set in the browser. Release any store connection
    before returning.
    """
    routes = APIRouter(prefix="/forecasts")
    uri = Path(database).resolve().as_uri() + "?mode=ro"
    headers = {"Cache-Control": "private, no-store"}

    def snapshot(owner, revision):
        # No open connection during a send or a wait. Recheck current ownership.
        with closing(sqlite3.connect(uri, uri=True, timeout=1)) as db:
            db.row_factory = sqlite3.Row
            return current(db, owner, revision)

    async def still_signed_in(request, owner):
        if recheck is None:
            return True
        try:
            with fail_after(LOOKUP):
                found = await recheck(request)
        except Exception as error:  # Fail closed. Cancellation still propagates.
            log.warning("Session recheck unavailable: %s", type(error).__name__)
            return False
        return type(found) is int and found == owner

    # Close a yielding reader's transaction before waiting for the worker.
    @routes.get(
        "/{revision}/events",
        response_class=EventSourceResponse,
        responses={200: {"content": {"text/event-stream": {}}}, 204: {}},
    )
    async def events(
        request: Request, revision: str, owner: int = Depends(reader, scope="function")
    ):
        # bool is an int subclass. A login flag is never an owner ID.
        valid = type(owner) is int and 0 < owner < 2**63
        if recheck is not None and not valid:
            return Response(status_code=403, headers=headers)
        # Authorize before considering the browser's resume position.
        try:
            saved = await to_thread.run_sync(snapshot, owner, revision)
        except MissingForecast:
            return Response(status_code=404, headers=headers)
        except sqlite3.OperationalError:
            return Response(status_code=503, headers=headers)
        if not await still_signed_in(request, owner):
            return Response(status_code=403, headers=headers)

        state = saved["state"]
        last = request.headers.get("last-event-id", "")
        if state in TERMINAL and last == f"{revision}.{state}":
            return Response(status_code=204, headers=headers)
        if last not in ("", f"{revision}.pending") or (
            state != "pending" and state not in TERMINAL
        ):
            return Response(status_code=409, headers=headers)

        async def changes():
            previous = last
            for attempt in range(CHECKS):
                if attempt:
                    await sleep(INTERVAL)
                try:
                    data = await to_thread.run_sync(snapshot, owner, revision)
                except (MissingForecast, sqlite3.OperationalError):
                    return  # The next connection goes through the full checks.
                state = data["state"]
                if state != "pending" and state not in TERMINAL:
                    return
                position = f"{revision}.{state}"
                if position != previous:
                    if not await still_signed_in(request, owner):
                        return
                    yield JSONServerSentEvent(data=data, id=position, retry=5000)
                    previous = position
                if state in TERMINAL:
                    return

        return EventSourceResponse(changes(), headers=headers, send_timeout=5)

    return routes
