"""Exercise the routes in memory and print only the verified synthetic GET body."""

import asyncio
import json
import subprocess
import sys
from dataclasses import replace
from pathlib import Path
from tempfile import TemporaryDirectory

from httpx import ASGITransport, AsyncClient, ReadTimeout
from starlette.applications import Starlette
from starlette.authentication import AuthCredentials, AuthenticationBackend, SimpleUser
from starlette.middleware.authentication import AuthenticationMiddleware
from starlette.routing import Mount

from first_worker.app_jobs.jobs import Jobs

from .routes import Approval, report_routes


def require(ok, message):
    if not ok:
        raise AssertionError(message)


async def exercise(path):
    jobs = Jobs(path)
    jobs.init()
    march = Approval(7, "march", jobs.revision, (50, 75), 125, may_start=True)
    grants = {7: march, 8: replace(march, owner=8, invoices=(125,))}
    headers = {"Idempotency-Key": "march"}
    url = "/billing/reports/march"

    def client(owner, *, lose_reply=False, database=path):
        class SignedIn(AuthenticationBackend):
            async def authenticate(self, conn):
                if owner is None:
                    return None
                user = SimpleUser("fixture")
                user.id = owner
                return AuthCredentials(["authenticated"]), user

        def load(account, key):
            return grants.get(account) if key == "march" else None

        app = Starlette(routes=[Mount("/billing", routes=report_routes(database, load))])
        app.add_middleware(AuthenticationMiddleware, backend=SignedIn())

        async def drop(scope, receive, send):
            async def timeout(message):
                require(message["status"] == 202, "expected a committed request")
                raise ReadTimeout("lost the reply")
            await app(scope, receive, timeout)

        transport = ASGITransport(app=drop if lose_reply else app)
        return AsyncClient(transport=transport, base_url="http://test")

    async def expect(request, status):
        response = await request
        require(response.status_code == status, f"expected {status}, got {response.status_code}")
        require("no-store" in response.headers["cache-control"], "receipt may be cached")
        return response

    async with client(None) as api:
        await expect(api.post("/billing/reports", headers=headers), 403)
    async with client(7) as api:
        await expect(api.post("/billing/reports"), 400)
        await expect(api.post("/billing/reports", headers=headers, json={"payment": 1}), 400)
        await expect(api.get(url), 404)
    async with client(7, lose_reply=True) as api:
        try:
            await api.post("/billing/reports", headers=headers)
        except ReadTimeout:
            pass
        else:
            raise AssertionError("expected the caller to lose its reply")

    async with client(7) as api:
        pending = (await expect(api.get(url), 200)).json()
        require(pending["state"] == "pending", "lost the request")
        repeat = await expect(api.post("/billing/reports", headers=headers), 202)
        require(repeat.json() == pending, "changed the pending receipt")
        require(repeat.url.join(repeat.headers["location"]).path == url, "wrong status URL")
        # Same answer, different input. Both paths must reject the changed approval.
        grants[7] = replace(march, invoices=(50, 75, 100))
        await expect(api.post("/billing/reports", headers=headers), 409)
        await expect(api.get(url), 409)
        grants[7] = replace(march, revision="old")
        await expect(api.post("/billing/reports", headers=headers), 409)
        grants[7] = march
    async with client(8) as api:
        await expect(api.get(url), 404)

    await asyncio.to_thread(
        subprocess.run, [sys.executable, "-EBS", "-m", "first_worker.app_jobs", "work", str(path)],
        cwd=Path(__file__).resolve().parents[1], check=True, stdout=subprocess.DEVNULL, timeout=15,
    )
    async with client(7) as api:
        done = await expect(api.get(url), 200)
        expected = {**pending, "state": "succeeded", "result": {"minimumInvoices": 2}}
        require(done.json() == expected, "unexpected saved answer")
        replay = await expect(api.post("/billing/reports", headers=headers), 200)
        require(replay.json() == expected, "changed the finished receipt")
        grants[7] = replace(march, may_start=False)
        await expect(api.post("/billing/reports", headers=headers), 403)
        require((await expect(api.get(url), 200)).json() == expected, "read-only access failed")
        del grants[7]
        await expect(api.get(url), 404)
        await expect(api.post("/billing/reports", headers=headers), 404)
    async with client(8) as api:
        await expect(api.get(url), 404)
    missing = path.with_name("missing.sqlite")
    async with client(8, database=missing) as api:
        await expect(api.get(url), 503)
    require(not missing.exists(), "a check created a new queue")
    with jobs.connect("ro") as db:
        require(db.execute("SELECT count(*) FROM app_jobs").fetchone() == (1,), "duplicate job")
    return done.json()


if __name__ == "__main__":
    with TemporaryDirectory() as private:
        print(json.dumps(asyncio.run(exercise(Path(private).resolve() / "jobs.sqlite"))))
