"""Lose a WSGI reply after commit and recover by ID. Local fixtures only."""

import hashlib
import io
import json
import os
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from wsgiref.util import setup_testing_defaults

from first_worker.app_jobs.jobs import Jobs

OWNER = 7
KEY = "march"
URL = f"/reports/{KEY}"
BATCH = {"invoices": [50, 75], "payment": 125}
LOST_REPLY = 73


def report(jobs):
    """One fixed, preapproved report. The harness supplies the signed-in owner."""
    def app(environ, start_response):
        owner = environ["demo.owner"]
        method = environ["REQUEST_METHOD"]
        headers = [
            ("Cache-Control", "private, no-store"),
            ("Content-Type", "application/json"),
        ]
        if environ["PATH_INFO"] == URL:
            if method == "POST" and owner == OWNER:
                receipt = jobs.submit(owner, KEY, BATCH)
                status = "202 Accepted" if receipt["state"] == "pending" else "200 OK"
                start_response(status, headers + [("Location", URL)])
                return [json.dumps(receipt).encode()]
            if method == "GET":
                receipt = jobs.read(owner, KEY)
                if receipt is not None:
                    start_response("200 OK", headers)
                    return [json.dumps(receipt).encode()]
        start_response("404 Not Found", headers)
        return [b'{"error":"Report not found"}']

    return app


def request(method, owner):
    env = {
        "REQUEST_METHOD": method, "PATH_INFO": URL, "SCRIPT_NAME": "",
        "QUERY_STRING": "", "demo.owner": owner,
    }
    setup_testing_defaults(env)
    return env


def lose_reply(database):
    # Only the disposable POST process exits. No headers or body reach a client.
    def disconnect(status, headers):
        if status == "202 Accepted" and dict(headers)["Location"] == URL:
            os._exit(LOST_REPLY)
        raise RuntimeError(status)

    report(Jobs(database))(request("POST", OWNER), disconnect)


def read(database, owner):
    status = None
    body = io.BytesIO()

    def capture(line, headers):
        nonlocal status
        assert dict(headers)["Cache-Control"] == "private, no-store"
        status = line
        return body.write

    for chunk in report(Jobs(database))(request("GET", owner), capture):
        body.write(chunk)
    return status, json.loads(body.getvalue())


def check(database):
    jobs = Jobs(database)
    jobs.init()
    post = """import sys
from gunicorn_report.check import lose_reply
lose_reply(sys.argv[1])
"""
    child = subprocess.run([sys.executable, "-EBS", "-c", post, database], timeout=15)
    assert child.returncode == LOST_REPLY, child.returncode

    # Compare the original approval before starting any work.
    pending = {
        "id": KEY, "state": "pending", "revision": jobs.revision,
        "inputSha256": hashlib.sha256(b'{"invoices":[50,75],"payment":125}').hexdigest(),
    }
    missing = ("404 Not Found", {"error": "Report not found"})
    assert read(database, OWNER) == ("200 OK", pending)
    assert read(database, 8) == missing
    assert jobs.pending_counts() == (1, 0)
    print(f"POST reply lost. GET {URL} found one pending report.", flush=True)

    subprocess.run(
        [sys.executable, "-EBS", "-m", "first_worker.app_jobs", "work", database],
        check=True, timeout=15,
    )
    done = {**pending, "state": "succeeded", "result": {"minimumInvoices": 2}}
    assert read(database, OWNER) == ("200 OK", done)
    assert read(database, 8) == missing
    assert jobs.pending_counts() == (0, 0)
    print(f"GET {URL} returned minimumInvoices=2. Other owner got 404.")


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Run with assertions enabled.")
    with TemporaryDirectory() as folder:
        check(Path(folder).resolve() / "reports.sqlite")
