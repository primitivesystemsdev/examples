"""Run a local POST, a worker and a recovery check. No sockets or credentials."""

import argparse
import hashlib
import multiprocessing
import tempfile
from pathlib import Path
from unittest import TestCase

from report_jobs.jobs import Jobs

BATCH = {"payment": 125, "invoices": [40, 85, 35]}
SAVED_INPUT = b'{"invoices":[40,85,35],"payment":125}'


def open_app(path, owner, notify):
    # The worker imports neither the app nor JsWeb.
    from jsweb import TestClient
    from receipt import reports

    return TestClient(reports(path, owner, notify))


def submit(path):
    check = TestCase()
    observed = []

    def offline():
        observed.append(Jobs(path).read(1, "march")["state"])
        raise ConnectionError("demo notification failed")

    with (
        open_app(path, 1, offline) as client,
        check.assertLogs("jsweb", level="ERROR") as log,
    ):
        # Ignore the response body. We know the ID even if the reply goes missing.
        check.assertEqual(client.post("/march").status_code, 202)
    check.assertEqual(observed, ["pending"])
    check.assertIn("demo notification failed", "\n".join(log.output))
    print("202 sent. The notification failed after the save.", flush=True)


def drop_reply(path):
    from jsweb import TestClient
    from receipt import reports

    check = TestCase()
    events = []
    app = reports(path, 1, lambda: events.append("notified"))

    class LostBody(Exception):
        pass

    async def disconnect(scope, receive, send):
        async def deliver(message):
            if message["type"] == "http.response.body":
                raise LostBody
            await send(message)
            if message["type"] == "http.response.start":
                events.append(message["status"])

        await app(scope, receive, deliver)

    with check.assertRaises(LostBody):
        TestClient(disconnect).post("/march")
    check.assertEqual(events, [202])
    print("Lost the POST body after 202. The callback never ran.", flush=True)


def work(path):
    jobs = Jobs(path)
    check = TestCase()
    check.assertTrue(jobs.work_request(1, "march"))
    check.assertFalse(jobs.work_request(1, "march"))


def run_process(target, path):
    child = multiprocessing.get_context("spawn").Process(target=target, args=(path,))
    child.start()
    child.join(30)
    if child.is_alive():
        child.terminate()
        child.join()
        raise TimeoutError(target.__name__)
    if child.exitcode != 0:
        raise RuntimeError(f"{target.__name__} exited with {child.exitcode}")


def main(path, first_app):
    jobs = Jobs(path)
    jobs.init()
    check = TestCase()
    others = [(1, "april"), (3, "march")]
    for owner, key in others:
        jobs.submit(owner, key, BATCH)
    pending = {
        "id": "march",
        "revision": jobs.revision,
        "state": "pending",
        "inputSha256": hashlib.sha256(SAVED_INPUT).hexdigest(),
    }

    run_process(first_app, path)  # The app process exits here.
    notices = []

    def unexpected():
        notices.append(True)

    with open_app(path, 2, unexpected) as other:
        check.assertEqual(other.get("/march").status_code, 404)

    def read_original(expected):
        with open_app(path, 1, unexpected) as client:
            response = client.get("/march")
        check.assertEqual(response.status_code, 200)
        check.assertEqual(response.json(), expected)
        print("GET /march", expected["state"], flush=True)

    read_original(pending)
    run_process(work, path)
    answer = {"minimumInvoices": 2}
    read_original({**pending, "state": "succeeded", "result": answer})
    print(answer)

    check.assertEqual(notices, [])
    for owner, key in others:
        check.assertEqual(jobs.read(owner, key)["state"], "pending")
    print("One completion. Both unrelated jobs are still pending.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--drop-body",
        action="store_true",
        help="lose the reply before JsWeb can run the callback",
    )
    options = parser.parse_args()
    with tempfile.TemporaryDirectory() as folder:
        database = Path(folder).resolve() / "jobs.sqlite"
        main(database, drop_reply if options.drop_body else submit)
