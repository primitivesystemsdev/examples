"""No SDK or provider required. Exercise the callbacks against the real local queue."""

import json
import unittest
from contextlib import closing
from dataclasses import replace
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from first_worker import local
from forecasts import connect, record_stock
from openai_forecast import ForecastTools, Selection


class ForecastToolTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        root = Path(self.enterContext(TemporaryDirectory())).resolve()
        self.path = root / "shop.sqlite"
        self.item = Selection(self.path, 1, local.init(self.path))
        self.permissions = {"read", "start"}
        self.tools = ForecastTools(self.item, lambda item, action: action in self.permissions)

    async def test_arguments_and_revocation(self):
        for raw in ('{"owner":1}', '{"revision":"other"}', '["start"]', "bad json"):
            self.assertEqual(await self.tools.request(None, raw), '{"state":"unavailable"}')
        self.permissions.remove("start")
        self.assertEqual(await self.tools.request(None, "{}"), '{"state":"unavailable"}')
        self.assertEqual(await self.tools.status(None, "{}"), '{"state":"ready"}')
        self.permissions.clear()
        self.assertEqual(await self.tools.status(None, "{}"), '{"state":"unavailable"}')

    async def test_missing_or_stale_selection(self):
        missing = self.path.with_name("missing.sqlite")
        with closing(connect(self.path)) as db:
            record_stock(db, 1, 1, 299, local.TARGET)
        for item in (self.item, replace(self.item, database=missing)):
            tool = ForecastTools(item, self.tools.authorize)
            for callback in (tool.status, tool.request):
                self.assertEqual(await callback(None, "{}"), '{"state":"unavailable"}')
        self.assertFalse(missing.exists())

    async def test_fresh_reader_never_requeues(self):
        await self.tools.request(None, "{}")  # Caller never sees the answer.
        before = self.path.read_bytes()
        other = ForecastTools(replace(self.item, owner=2), self.tools.authorize)
        self.assertEqual(await other.status(None, "{}"), '{"state":"unavailable"}')
        self.assertEqual(await other.request(None, "{}"), '{"state":"unavailable"}')
        self.permissions.remove("start")
        reader = ForecastTools(self.item, self.tools.authorize)
        self.assertEqual(await reader.status(None, "{}"), '{"state":"pending"}')
        self.assertEqual(self.path.read_bytes(), before)
        answer = {"trials": 100000, "stockouts": 3, "totalShortfall": 7}
        with patch.object(local, "calculate", return_value=answer):
            local.work(self.path, self.item.revision)
        self.assertEqual(await reader.status(None, "{}"), '{"state":"pending"}')
        local.status(self.path, self.item.revision)
        self.assertEqual(await reader.status(None, "{}"), '{"state":"succeeded"}')
        self.permissions.add("counts")
        self.assertEqual(json.loads(await reader.status(None, "{}")),
                         {"state": "succeeded", "stockouts": 3, "trials": 100000})

    async def test_worker_reply_lost_after_acceptance(self):
        with patch("openai_forecast.LocalJob", return_value=local.LocalJob(self.path, lose_reply=True)):
            self.assertEqual(await self.tools.request(None, "{}"), '{"state":"unavailable"}')
        with patch.object(local.LocalJob, "_submit_prechecked", side_effect=AssertionError):
            self.assertEqual(await self.tools.status(None, "{}"), '{"state":"unconfirmed"}')
            self.assertEqual(await self.tools.request(None, "{}"), '{"state":"unconfirmed"}')
        with closing(connect(self.path)) as db:
            self.assertEqual(db.execute("SELECT COUNT(*) FROM demo").fetchone()[0], 1)


if __name__ == "__main__":
    unittest.main()
