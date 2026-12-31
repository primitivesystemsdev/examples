"""Offline Falcon exercise. The web app and worker share only the private queue."""

import json
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

from falcon import asgi, testing

from first_worker.app_jobs.jobs import REVISION, Jobs

from .resource import Reports

URL = "/reports/march"


def client(database, owner, *, start=False, readable=True, invoices=(50, 75)):
    class FixtureSession:
        async def process_request(self, req, resp):
            req.context.owner_id = owner
            req.context.may_start_reports = start

    def approved(account, key):
        # Both customers have a review, but only customer 7 queues theirs.
        if readable and account in (7, 8) and key == "march":
            return REVISION, {"invoices": list(invoices), "payment": 125}
        return None

    app = asgi.App(middleware=[FixtureSession()])
    app.add_route("/reports/{key}", Reports(database, approved))
    return testing.TestClient(app)


def expect(response, status):
    if response.status_code != status or "no-store" not in response.headers["cache-control"]:
        raise AssertionError(f"Expected an uncacheable {status}, got {response.status_code}")


def check(database):
    jobs = Jobs(database)
    jobs.init()
    expect(client(database, None).simulate_get(URL), 403)
    expect(client(database, 7).simulate_post(URL), 403)
    expect(client(database, 7, start=True).simulate_post(URL, body=b"changed"), 400)
    expect(client(database, 7).simulate_get(URL), 404)

    # Discard the reply and the app. The next client knows only the original ID.
    expect(client(database, 7, start=True).simulate_post(URL), 202)
    pending = client(database, 7).simulate_get(URL)
    expect(pending, 200)
    if pending.json["state"] != "pending":
        raise AssertionError("Expected the worker to be stopped")
    expect(client(database, 8).simulate_get(URL), 404)
    expect(client(database, 7, start=True, invoices=(125,)).simulate_post(URL), 409)

    subprocess.run(
        [sys.executable, "-EBS", "-m", "first_worker.app_jobs", "work", str(database)],
        cwd=Path(__file__).resolve().parents[1], check=True, timeout=15, stdout=subprocess.DEVNULL,
    )
    done = client(database, 7).simulate_get(URL)
    expect(done, 200)
    expected = {**pending.json, "state": "succeeded", "result": {"minimumInvoices": 2}}
    if done.json != expected or done.json != jobs.read(7, "march"):
        raise AssertionError("Expected the saved answer for the original request")
    expect(client(database, 8).simulate_get(URL), 404)
    expect(client(database, 7, readable=False).simulate_get(URL), 404)
    expect(client(database, 7, readable=False, start=True).simulate_post(URL), 404)
    expect(client(database, 7, invoices=(125,)).simulate_get(URL), 409)
    replay = client(database, 7, start=True).simulate_post(URL)
    expect(replay, 200)
    if replay.json != expected or replay.headers["location"] != "./march":
        raise AssertionError("Duplicate delivery changed the report")
    return done.json


if __name__ == "__main__":
    with TemporaryDirectory() as directory:
        print(json.dumps(check(Path(directory).resolve() / "queue.sqlite")))
