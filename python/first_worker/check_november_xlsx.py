"""Check a fresh synthetic export with FastAPI in memory. No external sign-in."""
import asyncio
import hashlib
import io
import sys
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import get_ident
from types import SimpleNamespace
from unittest.mock import patch
from uuid import UUID

from fastapi import FastAPI, HTTPException
from httpx import ASGITransport, AsyncClient
from openpyxl import load_workbook

from november_xlsx import Approval, FILTERED, LIMIT, TYPE, november_sales, read_file

STATUS = "/api/v1/sales/exports/november"
DOWNLOAD = STATUS + "/download.xlsx"
DEADLINE = 1_900_000_000


async def check(directory, digest):
    owner = UUID(int=1)
    grant = Approval(owner, DEADLINE, digest)
    user = None

    def current_user():
        if user is None:
            raise HTTPException(401)
        return user

    loop_thread = get_ident()

    def approved(_):
        assert get_ident() != loop_thread
        return grant

    def client():
        app = FastAPI()
        router = november_sales(directory, current_user, approved)
        app.include_router(router, prefix="/api/v1/sales", tags=["sales"])
        return AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver",
                           trust_env=False, follow_redirects=False)

    with patch("november_xlsx.time", return_value=DEADLINE - 1) as clock:
        async with client() as api:
            assert (await api.get(STATUS)).status_code == 401
            user = SimpleNamespace(id=owner)
            response = await api.get(STATUS)
            assert response.status_code == 200 and "no-store" in response.headers["cache-control"]
            status = response.json()
            assert status["expiresAtUnix"] == DEADLINE and status["rows"] == 9729
            assert response.url.join(status["download"]).path == DOWNLOAD

        async with client() as api:
            user.id = UUID(int=2)
            for url in (STATUS, DOWNLOAD):
                assert (await api.get(url, params={"owner": str(owner)})).status_code == 404
            user.id = owner
            reply = await api.get(DOWNLOAD)
            assert reply.status_code == 200 and len(reply.content) == status["bytes"]
            assert reply.headers["content-type"] == TYPE
            assert reply.headers["content-disposition"].startswith("attachment;")
            assert "no-store" in reply.headers["cache-control"]
            assert hashlib.sha256(reply.content).hexdigest() == digest
            clock.return_value = DEADLINE
            for url in (STATUS, DOWNLOAD):
                assert (await api.get(url)).status_code == 410
            clock.side_effect = [DEADLINE - 1, DEADLINE]
            assert (await api.get(DOWNLOAD)).status_code == 410
            clock.side_effect = None
            clock.return_value = DEADLINE - 1
            (directory / FILTERED).write_bytes(b"changed")
            for url in (STATUS, DOWNLOAD):
                assert (await api.get(url)).status_code == 409
            grant = None
            assert (await api.get(DOWNLOAD)).status_code == 404

    with closing(load_workbook(io.BytesIO(reply.content), read_only=True)) as book:
        assert book.sheetnames == ["Sales"]
        rows = book["Sales"].values
        assert next(rows) == ("account", "month", "row", "total_cents")
        for i in range(100_000):
            cents = 17 * i % 997
            if cents >= 900:
                assert next(rows) == ("alice", "2026-11", i, cents)
        assert next(rows, None) is None


if __name__ == "__main__":
    if len(sys.argv) != 2 or not __debug__:
        raise SystemExit("Run without -O and supply the filtered file's original SHA-256.")
    data = read_file(Path(FILTERED), LIMIT)
    if hashlib.sha256(data).hexdigest() != sys.argv[1]:
        raise SystemExit("Check the original filtered file.")
    with TemporaryDirectory() as temp:
        root = Path(temp).resolve()
        (root / FILTERED).write_bytes(data)
        asyncio.run(check(root, sys.argv[1]))
    print("9,729 rows. Owner, expiry, revocation and changed-file checks passed.")
