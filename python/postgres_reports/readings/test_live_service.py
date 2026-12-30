"""Smoke check the live readings service against a disposable TEST_REPORT_DSN."""

import logging
import os
import subprocess
import sys
import time
import unittest
from pathlib import Path

from ..db import transaction
from . import test_routes  # Importing the class here would rediscover its tests.

TIMEOUT = 40  # Longer than the service's 30-second backoff cap.
ROW = "{},2026-03-08T04:05:06.000000Z,9\n"


def wait_for(child, done):
    deadline = time.monotonic() + TIMEOUT
    while not done():
        if child.poll() is not None or time.monotonic() >= deadline:
            raise AssertionError("Service exited or timed out.")
        time.sleep(0.1)


@unittest.skipUnless(os.name == "posix", "The service requires POSIX.")
@unittest.skipUnless(
    os.environ.get("TEST_REPORT_DSN", "").strip(),
    "Set TEST_REPORT_DSN to a disposable PostgreSQL database.",
)
class LiveServiceTest(unittest.TestCase):
    def test_build_expire_and_stop(self):
        # Rollback warnings can include connection details.
        driver = logging.getLogger("psycopg")
        self.addCleanup(setattr, driver, "handlers", driver.handlers)
        self.addCleanup(setattr, driver, "propagate", driver.propagate)
        driver.handlers = [logging.NullHandler()]
        driver.propagate = False

        fixture = test_routes.DailyExportsTest()
        child = None
        step = "creating the fixture"
        try:
            fixture.setUp()
            fixture.seed_two_parts()

            step = "starting the service"
            child = subprocess.Popen(
                [sys.executable, "-EB", "-m", "postgres_reports.readings.service"],
                cwd=Path(__file__).resolve().parents[2],
                env={k: v for k, v in os.environ.items() if k != "TEST_REPORT_DSN"}
                | {"REPORT_DSN": fixture.database},
                stdin=subprocess.DEVNULL,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )

            step = "waiting for the ready export"
            wait_for(child, lambda: fixture.call(200).json()["state"] == "ready")

            step = "checking the CSV bytes"
            rows = "".join(ROW.format(i) for i in range(1, 1001)).encode()
            fixture.check_part(0, test_routes.HEADER + rows)
            fixture.check_part(1, ROW.format(1001).encode())

            step = "waiting for expired parts to be removed"
            with transaction(fixture.database) as db:
                changed = db.execute(
                    "UPDATE daily_exports SET expires_at = now() - interval '1 second'"
                )
                self.assertEqual(changed.rowcount, 1)

            # GET reports expired before cleanup, so check the private tables.
            def removed():
                with transaction(fixture.database) as db:
                    return db.execute("""
                        SELECT state = 'expired' AND NOT EXISTS (SELECT 1 FROM daily_parts)
                        FROM daily_exports
                    """).fetchone()[0]

            wait_for(child, removed)
            self.assertEqual(fixture.call(200).json()["state"], "expired")
            fixture.call(404, part=0)

            step = "stopping the service with SIGTERM"
            self.assertIsNone(child.poll())
            child.terminate()
            self.assertEqual(child.wait(timeout=15), 0)
        except Exception:
            code = child.poll() if child else None
            # Hide the original error because it can contain credentials or driver details.
            raise AssertionError(f"Failed while {step}. Service exit code {code}.") from None
        finally:
            if child is not None and child.poll() is None:
                child.kill()
                child.wait(timeout=5)
            if not fixture.doCleanups():
                raise AssertionError("Fixture cleanup failed. Check the disposable database.")


if __name__ == "__main__":
    unittest.main()
