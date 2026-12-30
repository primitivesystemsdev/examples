"""Exercise the real ORM, handoff and queue in temporary directories."""

import json
import sqlite3
import unittest
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory

from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from sales import (
    APPROVED, DAY, KEY, REVISION, SHOP, Base, Jobs, Order, ReportHandoff, Sales,
    approved, ledger, paid_sales, run,
)


class CloseDayTest(unittest.TestCase):
    def test_late_change_cannot_rewrite_the_original(self):
        folder = Path(self.enterContext(TemporaryDirectory())) / "day"
        self.assertEqual(run("save", folder).status_code, 202)
        with self.assertRaises(FileExistsError):
            run("save", folder)
        with closing(sqlite3.connect(folder / "orders.sqlite")) as db, db:
            db.execute("UPDATE orders SET cents = 1 WHERE id = 1")
        saved = json.loads(run("status", folder).body)
        self.assertEqual(saved["state"], "pending")

        path = folder / "queue.sqlite"
        reports = ReportHandoff(path, approved, batch_model=Sales)
        changed = {"amounts": [1, 475, 800]}
        with self.assertRaises(HTTPException) as denied:
            reports.submit(SHOP, KEY, REVISION, changed)
        self.assertEqual(denied.exception.status_code, 403)
        with self.assertRaises(HTTPException) as mismatch:
            reports.receipt(SHOP, KEY, REVISION, changed)
        self.assertEqual(mismatch.exception.status_code, 409)
        with self.assertRaises(HTTPException) as missing:
            reports.receipt(8, KEY, REVISION, APPROVED)
        self.assertEqual(missing.exception.status_code, 404)

        result = json.loads(run("work", folder).body)
        self.assertEqual(result["state"], "succeeded")
        self.assertEqual(result["result"], {"total": 2525})
        self.assertEqual(result["inputSha256"], saved["inputSha256"])
        self.assertFalse(Jobs(path).work_approved(SHOP, KEY, REVISION, APPROVED))
        self.assertEqual(json.loads(run("status", folder).body), result)

    def test_status_cannot_initialize_a_queue(self):
        folder = Path(self.enterContext(TemporaryDirectory())) / "missing"
        with self.assertRaises(HTTPException) as unavailable:
            run("status", folder)
        self.assertEqual(unavailable.exception.status_code, 503)
        self.assertFalse(folder.exists())


class PageTest(unittest.IsolatedAsyncioTestCase):
    async def test_exact_limit_and_overflow(self):
        folder = Path(self.enterContext(TemporaryDirectory()))
        engine = ledger(folder / "orders.sqlite")
        self.addAsyncCleanup(engine.dispose)
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        async with AsyncSession(engine) as session:
            def order(i):
                return Order(id=i, shop=SHOP, day=DAY, state="paid", cents=i)

            session.add_all(order(i) for i in range(1, 101))
            await session.commit()
            await session.execute(text("BEGIN"))
            with self.assertRaisesRegex(ValueError, "No paid"):
                await paid_sales(session, 8, DAY)
            self.assertEqual(await paid_sales(session, SHOP, DAY), {"amounts": list(range(1, 101))})
            session.add(order(101))
            await session.commit()
            await session.execute(text("BEGIN"))
            with self.assertRaisesRegex(ValueError, "partial"):
                await paid_sales(session, SHOP, DAY)


if __name__ == "__main__":
    unittest.main()
