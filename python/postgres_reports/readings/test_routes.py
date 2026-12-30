"""Synthetic daily readings, a disposable PostgreSQL schema and FastAPI in memory."""

import asyncio
import hashlib
import os
import unittest
from concurrent.futures import ProcessPoolExecutor
from datetime import date
from multiprocessing import get_context
from pathlib import Path
from unittest.mock import patch
from uuid import UUID, uuid4

from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from psycopg import ServerCursor
from psycopg.conninfo import make_conninfo
from psycopg.errors import CheckViolation

from first_worker.app_jobs.jobs import owner_key

from ..db import transaction
from . import worker
from .routes import exports
from .worker import expire_one, work_one

OTHER = UUID(int=1)
APPROVED = (7, date(2026, 3, 8))
HEADER = b"reading_id,observed_at,level_mm\n"
PENDING = {"id": "daily-1", "state": "pending"}


def digest(data):
    return hashlib.sha256(data).hexdigest()


class DailyExportsTest(unittest.TestCase):
    def setUp(self):
        base = os.environ.get("TEST_REPORT_DSN", "")
        if not base.strip():
            self.skipTest("Set TEST_REPORT_DSN to a disposable PostgreSQL database.")
        schema = "test_daily_" + uuid4().hex
        self.database = make_conninfo(
            base,
            options=(
                f"-csearch_path={schema} -clock_timeout=5s -cstatement_timeout=10s "
                "-cTimeZone=America/New_York"
            ),
        )
        with transaction(base) as db:
            db.execute(f"CREATE SCHEMA {schema}")
            db.execute(f"SET LOCAL search_path TO {schema}")
            db.execute(Path(__file__).with_name("schema.sql").read_text())

        def cleanup():
            with transaction(base) as db:
                db.execute(f"DROP SCHEMA {schema} CASCADE")

        self.addCleanup(cleanup)
        with transaction(self.database) as db:
            self.assertEqual(db.execute("SELECT current_schema()").fetchone(), (schema,))

    def call(self, status, method="GET", *, user=1, approval=APPROVED, allowed=True, part=None):
        # Each request starts with a new app. Only the database survives.
        def approved(owner, key):
            return approval if (owner, key) == (user, "daily-1") else None

        def can_read(owner, station, day):
            return allowed and (owner, station, day) == (user, *APPROVED)

        app = FastAPI()
        app.include_router(exports(self.database, lambda: user, approved, can_read))
        url = "/exports/daily-1"
        if part is not None:
            url += f"/parts/{part}"

        async def send():
            async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as api:
                return await api.request(method, url)

        response = asyncio.run(send())
        self.assertEqual(response.status_code, status)
        self.assertIn("no-store", response.headers["Cache-Control"])
        return response

    def check_part(self, number, expected, user=1):
        response = self.call(200, user=user, part=number)
        self.assertEqual(response.headers["Content-Type"].split(";")[0], "text/csv")
        self.assertEqual(response.headers["X-Part-Sha256"], digest(expected))
        self.assertEqual(response.content, expected)

    def test_reopen_across_worker_exit_and_source_changes(self):
        # The last two rows straddle the part boundary with the same timestamp.
        with transaction(self.database) as db:
            db.execute("""
                INSERT INTO readings (owner_key, station_id, observed_at, reading_id, level_mm)
                SELECT %s, 7, '2026-03-08 23:59:59.999999+00', i, i + 10
                FROM generate_series(1000, 1, -1) AS series(i)
            """, (owner_key(1),))
            db.execute("""
                INSERT INTO readings (owner_key, station_id, observed_at, reading_id, level_mm)
                VALUES (%s, 7, '2026-03-08 00:00:00+00', 1001, 1),
                       (%s, 7, '2026-03-07 23:59:59.999999+00', 1002, 2),
                       (%s, 7, '2026-03-09 00:00:00+00', 1003, 3),
                       (%s, 8, '2026-03-08 12:00:00+00', 1004, 4),
                       (%s, 7, '2026-03-08 12:00:00+00', 1005, 5)
            """, (owner_key(1),) * 4 + (owner_key(OTHER),))

        self.call(202, "POST")  # Lose the reply and reopen without another save.
        self.assertEqual(self.call(200).json(), PENDING)
        self.call(404, part=0)
        with ProcessPoolExecutor(1, mp_context=get_context("spawn")) as worker:
            self.assertEqual(worker.submit(work_one, self.database).result(timeout=30), "ready")
        with transaction(self.database) as db:
            db.execute("UPDATE readings SET level_mm = 99 WHERE owner_key = %s", (owner_key(1),))

        rows = [b"1001,2026-03-08T00:00:00.000000Z,1\n"]
        rows.extend(f"{i},2026-03-08T23:59:59.999999Z,{i + 10}\n".encode() for i in range(1, 1001))
        csv = HEADER + b"".join(rows)
        receipt = self.call(200).json()
        self.assertEqual(receipt, {
            "id": "daily-1", "state": "ready", "rows": 1001, "parts": 2,
            "bytes": len(csv), "sha256": digest(csv),
        })
        self.check_part(0, HEADER + b"".join(rows[:1000]))
        self.call(404, user=OTHER)
        self.call(404, user=OTHER, part=0)
        self.call(404, allowed=False)
        self.call(404, allowed=False, part=1)
        self.check_part(1, rows[-1])
        self.call(404, part=2)
        self.assertEqual(work_one(self.database), "idle")

    def test_pending_replay_and_conflicting_approval(self):
        self.call(403, "POST", approval=None)
        self.call(404)
        for _ in range(2):
            response = self.call(202, "POST")
            self.assertEqual(response.headers["Location"], "./daily-1")
            self.assertEqual(response.json(), PENDING)
        self.call(409, "POST", approval=(8, APPROVED[1]))
        self.call(409, "POST", approval=(7, date(2026, 3, 9)))
        self.call(404, allowed=False)
        self.assertEqual(self.call(200).json(), PENDING)
        with transaction(self.database) as db:
            self.assertEqual(db.execute("SELECT station_id, day FROM daily_exports").fetchall(),
                             [APPROVED])

    def test_empty_day_expires_only_for_its_owner_and_cannot_be_requeued(self):
        for user in (1, OTHER):
            self.call(202, "POST", user=user)
            self.assertEqual(work_one(self.database), "ready")
            self.assertEqual(self.call(200, user=user).json(), {
                "id": "daily-1", "state": "ready", "rows": 0, "parts": 1,
                "bytes": len(HEADER), "sha256": digest(HEADER),
            })
            self.check_part(0, HEADER, user)
        self.assertIs(expire_one(self.database), False)
        with transaction(self.database) as db:
            db.execute("""
                UPDATE daily_exports SET expires_at = now() - interval '1 second'
                WHERE owner_key = %s AND request_id = 'daily-1'
            """, (owner_key(1),))
        self.assertIs(expire_one(self.database), True)
        self.assertIs(expire_one(self.database), False)
        for method in ("GET", "POST"):
            self.assertEqual(self.call(200, method).json()["state"], "expired")
        self.assertEqual(work_one(self.database), "idle")
        self.call(404, part=0)
        self.check_part(0, HEADER, OTHER)
        with transaction(self.database) as db:
            self.assertEqual(db.execute("SELECT owner_key FROM daily_parts").fetchall(),
                             [(owner_key(OTHER),)])

    def seed_two_parts(self):
        with transaction(self.database) as db:
            db.execute("""
                INSERT INTO readings
                SELECT %s, 7, '2026-03-08 04:05:06+00', i, 9 FROM generate_series(1, 1001) AS s(i)
            """, (owner_key(1),))
        self.call(202, "POST")

    def test_failure_on_second_part_rolls_back_the_first(self):
        self.seed_two_parts()
        with transaction(self.database) as db:
            db.execute("ALTER TABLE daily_parts ADD CONSTRAINT first_only CHECK (part = 0)")
        with self.assertRaises(CheckViolation):
            work_one(self.database)
        self.assertEqual(self.call(200).json(), PENDING)
        with transaction(self.database) as db:
            self.assertEqual(db.execute("SELECT count(*) FROM daily_parts").fetchone(), (0,))
            db.execute("ALTER TABLE daily_parts DROP CONSTRAINT first_only")
        self.assertEqual(work_one(self.database), "ready")
        self.assertEqual(self.call(200).json()["rows"], 1001)

    def test_over_limit_has_no_download_or_retry(self):
        self.seed_two_parts()
        with patch.object(worker, "MAX_ROWS", 1000):
            self.assertEqual(work_one(self.database), "too_large")
        self.assertEqual(work_one(self.database), "idle")
        self.assertEqual(self.call(200, "POST").json(), {"id": "daily-1", "state": "too_large"})
        self.call(404, part=0)
        with transaction(self.database) as db:
            self.assertEqual(db.execute("SELECT count(*) FROM daily_parts").fetchone(), (0,))

    def test_a_second_worker_skips_an_active_claim(self):
        self.call(202, "POST")
        self.call(202, "POST", user=OTHER)
        with transaction(self.database) as db:
            db.execute("SELECT 1 FROM daily_exports WHERE owner_key = %s FOR UPDATE", (owner_key(1),))
            self.assertEqual(work_one(self.database), "ready")
            self.assertEqual(self.call(200, user=OTHER).json()["state"], "ready")
            self.assertEqual(self.call(200).json(), PENDING)
            self.assertEqual(work_one(self.database), "idle")
        self.assertEqual(work_one(self.database), "ready")

    def test_a_live_update_between_parts_does_not_change_the_snapshot(self):
        self.seed_two_parts()
        fetch = ServerCursor.fetchmany
        changed = False

        def update_after_first_page(cursor, size):
            nonlocal changed
            rows = fetch(cursor, size)
            if rows and not changed:
                changed = True
                with transaction(self.database) as db:
                    db.execute("UPDATE readings SET level_mm = 25 WHERE reading_id = 1001")
            return rows

        with patch.object(ServerCursor, "fetchmany", update_after_first_page):
            self.assertEqual(work_one(self.database), "ready")
        self.assertTrue(changed)
        self.check_part(1, b"1001,2026-03-08T04:05:06.000000Z,9\n")

    def test_corruption_and_expiry_block_delivery_before_cleanup(self):
        self.call(202, "POST")
        self.assertEqual(work_one(self.database), "ready")
        with transaction(self.database) as db:
            db.execute("UPDATE daily_parts SET data = %s", (b"changed",))
        self.call(500, part=0)
        with transaction(self.database) as db:
            db.execute("UPDATE daily_exports SET expires_at = now() - interval '1 second'")
        self.assertEqual(self.call(200).json()["state"], "expired")
        self.call(404, part=0)
        self.assertTrue(expire_one(self.database))
