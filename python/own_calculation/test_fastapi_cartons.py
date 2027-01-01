"""Mount the carton adapter in a fresh app and keep the queue across restarts."""

from hashlib import sha256
import json
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

HERE = Path(__file__).resolve().parent
PACKAGE = HERE.parent / "first_worker/app_jobs"
BATCH = {"units": 41, "slots_per_carton": 6}
KEY = "carton-check-1"

# Each invocation is a fresh host process in the adopter's directory.
# Only the test controls the signed-in owner. Nothing listens on a port.
CLIENT = """
import asyncio
import json
import sys
from unittest.mock import patch

from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from fastapi_cartons import carton_reports
from report_jobs.jobs import Jobs

database, revision, key = sys.argv[1:]
url = f"/cartons/reports/{key}"

async def exercise():
    def approved(user, request_id, version, batch):
        return (user == 7 and request_id == key and version == revision
                and batch == {"units": 41, "slots_per_carton": 6})

    app = FastAPI()
    app.include_router(carton_reports(database, lambda: owner, approved), prefix="/cartons")
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as api:
        for owner, body in json.load(sys.stdin):
            if body is None:
                with patch.object(Jobs, "submit", side_effect=AssertionError("GET submitted work")) as submit:
                    reply = await api.get(url)
                    submit.assert_not_called()
            else:
                reply = await api.post(url, json=body)
            print(json.dumps([reply.status_code, reply.json()]))

asyncio.run(exercise())
"""


class CartonApp(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.app = Path(temp.name).resolve()
        self.db = self.app / "orders.sqlite"
        package = self.app / "report_jobs"
        package.mkdir()
        for name in ("__init__.py", "__main__.py", "jobs.py", "routes.py"):
            shutil.copyfile(PACKAGE / name, package / name)
        shutil.copyfile(HERE / "fastapi_cartons.py", self.app / "fastapi_cartons.py")
        self.model = package / "calculation.py"
        self.source = (HERE / "cartons.py").read_bytes()
        self.model.write_bytes(self.source)
        self.revision = sha256(self.source).hexdigest()

    def command(self, *args, requests=None, ok=True):
        result = subprocess.run(
            [sys.executable, "-EsB", *args], cwd=self.app, text=True,
            input=json.dumps(requests), capture_output=True, timeout=30,
        )
        self.assertEqual(result.returncode == 0, ok, result.stderr or result.stdout)
        return result.stdout if ok else result.stderr

    def call(self, *requests):
        output = self.command("-c", CLIENT, self.db, self.revision, KEY, requests=requests)
        return [json.loads(line) for line in output.splitlines()]

    def check_pending(self, current, other=0):
        counts = self.command("-m", "report_jobs", "pending", self.db).splitlines()
        self.assertEqual(counts[:2], [
            f"{current} pending on this calculation.",
            f"{other} pending on other revisions.",
        ])

    def test_changed_source_after_import(self):
        self.command("-c", r"""
from pathlib import Path
import fastapi_cartons as adapter

db = Path.cwd() / "stale.sqlite"
source = Path.cwd() / "report_jobs" / "calculation.py"
source.write_bytes(source.read_bytes() + b"\n")
for setup in (lambda: adapter.create_queue(db),
              lambda: adapter.carton_reports(db, lambda: 7, lambda *args: False)):
    try:
        setup()
    except RuntimeError as error:
        assert "reviewed cartons.py" in str(error)
    else:
        raise AssertionError("Accepted a different calculation after import")
""")
        self.assertFalse((self.app / "stale.sqlite").exists())

    def test_preserve_partial_queue(self):
        wal = self.app / "orders.sqlite-wal"
        wal.write_bytes(b"previous")
        message = self.command("-m", "fastapi_cartons", self.db, ok=False)
        self.assertIn("Existing SQLite files", message)
        self.assertFalse(self.db.exists())
        self.assertEqual(wal.read_bytes(), b"previous")

    def test_owner_can_reopen_the_same_order(self):
        self.command("-m", "fastapi_cartons", self.db)
        denied = self.call(
            (8, BATCH), (7, dict(BATCH, units=42)), (7, dict(BATCH, units="41")),
            (7, dict(BATCH, slots_per_carton=0)), (7, dict(BATCH, owner=7)), (7, None),
        )
        self.assertEqual([code for code, _ in denied], [403, 403, 422, 422, 422, 404])
        self.check_pending(0)

        receipt = dict(id=KEY, state="pending", revision=self.revision,
                       inputSha256=sha256(b'{"slots_per_carton":6,"units":41}').hexdigest())
        self.assertEqual(self.call((7, BATCH)), [[202, receipt]])
        owner, other = self.call((7, None), (8, None))
        self.assertEqual(owner, [200, receipt])
        self.assertEqual(other[0], 404)
        self.check_pending(1)

        # A replacement worker cannot claim work approved for the original bytes.
        shutil.copyfile(PACKAGE / "calculation.py", self.model)
        another = self.app / "other.sqlite"
        self.assertIn("reviewed cartons.py", self.command("-m", "fastapi_cartons", another, ok=False))
        self.assertFalse(another.exists())
        failure = self.command("-m", "report_jobs", "work", self.db, ok=False)
        self.assertIn("another calculation revision", failure)
        self.check_pending(0, other=1)

        self.model.write_bytes(self.source)
        self.assertIn("Saved a result.", self.command("-m", "report_jobs", "work", self.db))
        owner, other = self.call((7, None), (8, None))
        result = {"cartons": 7, "empty_slots": 1}
        self.assertEqual(owner, [200, dict(receipt, state="succeeded", result=result)])
        self.assertEqual(other[0], 404)
        self.check_pending(0)


if __name__ == "__main__":
    unittest.main()
