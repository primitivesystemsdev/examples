"""Run with python3 -EBS -m unittest -v postgres_reports.test_service."""

import io
import os
import subprocess
import sys
import unittest
from contextlib import redirect_stderr
from pathlib import Path
from textwrap import dedent
from unittest.mock import Mock

from .service import _poll


class ServiceTest(unittest.TestCase):
    def test_backoff_and_recovery(self):
        error = ConnectionError("private details")
        work = Mock(side_effect=[False, error, error, False, False, False, False, True, False])
        delays = []

        def wait(seconds):
            delays.append(seconds)
            return len(delays) == 10

        with redirect_stderr(io.StringIO()) as log:
            _poll(work, ConnectionError, wait)
        self.assertEqual(delays, [0, 1, 2, 4, 8, 16, 30, 30, 0, 1])
        self.assertEqual(work.call_count, 9)
        self.assertEqual(len(log.getvalue().splitlines()), 1)
        self.assertNotIn("private details", log.getvalue())

    def child(self, *args):
        return subprocess.run(
            [sys.executable, "-EBS", *args], cwd=Path(__file__).resolve().parents[1],
            env={}, capture_output=True, text=True, timeout=5,
        )

    @unittest.skipUnless(os.name == "posix", "Uses POSIX signals")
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
            sys.modules["postgres_reports.worker"] = SimpleNamespace(work_one=work_one)
            runpy.run_module("postgres_reports.service", run_name="__main__")
        """))
        self.assertEqual(result.returncode, 1)
        self.assertIn("Report worker stopped.", result.stderr)
        self.assertNotIn("private details", result.stderr + result.stdout)
        self.assertNotIn("Traceback", result.stderr)

    @unittest.skipUnless(os.name == "posix", "Uses POSIX signals")
    def test_missing_database_stops_before_loading_dependencies(self):
        result = self.child("-m", "postgres_reports.service")
        self.assertEqual(result.returncode, 1)
        self.assertIn("REPORT_DSN", result.stderr)

    @unittest.skipUnless(os.name == "posix", "Uses POSIX signals")
    def test_interrupt_wakes_idle_worker(self):
        result = self.child("-c", dedent("""
            import signal
            from postgres_reports.service import _stop_on_signal

            with _stop_on_signal() as wait:
                signal.signal(signal.SIGALRM, lambda *_: signal.raise_signal(signal.SIGINT))
                signal.setitimer(signal.ITIMER_REAL, 0.05)
                print(wait(30))
        """))
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout, "True\n")

    @unittest.skipUnless(os.name == "posix", "Uses POSIX signals")
    def test_terminate_drains_an_active_pass(self):
        result = self.child("-c", dedent("""
            import signal
            from postgres_reports.service import _poll, _stop_on_signal

            def work():
                if wait(0):
                    raise AssertionError("Started another pass after SIGTERM")
                signal.raise_signal(signal.SIGTERM)
                print("finished")
                return True

            with _stop_on_signal() as wait:
                _poll(work, ConnectionError, wait)
        """))
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout, "finished\n")
