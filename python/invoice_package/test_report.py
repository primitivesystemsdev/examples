"""From python/: python3 -EBS -m unittest invoice_package.test_report"""

import csv
import hashlib
import io
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile

from first_worker.app_jobs.jobs import Conflict, Jobs
from invoice_package.__main__ import ReportUnavailable
from invoice_package.app import report_zip, submit_pair
from invoice_package.railtracks_tool import UNCONFIRMED, status_reader


class ReportTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.database = Path(tmp.name).resolve() / "queue.sqlite"
        self.folder = self.database.parent / "report"
        self.jobs = Jobs(self.database)
        self.jobs.init()

    def invoke(self, command, *, fails=False):
        module = "first_worker.app_jobs" if command == "work" else "invoice_package"
        args = [sys.executable, "-EBS", "-m", module, command, self.database]
        if command == "export":
            args.append(self.folder)
        result = subprocess.run(args, capture_output=True, text=True, check=False)
        self.assertEqual(result.returncode, 1 if fails else 0, result.stderr)
        return result.stderr if fails else result.stdout

    def test_resume_then_move_package(self):
        self.invoke("approve-demo")  # Discard the caller's reply.
        self.invoke("work")
        self.assertEqual(self.invoke("check"), "A succeeded\nB pending\n")
        self.assertIn("still pending", self.invoke("export", fails=True))
        self.assertFalse(self.folder.exists())
        self.invoke("work")
        before = self.database.read_bytes()
        self.invoke("export")
        self.assertIn("matches", self.invoke("export"))
        self.assertEqual(self.database.read_bytes(), before)

        moved = self.folder.rename(self.folder.with_name("monthly close"))
        descriptor = json.loads((moved / "datapackage.json").read_bytes())
        rows = {}
        for resource in descriptor["resources"]:
            path = moved / resource["path"]
            self.assertEqual(path, moved / (resource["name"] + ".csv"))
            data = path.read_bytes()
            self.assertEqual(resource["bytes"], len(data))
            self.assertEqual(resource["hash"], "sha256:" + hashlib.sha256(data).hexdigest())
            rows[resource["name"]] = list(csv.reader(data.decode().splitlines()))[1:]
        self.assertEqual(rows["payments"], [["A", "125", "2"], ["B", "80", ""]])
        self.assertEqual(rows["candidates"][-2:], [["B", "1", "50"], ["B", "2", "50"]])

        self.folder = moved
        altered = moved / "payments.csv"
        altered.write_bytes(b"changed")
        self.assertIn("fresh report folder", self.invoke("export", fails=True))
        self.assertEqual(altered.read_bytes(), b"changed")

    def test_interrupted_approval(self):
        self.jobs.submit(1, "A", {"payment": 125, "invoices": [50, 75, 100]})
        self.jobs.work_one()
        self.assertIn("B: missing", self.invoke("check", fails=True))
        self.assertEqual(self.invoke("approve-demo"), "A succeeded\nB pending\n")
        self.invoke("work")
        self.invoke("export")
        self.assertFalse(self.jobs.work_one())

    def test_unrelated_receipts_cannot_supply_the_report(self):
        self.jobs.submit(2, "A", {"payment": 125, "invoices": [50, 75, 100]})
        self.jobs.work_one()
        self.assertIn("missing", self.invoke("export", fails=True))
        self.jobs.submit(1, "A", {"payment": 125, "invoices": [75, 50, 100]})
        self.jobs.work_one()
        self.assertIn("different", self.invoke("export", fails=True))
        self.assertFalse(self.folder.exists())

    def test_download_only_the_approved_pair(self):
        pair = {
            "wire-91": {"payment": 135, "invoices": [45, 90, 110]},
            "wire-92": {"payment": 65, "invoices": [40, 40]},
        }
        owner = 82

        def selected():
            return None if owner is None else (Jobs(self.database), owner, pair)

        check = status_reader(selected)
        self.jobs.submit(1, "wire-91", {"payment": 45, "invoices": [45]})
        self.jobs.submit(owner, "wire-91", pair["wire-91"])  # Interrupted between approvals.
        self.assertEqual(check(), UNCONFIRMED)
        submit_pair(selected)
        self.jobs.work_request(owner, "wire-91")
        self.assertEqual(json.loads(check())["finished"], 1)
        with self.assertRaises(ReportUnavailable):
            report_zip(selected)
        self.jobs.work_request(owner, "wire-92")
        self.assertEqual(json.loads(check()), {"state": "ready", "total": 2, "unmatched": 1})
        with ZipFile(io.BytesIO(report_zip(selected))) as report:
            self.assertEqual(sorted(report.namelist()), ["candidates.csv", "datapackage.json", "payments.csv"])
            self.assertEqual(report.read("payments.csv").splitlines()[1:], [b"wire-91,135,2", b"wire-92,65,"])
            self.assertEqual(report.read("candidates.csv").splitlines()[-2:], [b"wire-92,1,40", b"wire-92,2,40"])
            for item in json.loads(report.read("datapackage.json"))["resources"]:
                self.assertEqual(item["hash"], "sha256:" + hashlib.sha256(report.read(item["path"])).hexdigest())
        self.assertEqual(self.jobs.read(1, "wire-91")["state"], "pending")
        owner = None
        self.assertEqual(check(), UNCONFIRMED)
        with self.assertRaises(PermissionError):
            report_zip(selected)
        owner = 1
        with self.assertRaises(ReportUnavailable):
            report_zip(selected)

    def test_validate_both_before_writing_and_refuse_changed_approvals(self):
        pair = {"one": {"payment": 3, "invoices": [1, 2]}, "two": {"payment": 5, "invoices": [True]}}

        def selected():
            return self.jobs, 82, pair

        with self.assertRaises(ValueError):
            submit_pair(selected)
        self.assertIsNone(self.jobs.read(82, "one"))
        pair["two"]["invoices"] = [2, 3]
        submit_pair(selected)
        self.jobs.work_one()
        self.jobs.work_one()
        pair["two"]["invoices"].reverse()
        with self.assertRaises(Conflict):
            submit_pair(selected)
        with self.assertRaises(ReportUnavailable):
            report_zip(selected)
