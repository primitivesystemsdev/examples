"""Run finish.py in a subprocess against the real jobs.py and a temporary queue."""

import json
import os
import shutil
import subprocess
import sys
import unittest
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
from tempfile import TemporaryDirectory
from uuid import UUID

HERE = Path(__file__).resolve().parent
KEY = "private-may"
OTHER = UUID("aaaaaaaa-0000-4000-8000-000000000001")
CALCULATION = '''
def calculate(batch):
    print("private-note")
    if not batch["amounts"]:
        raise SystemExit("private-note")
    return {"total": sum(batch["amounts"])}
'''


class FinishTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Use report_jobs/ in a scaffold or ../app_jobs/ in the checkout.
        source = HERE / "report_jobs" / "jobs.py"
        if not source.is_file():
            source = HERE.parent / "app_jobs" / "jobs.py"
        tmp = TemporaryDirectory()
        cls.addClassCleanup(tmp.cleanup)
        cls.app = Path(tmp.name).resolve()
        package = cls.app / "report_jobs"
        package.mkdir()
        shutil.copyfile(source, package / "jobs.py")
        shutil.copyfile(HERE / "finish.py", cls.app / "finish.py")
        (package / "__init__.py").write_text("")
        (package / "calculation.py").write_text(CALCULATION)
        spec = spec_from_file_location("finish_test_jobs", package / "jobs.py")
        module = module_from_spec(spec)
        spec.loader.exec_module(module)
        cls.Jobs = module.Jobs

    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name).resolve() / "reports.sqlite"
        self.jobs = self.Jobs(self.path)
        self.jobs.init()
        self.batch = {"amounts": [17, 23]}

    def approval(self, **changes):
        return {"owner": {"type": "int", "value": 1}, "key": KEY,
                "revision": self.jobs.revision, "batch": self.batch, **changes}

    def finish(self, approval, *args, database=None):
        data = approval if type(approval) is bytes else json.dumps(approval).encode()
        done = subprocess.run(
            [sys.executable, "-EsB", str(self.app / "finish.py"), *args],
            input=data, capture_output=True, timeout=15,
            env={**os.environ, "REPORT_DB": str(database or self.path)},
        )
        stdout, stderr = done.stdout.decode(), done.stderr.decode()
        for private in ("private-", "amounts", self.jobs.revision, str(OTHER),
                        str(self.path), "Traceback"):
            self.assertNotIn(private, stdout + stderr)
        return done.returncode, stdout, stderr

    def assert_finished(self, outcome, word):
        code, stdout, stderr = outcome
        self.assertEqual((code, stderr), (0, ""))
        self.assertTrue(stdout.startswith(word + "."), stdout)

    def assert_stopped(self, outcome, reason):
        code, stdout, stderr = outcome
        self.assertEqual((code, stdout), (1, ""))
        self.assertTrue(stderr.startswith(f"Stop ({reason})."), stderr)

    def test_two_owners_with_the_same_id(self):
        earlier = self.jobs.submit(OTHER, KEY, self.batch)
        self.jobs.submit(1, KEY, self.batch)
        self.assert_finished(self.finish(self.approval()), "Saved")
        self.assertEqual(self.jobs.read(1, KEY)["result"], {"total": 40})
        self.assertEqual(self.jobs.read(OTHER, KEY), earlier)

        before = self.path.read_bytes()
        self.assert_finished(self.finish(self.approval()), "Already finished")
        self.assertEqual(self.path.read_bytes(), before)

        other = self.approval(owner={"type": "uuid", "value": str(OTHER)})
        self.assert_finished(self.finish(other), "Saved")
        self.assertEqual(self.jobs.read(OTHER, KEY)["result"], {"total": 40})

    def test_check_before_and_after_losing_the_worker_reply(self):
        self.jobs.submit(OTHER, KEY, self.batch)
        self.jobs.submit(1, KEY, self.batch)
        approval = self.approval()
        other = self.approval(owner={"type": "uuid", "value": str(OTHER)})
        before = self.path.read_bytes()
        self.assertEqual(self.finish(approval, "--check"), (3, "pending\n", ""))
        self.assertEqual(self.path.read_bytes(), before)

        self.finish(approval)  # Discard the worker's reply.
        after = self.path.read_bytes()
        self.assertEqual(self.finish(approval, "--check"), (0, "succeeded\n", ""))
        self.assertEqual(self.finish(other, "--check"), (3, "pending\n", ""))
        self.assertEqual(self.path.read_bytes(), after)

    def test_check_refuses_missing_or_changed_approval_without_disclosing_state(self):
        self.jobs.submit(1, KEY, self.batch)
        self.assert_finished(self.finish(self.approval()), "Saved")
        before = self.path.read_bytes()
        absent = self.path.with_name("absent.sqlite")
        refusal = self.finish(self.approval(), "--check", database=absent)
        self.assertEqual(refusal[:2], (1, ""))
        self.assertTrue(refusal[2].startswith("Stop."))
        self.assertFalse(absent.exists())
        for change in (
            {"key": "private-june"}, {"owner": {"type": "int", "value": 2}},
            {"revision": "0" * 64}, {"batch": {"amounts": [23, 17]}},
            {"batch": {"amounts": [17.0, 23]}},
        ):
            with self.subTest(change=change):
                self.assertEqual(self.finish(self.approval(**change), "--check"), refusal)
        self.assertEqual(self.finish(self.approval(), "--check", "extra")[0], 2)
        self.assertEqual(self.path.read_bytes(), before)

    def test_check_refuses_wal_without_creating_sidecars(self):
        self.jobs.submit(1, KEY, self.batch)
        with self.jobs.connect() as db:
            self.assertEqual(db.execute("PRAGMA journal_mode=WAL").fetchone(), ("wal",))
        before = {path.name: path.read_bytes() for path in self.path.parent.iterdir()}
        self.assertEqual(self.finish(self.approval(), "--check")[:2], (1, ""))
        self.assertEqual({path.name: path.read_bytes() for path in self.path.parent.iterdir()}, before)

    def test_conflicts_leave_both_owners_pending(self):
        self.jobs.submit(OTHER, KEY, self.batch)
        self.jobs.submit(1, KEY, self.batch)
        before = self.path.read_bytes()
        for change in (
            {"revision": "0" * 64},
            {"owner": {"type": "int", "value": 2}},
            {"key": "private-june"},
            {"batch": {"amounts": [23, 17]}},
            {"batch": {"amounts": [17.0, 23]}},
        ):
            with self.subTest(change=change):
                self.assert_stopped(self.finish(self.approval(**change)), "Conflict")
                self.assertEqual(self.path.read_bytes(), before)

    def test_invalid_input_is_refused(self):
        self.jobs.submit(1, KEY, self.batch)
        before = self.path.read_bytes()
        good = json.dumps(self.approval()).encode()
        cases = [
            b"", b"[]", good[:-1], good + b" {}", good + b" " * (128 * 1024),
            b"\xef\xbb\xbf" + good, b"\xff" + good, good.decode().encode("utf-16"),
            good.replace(b'"key":', b'"key": "private-june", "key":'),
            good.replace(b'"amounts":', b'"amounts": [1], "amounts":'),
            self.approval(extra=1), {"owner": {"type": "int", "value": 1}},
            self.approval(key=""), self.approval(key=1),
            self.approval(revision="A" * 64), self.approval(revision=None),
            self.approval(batch={}), self.approval(batch=[17, 23]),
        ]
        for number in (b"-0", b"17.50", b"1e2", b"1e999", b"NaN", b"Infinity"):
            cases.append(good.replace(b"[17,", b"[" + number + b","))
        for owner in (
            1, str(OTHER), {"type": "int"},
            *({"type": "int", "value": v} for v in (True, "1", 1.0, 0, -1, 2**63)),
            *({"type": "uuid", "value": v} for v in (1, "bad", OTHER.hex, str(OTHER).upper())),
        ):
            cases.append(self.approval(owner=owner))
        for case in cases:
            with self.subTest(case=str(case)[:200]):
                self.assertNotEqual(case, good)
                code, stdout, stderr = self.finish(case)
                self.assertEqual((code, stdout), (2, ""))
                self.assertTrue(stderr.startswith("Refused."), stderr)
        self.assertEqual(self.finish(good, "private-argument")[0], 2)
        self.assertEqual(self.path.read_bytes(), before)

    def test_supported_floats_and_utf8(self):
        batch = {"amounts": [0.5, 1e16, -2], "note": "caf\u00e9"}
        self.jobs.submit(1, KEY, batch)
        raw = json.dumps(self.approval(batch=batch), ensure_ascii=False).encode("utf-8")
        self.assert_finished(self.finish(raw), "Saved")

    def test_failures_stop_without_creating_a_queue(self):
        batch = {"amounts": []}
        pending = self.jobs.submit(1, KEY, batch)
        approval = self.approval(batch=batch)
        self.assert_stopped(self.finish(approval), "SystemExit")
        self.assertEqual(self.jobs.read(1, KEY), pending)

        missing = self.path.with_name("missing.sqlite")
        self.assert_stopped(self.finish(approval, database=missing), "OperationalError")
        self.assertFalse(missing.exists())
        self.assert_stopped(self.finish(approval, database="relative.sqlite"), "ValueError")


if __name__ == "__main__":
    unittest.main()
