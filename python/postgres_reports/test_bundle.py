"""From python/, run python3 -EBS -m unittest postgres_reports.test_bundle."""

import hashlib
import io
import stat
import subprocess
import sys
import unittest
from importlib.util import find_spec
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_STORED, ZipFile

from . import bundle


class BundleTest(unittest.TestCase):
    def test_extract_and_preview_without_a_checkout(self):
        with TemporaryDirectory() as tmp:
            with ZipFile(io.BytesIO(bundle.build())) as archive:
                archive.extractall(tmp)
            folder = Path(tmp) / "fastapi-postgres-worker"
            result = subprocess.run(
                [sys.executable, "-EBS", "-m", "postgres_reports.preview"],
                cwd=folder, capture_output=True, text=True, timeout=10,
            )
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual(result.stdout, '{"minimumInvoices":2}\n')

    def test_full_stack_cli_includes_the_template_imports_and_dashboard(self):
        with TemporaryDirectory() as tmp:
            output = Path(tmp, "fastapi-template-reports.zip")
            result = subprocess.run(
                [sys.executable, "-EBS", "-m", "postgres_reports.bundle", "--full-stack", str(output)],
                cwd=bundle.ROOT, capture_output=True, text=True, timeout=10,
            )
            self.assertEqual(result.returncode, 0, result.stderr)
            data = output.read_bytes()
        self.assertEqual(data, bundle.build(full_stack=True))
        self.assertEqual(result.stdout.strip(), hashlib.sha256(data).hexdigest())
        expected = {"README.md": "postgres_reports/full_stack/DOWNLOAD.md", "LICENSE": "LICENSE"}
        for package, names in (
            ("first_worker", ("__init__.py",)),
            ("first_worker/app_jobs", ("__init__.py", "calculation.py", "jobs.py", "routes.py")),
            ("postgres_reports", ("__init__.py", "db.py", "routes.py", "schema.sql", "worker.py")),
            ("postgres_reports/full_stack", (
                "__init__.py", "adapter.py", "approvals.sql", "check.py", "SavedMarchReport.tsx",
            )),
        ):
            for name in names:
                expected[f"python/{package}/{name}"] = f"{package}/{name}"
        with ZipFile(io.BytesIO(data)) as archive:
            folder = "fastapi-template-reports/"
            self.assertEqual(archive.namelist(), [folder + name for name in sorted(expected)])
            for name, source in expected.items():
                self.assertEqual(archive.read(folder + name), (bundle.ROOT / source).read_bytes())

    @unittest.skipUnless(find_spec("psycopg"), "Requires the template's Psycopg dependency")
    def test_full_stack_check_rejects_sqlalchemy_url_privately(self):
        with TemporaryDirectory() as tmp:
            with ZipFile(io.BytesIO(bundle.build(full_stack=True))) as archive:
                archive.extractall(tmp)
            backend = Path(tmp, "backend")
            (backend / "app/api").mkdir(parents=True)
            (backend / "app/api/deps.py").touch()
            check = Path(tmp, "fastapi-template-reports/python/postgres_reports/full_stack/check.py")
            result = subprocess.run(
                [sys.executable, "-IB", str(check)], cwd=backend,
                env={"TEST_REPORT_DSN": "postgresql+psycopg://example.invalid/private-test"},
                capture_output=True, text=True, timeout=10,
            )
        self.assertEqual(result.returncode, 1)
        self.assertIn("TEST_REPORT_DSN", result.stderr)
        self.assertIn("postgresql://", result.stderr)
        self.assertNotIn("private-test", result.stderr + result.stdout)
        self.assertNotIn("Traceback", result.stderr)

    def test_refuse_to_overwrite_an_earlier_download(self):
        with TemporaryDirectory() as tmp:
            path = Path(tmp, "worker.zip")
            path.write_bytes(b"keep this download")
            result = subprocess.run(
                [sys.executable, "-EBS", "-m", "postgres_reports.bundle", str(path)],
                cwd=bundle.ROOT, capture_output=True, text=True, timeout=10,
            )
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("No ZIP created", result.stderr)
            self.assertEqual(path.read_bytes(), b"keep this download")

    def test_sources_and_metadata(self):
        expected = {"README.md", "LICENSE", "first_worker/__init__.py"}
        expected.update("first_worker/app_jobs/" + name for name in (
            "__init__.py", "calculation.py", "jobs.py", "routes.py",
        ))
        expected.update("postgres_reports/" + name for name in (
            "__init__.py", "db.py", "preview.py", "routes.py", "schema.sql",
            "SERVICE.md", "service.py", "test_reports.py", "test_service.py", "worker.py",
        ))
        data = bundle.build()
        self.assertEqual(data, bundle.build())
        with ZipFile(io.BytesIO(data)) as archive:
            names = ["fastapi-postgres-worker/" + name for name in sorted(expected)]
            self.assertEqual(archive.namelist(), names)
            for info in archive.infolist():
                self.assertEqual(info.compress_type, ZIP_STORED)
                self.assertEqual(info.date_time, (1980, 1, 1, 0, 0, 0))
                self.assertEqual(info.create_system, 3)
                self.assertEqual(info.external_attr >> 16, stat.S_IFREG | 0o644)
                source = info.filename.removeprefix("fastapi-postgres-worker/")
                if source == "README.md":
                    source = "postgres_reports/DOWNLOAD.md"
                self.assertEqual(archive.read(info), (bundle.ROOT / source).read_bytes())
