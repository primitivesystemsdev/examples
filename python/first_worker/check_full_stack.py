"""Run from the reviewed template's backend/ after mounting the selected router."""

import asyncio
import os
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from uuid import UUID

SCRIPT = Path(__file__).resolve()
OWNER = UUID(int=1)


async def check(phase, sales=False):
    # The parent starts each check in a new interpreter with synthetic settings.
    root = Path.cwd().parent
    variable = "SALES_DB" if sales else "REPORT_DB"
    if os.environ.get("HOME") != str(root) or os.environ.get(variable) != str(root / "jobs.sqlite"):
        raise SystemExit("Run check_full_stack.py with no arguments or --sales.")
    sys.path.insert(0, str(SCRIPT.parent))
    from httpx import ASGITransport, AsyncClient
    from sqlalchemy import event
    from sqlalchemy.engine import Engine

    @event.listens_for(Engine, "do_connect")
    def no_connection(*args, **kwargs):
        raise AssertionError("The test must not connect to the application database.")

    from app.api.deps import get_current_user
    from app.core.config import settings
    from app.main import app

    if sales:
        path = settings.API_V1_STR + "/sales/reports/may"
        batch = {"amounts": [17, 23]}
        changed = {"amounts": [23, 17]}
        revision = "575d6c9fd885599685bbe7efe7bebcf8c9b0d0a22a2883c8273059e418ecd26c"
        digest = "174bb6d1d8ea040a0b679f4934d3286c48c206b60be8b1c753068c97385d5cd1"
        result = {"total": 40}
    else:
        path = settings.API_V1_STR + "/reports/march"
        batch = {"invoices": [50, 75], "payment": 125}
        changed = {**batch, "payment": 126}
        revision = "c30f883cd0d825adebbfa73f635be3e89ac3d5fa3bfb42c727e70d6f8bd30407"
        digest = "db9a9e44052b8ed579e7166d357fa98fde984fea07fc7d48c1010d4ba6d49879"
        result = {"minimumInvoices": 2}
    user = SimpleNamespace(id=OWNER)
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver", trust_env=False,
    ) as client:
        assert (await client.get(path)).status_code == 401
        app.dependency_overrides[get_current_user] = lambda: user
        if phase == "submit":
            missing = await client.get(path)
            assert missing.status_code == 404
            assert missing.headers["cache-control"] == "no-store"
            if sales:
                assert (await client.post(path, json={"amounts": ["17", 23]})).status_code == 422
                assert (await client.post(path, json={**batch, "owner": str(OWNER)})).status_code == 422
                assert (await client.post(path.removesuffix("may") + "june", json=batch)).status_code == 403
            assert (await client.post(path, json=changed)).status_code == 403
            user.id = UUID(int=2)
            assert (await client.post(path, json=batch)).status_code == 403
            user.id = OWNER
            accepted = await client.post(path, json=batch)
            assert accepted.status_code == 202
            if sales:
                assert accepted.headers["location"] == "./may"
            print("Accepted. Discarding the response body.")
            return

        reply = await client.get(path)
        assert reply.status_code == 200
        receipt = reply.json()
        assert receipt["id"] == ("may" if sales else "march")
        assert receipt["revision"] == revision
        assert receipt["inputSha256"] == digest
        assert receipt["state"] == phase
        if phase == "succeeded":
            assert receipt["result"] == result
        user.id = UUID(int=2)
        assert (await client.get(path)).status_code == 404
        print(f"{phase} (other owner received 404)", receipt.get("result", ""))


def run(sales=False):
    with TemporaryDirectory() as tmp:
        root = Path(tmp).resolve()
        work = root / "backend"
        work.mkdir()  # The template resolves ../.env from here.
        db = str(root / "jobs.sqlite")
        clean = {"HOME": str(root), "TMPDIR": str(root), "PATH": os.defpath}

        def worker(action):
            env = clean.copy()
            command = ["-m", "sales_jobs" if sales else "report_jobs", action, db]
            if sales and action == "work":
                command = ["sales_report.py", "--finish-approved"]
                env.update(SALES_DB=db, SALES_ORIGINAL_OWNER=str(OWNER))
            subprocess.run(
                [sys.executable, "-EBS", *command],
                env=env, cwd=SCRIPT.parent, check=True, timeout=30,
            )

        def check_while_stopped(expected):
            for owner in (OWNER, UUID(int=2)):
                result = subprocess.run(
                    [sys.executable, "-EBS", "sales_report.py", "--check-approved"],
                    env=dict(clean, SALES_DB=db, SALES_ORIGINAL_OWNER=str(owner)),
                    cwd=SCRIPT.parent, timeout=30, capture_output=True, text=True,
                )
                if owner == OWNER:
                    assert result.returncode == 0 and result.stdout == expected + "\n"
                else:
                    assert result.returncode != 0 and not result.stdout

        def api(phase):
            env = dict(
                clean, FASTAPI_ENV="development", PROJECT_NAME="Test",
                FIRST_SUPERUSER="demo@example.com", FIRST_SUPERUSER_PASSWORD="unused",
                SECRET_KEY="synthetic-only", DATABASE_URL="postgresql://demo@127.0.0.1:1/unused",
            )
            prefix = "SALES" if sales else "REPORT"
            env[prefix + "_DB"] = db
            if phase == "submit":
                env[prefix + "_APPROVED_OWNER"] = str(OWNER)
            flags = ["--sales"] if sales else []
            subprocess.run(
                [sys.executable, "-IB", str(SCRIPT), *flags, phase],
                env=env, cwd=work, check=True, timeout=30,
            )

        worker("init")
        api("submit")
        if sales:
            check_while_stopped("pending")
        api("pending")
        worker("work")
        if sales:
            check_while_stopped("succeeded")
        api("succeeded")


if __name__ == "__main__":
    args = sys.argv[1:]
    sales = args[:1] == ["--sales"]
    if sales:
        args = args[1:]
    if not args:
        run(sales)
    elif len(args) == 1 and args[0] in {"submit", "pending", "succeeded"}:
        asyncio.run(check(args[0], sales))
    else:
        raise SystemExit("Run check_full_stack.py with no arguments or --sales.")
