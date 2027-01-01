"""Filter the starter workbook offline. Serve only the approved filtered copy."""
import hashlib
import io
import json
import os
import stat
import subprocess
import tempfile
from contextlib import closing
from dataclasses import dataclass
from pathlib import Path
from time import time
from uuid import UUID

CSV = "0521686ea4ff8ff6890666933705c377ba11b5cbc4a9bc39f91a015d6b43b10e"
FILTERED = "november-900.xlsx"
MINIMUM_CENTS, ROW_COUNT = 900, 9729
LIMIT = 512 * 1024
TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
PRIVATE = {"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"}


def read_file(path, limit):
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    try:
        info = os.fstat(fd)
        if not stat.S_ISREG(info.st_mode) or not 0 < info.st_size <= limit:
            raise ValueError("Expected a bounded regular file.")
        data = os.read(fd, limit + 1)
        if len(data) != info.st_size:
            raise ValueError("File changed during pickup.")
        return data
    finally:
        os.close(fd)


def prepare():
    """Run once in the trusted CLI folder, outside the API process."""
    from openpyxl import Workbook, load_workbook
    from save_xlsx import run

    if os.path.lexists(FILTERED):
        raise FileExistsError(FILTERED)
    run("november", "2026-11", True)
    folder = Path("xlsx-november-2026-11")
    receipt = json.loads(read_file(folder / "receipt.json", 1024))
    data = read_file(folder / "sales.xlsx", 4 * 1024 * 1024)
    if receipt["csvSha256"] != CSV or receipt["xlsxSha256"] != hashlib.sha256(data).hexdigest():
        raise ValueError("Check the original November export.")

    with closing(load_workbook(io.BytesIO(data), read_only=True)) as source:
        rows = source["Sales"].values
        header = ("account", "month", "row", "total_cents")
        if next(rows, None) != header:
            raise ValueError("Unexpected sales columns.")
        selected = []
        for i in range(100_000):
            row = next(rows, None)
            if row != ("alice", "2026-11", i, 17 * i % 997):
                raise ValueError("Unexpected starter row.")
            if row[3] >= MINIMUM_CENTS:
                selected.append(row)
        if next(rows, None) is not None or len(selected) != ROW_COUNT:
            raise ValueError("Unexpected row count.")

    book = Workbook(write_only=True)
    sheet = book.create_sheet("Sales")
    sheet.freeze_panes = "A2"
    sheet.column_dimensions["B"].width = 14
    sheet.column_dimensions["D"].width = 16
    sheet.append(header)
    for row in selected:
        sheet.append(row)
    with tempfile.TemporaryDirectory(dir=".") as tmp:
        path = Path(tmp) / FILTERED
        book.save(path)
        digest = hashlib.sha256(read_file(path, LIMIT)).hexdigest()
        os.link(path, FILTERED)
    return digest


@dataclass(frozen=True)
class Approval:
    owner: UUID
    expires_at: int  # UTC Unix seconds from the original server-side approval.
    sha256: str


def checked_november_sales(directory, current_user, grant, *, python):
    """Verify one fixed development grant before the app registers its routes."""
    if not Path(directory).is_absolute() or not Path(python).is_absolute():
        raise ValueError("Use absolute paths for the private directory and checker Python.")
    checker = Path(__file__).resolve().with_name("check_november_xlsx.py")
    # Keep the checker's test clock and temporary damage test outside the API.
    try:
        result = subprocess.run(
            [python, "-EsB", str(checker), grant.sha256], cwd=directory,
            stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            env={"TMPDIR": tempfile.gettempdir()}, timeout=60, check=True,
        )
    except (OSError, subprocess.SubprocessError):
        raise RuntimeError("Check the November workbook and verification environment.") from None
    if not result.stdout.startswith(b"9,729 rows. "):
        raise RuntimeError("Missing November verification result.")
    return november_sales(directory, current_user, lambda user: grant)


def november_sales(directory, current_user, approval):
    """Use the host's active user and synchronous server-side approval lookup."""
    from fastapi import APIRouter, Depends, HTTPException, Response

    if not Path(directory).is_absolute():
        raise ValueError("Supply the absolute private directory.")
    file = Path(directory) / FILTERED
    router = APIRouter(prefix="/exports/november")

    def read(user):
        if not isinstance(getattr(user, "id", None), UUID):
            raise HTTPException(404, headers=PRIVATE)
        grant = approval(user)
        if not isinstance(grant, Approval) or grant.owner != user.id:
            raise HTTPException(404, headers=PRIVATE)
        if type(grant.expires_at) is not int or time() >= grant.expires_at:
            raise HTTPException(410, headers=PRIVATE)
        try:
            data = read_file(file, LIMIT)
            if hashlib.sha256(data).hexdigest() != grant.sha256:
                raise ValueError
        except (OSError, ValueError):
            raise HTTPException(409, "Check the saved workbook.", headers=PRIVATE) from None
        if time() >= grant.expires_at:
            raise HTTPException(410, headers=PRIVATE)
        return grant, data

    @router.get("")
    def november_status(response: Response, user=Depends(current_user)):
        grant, data = read(user)
        response.headers.update(PRIVATE)
        return {"state": "ready", "month": "2026-11", "minimumCents": MINIMUM_CENTS,
                "rows": ROW_COUNT, "bytes": len(data), "expiresAtUnix": grant.expires_at,
                "download": "./november/download.xlsx"}

    @router.get("/download.xlsx", response_class=Response, responses={
        200: {"content": {TYPE: {"schema": {"type": "string", "format": "binary"}}}},
    })
    def november_download(user=Depends(current_user)):
        _, data = read(user)
        return Response(data, media_type=TYPE, headers={
            **PRIVATE, "Content-Disposition": f'attachment; filename="{FILTERED}"',
        })

    return router


if __name__ == "__main__":
    os.umask(0o077)
    try:
        print(f"{FILTERED} sha256={prepare()}")
    except (ImportError, OSError, ValueError, KeyError, subprocess.SubprocessError):
        raise SystemExit("Keep the files. Check the source and any previous output.") from None
