"""One synthetic FastAPI submission and one separate worker. No listening socket."""

from hashlib import sha256
from io import BytesIO
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from pypdf import PdfReader

from .api import sales_reports
from .calculation import calculate
from .demo import BATCH, KEY, OWNER
from .jobs import Jobs, encode
from .report import download


class LostReply(Exception):
    pass


class SalesTest(unittest.IsolatedAsyncioTestCase):
    async def test_restart(self):
        with TemporaryDirectory() as tmp:
            database = Path(tmp).resolve() / "sales.sqlite"
            jobs = Jobs(database)
            jobs.init()
            original = {(OWNER, KEY): (jobs.revision, BATCH)}

            def client(user, *, drop=False):
                app = FastAPI()

                def approved(owner, key, revision, batch):
                    return drop and original.get((owner, key)) == (revision, batch)

                app.include_router(sales_reports(
                    database, lambda: user, approved, lambda o, k: original.get((o, k)),
                ))

                async def lose_reply(scope, receive, send):
                    async def discard(message):
                        if message["type"] == "http.response.start":
                            self.assertEqual(message["status"], 202)
                            raise LostReply
                    await app(scope, receive, discard)

                transport = ASGITransport(app=lose_reply if drop else app)
                return AsyncClient(transport=transport, base_url="http://test")

            url = f"/reports/{KEY}"
            pdf = url + "/sales.pdf"
            async with client(OWNER, drop=True) as api:
                with self.assertRaises(LostReply):
                    await api.post(url, json=BATCH)

            async with client(OWNER) as api:
                self.assertEqual((await api.get(url)).json()["state"], "pending")
                self.assertEqual((await api.get(pdf)).status_code, 409)
                self.assertEqual((await api.post(url, json=BATCH)).status_code, 403)
                for counts in [[], [True], [-1], [1_000_001], [0] * 367]:
                    self.assertEqual((await api.post(url, json={"units": counts})).status_code, 422)

            # The worker exits just after commit, before returning a success message.
            child = subprocess.run([
                sys.executable, "-EB", "-c",
                "import os, sys\n"
                "from sales_jobs.demo import BATCH, KEY, OWNER, Jobs\n"
                "q = Jobs(sys.argv[1])\n"
                "saved = q.work_approved(OWNER, KEY, q.revision, BATCH)\n"
                "os._exit(23 if saved else 24)\n",
                str(database),
            ], cwd=Path(__file__).resolve().parents[1], timeout=30)
            self.assertEqual(child.returncode, 23)
            receipt = jobs.read(OWNER, KEY)
            data = download(receipt, KEY, jobs.revision, BATCH)
            self.assertFalse(jobs.work_approved(OWNER, KEY, jobs.revision, BATCH))
            pages = PdfReader(BytesIO(data)).pages
            self.assertGreater(len(pages), 1)
            lines = [line for page in pages for line in page.extract_text().splitlines()]
            expected = ["Units sold: 1584"]
            expected.extend(f"Day {i}: {n}" for i, n in enumerate(BATCH["units"], 1))
            self.assertEqual(lines, expected)

            async with client(OWNER + 1) as api:
                self.assertEqual((await api.get(url)).status_code, 404)
                self.assertEqual((await api.get(pdf)).status_code, 404)
            async with client(OWNER) as api:
                for _ in range(2):
                    reply = await api.get(pdf)
                    self.assertEqual(reply.status_code, 200)
                    self.assertEqual(reply.content, data)
                    self.assertEqual(reply.headers["content-type"], "application/pdf")
                    self.assertEqual(reply.headers["cache-control"], "no-store")
                    self.assertEqual(sha256(data).hexdigest(), receipt["result"]["sha256"])
                original[OWNER, KEY] = (jobs.revision, {"units": [0]})
                self.assertEqual((await api.get(pdf)).status_code, 409)

    def test_largest_counts_fit(self):
        result = calculate({"units": [1_000_000] * 366})
        self.assertLessEqual(len(encode(result)), 65536)


if __name__ == "__main__":
    unittest.main()
