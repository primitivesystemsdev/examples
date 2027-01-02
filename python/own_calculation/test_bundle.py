"""Check the source ZIP, then exercise only the files extracted from it."""

from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZIP_STORED, ZipFile

HERE = Path(__file__).resolve().parent
FOLDER = "python-calculation-trial"
PACKAGE = ("__init__.py", "__main__.py", "calculation.py", "jobs.py", "routes.py",
           "test_jobs.py", "README.md")
MEMBERS = {
    "LICENSE": "LICENSE",
    "README.md": "own_calculation/ZIP.md",
    "score.py": "rank_report/score.py",
    "report_jobs/LICENSE": "LICENSE",
    **{name: "own_calculation/" + name for name in ("trial.py", "cartons.py", "cartons.json", "ranks.json")},
    **{"report_jobs/" + name: "first_worker/app_jobs/" + name for name in PACKAGE},
}


class ArchiveCase(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        self.zip = self.root / "trial.zip"

    def command(self, *args, ok=True, cwd=None):
        process = subprocess.run(
            [sys.executable, *args], cwd=cwd or self.root,
            capture_output=True, text=True, timeout=60,
        )
        self.assertEqual(process.returncode == 0, ok, process.stderr or process.stdout)
        return process

    def build(self, output):
        run = self.command("-ISB", HERE / "bundle.py", output)
        self.assertEqual(run.stdout.strip(), sha256(output.read_bytes()).hexdigest())


class Packaging(ArchiveCase):
    def test_exact_sources_and_reproducibility(self):
        self.build(self.zip)
        second = self.root / "another.zip"
        self.build(second)
        self.assertEqual(self.zip.read_bytes(), second.read_bytes())
        self.command("-ISB", HERE / "bundle.py", self.zip, ok=False)
        self.assertEqual(self.zip.read_bytes(), second.read_bytes())
        with ZipFile(self.zip) as archive:
            self.assertEqual(archive.namelist(), sorted(FOLDER + "/" + n for n in MEMBERS))
            for name, source in MEMBERS.items():
                item = archive.getinfo(FOLDER + "/" + name)
                self.assertEqual(item.date_time, (1980, 1, 1, 0, 0, 0))
                self.assertEqual(item.compress_type, ZIP_STORED)
                self.assertEqual(item.external_attr >> 16, 0o100644)
                self.assertEqual(archive.read(item), (HERE.parent / source).read_bytes())

    def test_reject_changed_helper_and_links_before_writing(self):
        for source in {*MEMBERS.values(), "own_calculation/bundle.py"}:
            dest = self.root / source
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes((HERE.parent / source).read_bytes())
        builder = self.root / "own_calculation/bundle.py"
        jobs = self.root / "first_worker/app_jobs/jobs.py"
        jobs.write_bytes(jobs.read_bytes() + b"\n")
        run = self.command("-ISB", builder, self.zip, ok=False)
        self.assertIn("0.0.15", run.stderr)
        self.assertFalse(self.zip.exists())
        jobs.unlink()
        jobs.symlink_to(HERE.parent / "first_worker/app_jobs/jobs.py")
        run = self.command("-ISB", builder, self.zip, ok=False)
        self.assertIn("regular file", run.stderr)
        self.assertFalse(self.zip.exists())


class Extracted(ArchiveCase):
    def test_csv_survives_a_lost_reply(self):
        self.command("-ISB", HERE / "bundle.py", "--csv", self.zip)
        with ZipFile(self.zip) as archive:
            archive.extractall(self.root)
        work = self.root / "csv-calculation-trial"
        self.command("-ISB", "free_export.py", "--local-sample", "--save-csv", "report.csv", cwd=work)
        damaged = work / "changed.csv"
        damaged.write_bytes((work / "report.csv").read_bytes().replace(b"1,10\n", b"1,11\n", 1))
        self.command("-ISB", "csv_case.py", damaged.name, cwd=work, ok=False)
        case = work / "case.json"
        self.assertFalse(case.exists())
        self.command("-ISB", "csv_case.py", "report.csv", cwd=work)
        before = case.read_bytes()
        self.command("-ISB", "csv_case.py", "report.csv", cwd=work, ok=False)
        self.assertEqual(case.read_bytes(), before)
        args = ("large_totals.py", case.name, "totals-trial")
        self.command("-IB", "trial.py", "run", *args, cwd=work)
        read = self.command("-ISB", "trial.py", "check", *args, cwd=work)
        self.assertEqual(json.loads(read.stdout), {"count": 100, "total": 150500})

    def test_two_jobs_and_lost_reply(self):
        self.build(self.zip)
        with ZipFile(self.zip) as archive:
            archive.extractall(self.root)
        work = self.root / FOLDER
        setup = self.command("-EsB", "-m", "unittest", "-v", "report_jobs.test_jobs", cwd=work)
        self.assertIn("Ran 8 tests", setup.stderr)
        self.assertNotIn("skipped", setup.stderr.lower())

        for module, case, folder in [
            ("cartons.py", "cartons.json", "carton-trial"),
            ("score.py", "ranks.json", "rank-trial"),
        ]:
            args = (module, case, folder)
            self.command("-IB", "trial.py", "run", *args, cwd=work)  # Discard the reply.
            receipt = work / folder / "trial.json"
            before = receipt.read_bytes()
            expected = json.loads((work / case).read_bytes())["expected"]
            checked = self.command("-ISB", "trial.py", "check", *args, cwd=work)
            self.assertEqual(json.loads(checked.stdout), expected)
            retry = self.command("-IB", "trial.py", "run", *args, cwd=work, ok=False)
            self.assertIn("already exists", retry.stderr)
            mismatch = "ranks.json" if case == "cartons.json" else "cartons.json"
            wrong = self.command("-ISB", "trial.py", "check", module, mismatch,
                                 folder, cwd=work, ok=False)
            self.assertIn("Cannot confirm", wrong.stderr)
            self.assertEqual(receipt.read_bytes(), before)


if __name__ == "__main__":
    unittest.main()
