"""Run with python3 -EBS -m unittest -v postgres_reports.readings.test_service."""

import io
import os
import subprocess
import sys
import unittest
from contextlib import redirect_stderr
from pathlib import Path
from textwrap import dedent

from .service import _serve

IDLE = (False, "idle")
OUTAGE = ConnectionError("private details")


class DecisionLoopTest(unittest.TestCase):
    def run_loop(self, passes, stop_at):
        """Script (expire, work) results and signal shutdown at the given event."""
        self.events = []
        self.log = io.StringIO()

        def wait(seconds):
            self.events.append(seconds)
            return len(self.events) >= stop_at

        def operation(name, results):
            results = iter(results)

            def run(database):
                self.assertEqual(database, "test database")
                self.events.append(name)
                result = next(results)
                if isinstance(result, Exception):
                    raise result
                return result

            return run

        expired, worked = zip(*passes)
        with redirect_stderr(self.log):
            _serve(
                "test database", operation("expire", expired), operation("work", worked),
                ConnectionError, wait,
            )

    def delays(self, *passes):
        """Check every pass runs both operations, then return the delays around them."""
        self.run_loop(passes, stop_at=5 * len(passes) + 1)
        delays = self.events[::5]
        expected = []
        for delay in delays[:-1]:
            expected += [delay, 0, "expire", 0, "work"]
        self.assertEqual(self.events, expected + delays[-1:])
        return delays

    def test_idle_backoff_is_bounded(self):
        self.assertEqual(self.delays(*[IDLE] * 7), [0, 1, 2, 4, 8, 16, 30, 30])

    def test_busy_queue_does_not_starve_cleanup(self):
        self.assertEqual(self.delays(*[(True, "ready")] * 3), [0, 0, 0, 0])

    def test_either_kind_of_progress_resets_backoff(self):
        for progress in ((True, "idle"), (False, "ready"), (False, "too_large")):
            with self.subTest(progress=progress):
                self.assertEqual(self.delays(IDLE, IDLE, progress, IDLE), [0, 1, 2, 0, 1])

    def test_one_failing_operation_keeps_backing_off(self):
        for failing in ((OUTAGE, "ready"), (True, OUTAGE), (OUTAGE, OUTAGE)):
            with self.subTest(failing=failing):
                delays = self.delays(failing, failing, failing, (True, "ready"))
                self.assertEqual(delays, [0, 1, 2, 4, 0])
                self.assertEqual(len(self.log.getvalue().splitlines()), 1)
                self.assertNotIn("private details", self.log.getvalue())

    def test_fatal_failure_escapes(self):
        fatal = RuntimeError("fatal")
        for results in ((fatal, "ready"), (True, fatal), (OUTAGE, fatal)):
            with self.subTest(results=results):
                with self.assertRaises(RuntimeError) as caught:
                    self.run_loop([results], stop_at=10)
                self.assertIs(caught.exception, fatal)

    def test_shutdown_between_operations_skips_work(self):
        for expired in (True, False, OUTAGE):
            with self.subTest(expired=expired):
                self.run_loop([(expired, "ready")], stop_at=4)
                self.assertEqual(self.events[:4], [0, 0, "expire", 0])
                self.assertNotIn("work", self.events)


@unittest.skipUnless(os.name == "posix", "Uses POSIX signals")
class CommandTest(unittest.TestCase):
    def child(self, *args):
        return subprocess.run(
            [sys.executable, "-EBS", *args], cwd=Path(__file__).resolve().parents[2],
            env={}, capture_output=True, text=True, timeout=5,
        )

    def test_help_and_missing_database_need_no_dependencies(self):
        result = self.child("-m", "postgres_reports.readings.service", "--help")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("python -EB -m postgres_reports.readings.service", result.stdout)

        result = self.child("-m", "postgres_reports.readings.service")
        self.assertEqual(result.returncode, 1)
        self.assertIn("Set REPORT_DSN", result.stderr)

    def test_fatal_error_stops_without_printing_driver_details(self):
        result = self.child("-c", dedent("""
            import logging
            import os
            import runpy
            import sys
            from types import SimpleNamespace

            def work_one(database):
                logging.getLogger("psycopg.transaction").warning("Rollback: %s", database)
                raise RuntimeError(database)

            os.environ["REPORT_DSN"] = "private details"
            sys.modules["psycopg"] = SimpleNamespace(OperationalError=ConnectionError)
            sys.modules["postgres_reports.readings.worker"] = SimpleNamespace(
                expire_one=lambda database: False, work_one=work_one,
            )
            runpy.run_module("postgres_reports.readings.service", run_name="__main__")
        """))
        self.assertEqual(result.returncode, 1)
        self.assertIn("Readings worker stopped.", result.stderr)
        self.assertNotIn("private details", result.stderr + result.stdout)
        self.assertNotIn("Traceback", result.stderr)
