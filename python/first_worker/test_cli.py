"""Drive the terminal worker in a new process with just the standard library."""

import hashlib
import json
import os
import py_compile
import subprocess
import sys
import tempfile
import unittest
from contextlib import chdir, redirect_stderr, redirect_stdout
from http.server import BaseHTTPRequestHandler
from importlib.machinery import EXTENSION_SUFFIXES
from io import StringIO
from pathlib import Path
from socketserver import TCPServer
from threading import Thread
from unittest.mock import Mock, patch

from forecasts import connect, record_stock, start
from inventory_api import Stopped

from . import __main__ as cli
from . import local

EXPECTED = {"trials": 100000, "stockouts": 49415, "totalShortfall": 1319085}


class CalculateTest(unittest.TestCase):
    def test_each_count_starts_from_the_same_seed(self):
        # Thirty days of at most 20 units can never exceed 600.
        self.assertEqual(
            local.calculate(600),
            {"trials": 100000, "stockouts": 0, "totalShortfall": 0},
        )
        self.assertEqual(local.calculate(300), EXPECTED)


class LocalCallerTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / "first-worker.sqlite"
        self.revision = local.init(self.path)
        self.db = connect(self.path)
        self.addCleanup(self.db.close)

    def test_correct_a_bad_calculation_without_another_approval(self):
        args = self.path, self.revision
        self.assertEqual(local.status(*args), {"state": "ready", "stock": 300})
        self.assertIsNone(local.work(*args))
        self.assertEqual(local.approve(*args)["state"], "pending")
        self.assertEqual(local.approve(*args)["state"], "pending")
        bad = {**EXPECTED, "totalShortfall": 0}
        with (
            patch.object(local, "calculate", return_value=bad),
            self.assertRaises(Stopped),
        ):
            local.work(*args)
        self.assertEqual(local.status(*args)["state"], "pending")

        with patch.object(local, "calculate", return_value=EXPECTED) as calculate:
            local.work(*args)
            self.assertEqual(local.status(*args)["result"], EXPECTED)
            self.assertIsNone(local.work(*args))
            calculate.assert_called_once_with(300)
        self.assertEqual(self.db.execute("SELECT count(*) FROM demo").fetchone()[0], 1)

    def test_change_before_approval_leaves_the_revision_ready(self):
        args = self.path, self.revision
        with (
            patch.object(local, "_source_digest", return_value=b"edited"),
            self.assertRaises(local.CalculationChanged),
        ):
            local.approve(*args)
        self.assertEqual(local.status(*args)["state"], "ready")

    def test_no_pickup_with_a_different_stock_count(self):
        local.approve(self.path, self.revision)
        self.db.execute("UPDATE demo SET stock=301")
        with patch.object(local, "calculate") as calculate:
            self.assertIsNone(local.work(self.path, self.revision))
            calculate.assert_not_called()

    def test_no_automatic_retry_or_read_after_transfer(self):
        with self.assertRaises(Stopped):
            start(self.db, local.LocalJob(self.path, lose_reply=True), 1, self.revision)
        args = self.path, self.revision
        self.assertEqual(local.approve(*args)["state"], "unconfirmed")
        self.assertIsNone(local.work(*args))
        record_stock(self.db, 2, 1, 300, local.TARGET)
        with self.assertRaises(Stopped):
            local.status(*args)
        with self.assertRaises(Stopped):
            local.approve(*args)


class ScaffoldTest(unittest.TestCase):
    def test_app_jobs_preserves_sibling_modules_and_allows_a_free_name(self):
        from . import scaffold

        folder = self.enterContext(tempfile.TemporaryDirectory())
        self.enterContext(chdir(folder))
        files = {
            "__init__.py": b"# report_jobs",
            "README.md": (Path(__file__).with_name("app_jobs") / "README.md").read_bytes(),
        }
        self.enterContext(patch.object(scaffold, "app_files", return_value=files))
        for suffix in (".py", ".pyc", *EXTENSION_SUFFIXES):
            with self.subTest(suffix=suffix):
                sibling = Path("report_jobs" + suffix)
                sibling.write_bytes(b"original")
                error = StringIO()
                with (
                    patch.object(sys, "argv", ["init", "report_jobs", "--app-jobs"]),
                    redirect_stderr(error),
                    self.assertRaises(SystemExit) as stopped,
                ):
                    scaffold.main()
                self.assertEqual(stopped.exception.code, 2)
                self.assertIn("hide an existing report_jobs module", error.getvalue())
                self.assertFalse(Path("report_jobs").exists())
                self.assertEqual(sibling.read_bytes(), b"original")
                sibling.unlink()

        Path("report_jobs.py").write_bytes(b"original")
        with (
            patch.object(sys, "argv", ["init", "settlement_jobs", "--app-jobs"]),
            redirect_stdout(StringIO()),
        ):
            scaffold.main()
        self.assertEqual(Path("settlement_jobs/__init__.py").read_bytes(), files["__init__.py"])
        self.assertEqual(Path("report_jobs.py").read_bytes(), b"original")
        guide = Path("settlement_jobs/README.md").read_text(encoding="utf-8")
        self.assertNotIn("report_jobs", guide)
        self.assertIn("settlement_jobs.test_jobs", guide)
        self.assertIn("from settlement_jobs.routes import reports", guide)
        self.assertIn("settlement_jobs/calculation.py", guide)
        for command in ("init", "pending", "work"):
            self.assertIn(f'-m settlement_jobs {command} "$REPORT_DB"', guide)

    def test_invoice_csv_keeps_the_router_and_download_together(self):
        import tomllib
        from . import scaffold

        root = Path(__file__).resolve().parents[1]
        build = tomllib.loads((root / "pyproject.toml").read_text("utf-8"))["tool"]["hatch"]["build"]
        resources = build["targets"]["wheel"]["force-include"]
        scripts = ("invoice_csv.py", "check_invoice_csv.py")
        for name in scripts:
            source = "first_worker/" + name
            self.assertIn(source, build["only-include"])
            self.assertEqual(resources[source], source + ".txt")
        source_for = {target: source for source, target in resources.items()}
        package = self.enterContext(patch.object(scaffold, "distribution")).return_value
        package.locate_file.side_effect = lambda name: root / source_for.get(name, name)
        package.read_text.return_value = (root / "LICENSE").read_text("utf-8")
        plain = scaffold.app_files()
        self.assertEqual(len(plain), 8)
        expected = {"report_jobs/" + name: data for name, data in plain.items()}
        expected.update({name: (root / "first_worker" / name).read_bytes() for name in scripts})

        folder = self.enterContext(tempfile.TemporaryDirectory())
        self.enterContext(chdir(folder))
        Path("report_jobs").mkdir()
        Path("report_jobs/jobs.py").write_bytes(b"original")
        Path("invoice_csv.py").write_bytes(b"existing")
        output = StringIO()
        with patch.object(sys, "argv", ["init", "demo", "--invoice-csv"]), redirect_stdout(output):
            scaffold.main()
        self.assertIn("python3 -EsB -m unittest -v check_invoice_csv", output.getvalue())

        demo = Path("demo")
        self.assertEqual({p.relative_to(demo).as_posix(): p.read_bytes()
                          for p in demo.rglob("*") if p.is_file()}, expected)
        (demo / "invoice_csv.py").write_bytes(b"edited")
        for args in (["demo", "--invoice-csv"], ["other", "--invoice-csv", "--app-jobs"],
                     ["nested/demo", "--invoice-csv"]):
            with self.subTest(args=args):
                with (patch.object(sys, "argv", ["init", *args]), redirect_stderr(StringIO()),
                      self.assertRaises(SystemExit) as stopped):
                    scaffold.main()
                self.assertEqual(stopped.exception.code, 2)
        self.assertEqual(set(os.listdir()), {"demo", "report_jobs", "invoice_csv.py"})
        self.assertEqual(Path("report_jobs/jobs.py").read_bytes(), b"original")
        self.assertEqual(Path("invoice_csv.py").read_bytes(), b"existing")
        self.assertEqual(Path("demo/invoice_csv.py").read_bytes(), b"edited")

    def test_invoice_upload_ships_only_as_data(self):
        import tomllib

        root = Path(__file__).resolve().parents[1]
        build = tomllib.loads((root / "pyproject.toml").read_text("utf-8"))["tool"]["hatch"]["build"]
        resources = build["targets"]["wheel"]["force-include"]
        for name in ("invoice_upload.py", "check_invoice_upload.py"):
            source = "first_worker/" + name
            self.assertTrue((root / source).is_file())
            self.assertIn(source, build["only-include"])
            # Hatch leaves a remapped source out of its original wheel path.
            self.assertEqual(resources[source], source + ".txt")

    def test_invoice_upload_writes_exact_bytes_only_in_a_new_folder(self):
        from . import scaffold

        root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        jobs = ("__init__.py", "__main__.py", "jobs.py", "routes.py",
                "calculation.py", "test_jobs.py", "README.md")
        uploads = ("invoice_upload.py", "check_invoice_upload.py")
        downloads = ("invoice_csv.py", "check_invoice_csv.py")
        # Only the .txt resources exist, as in the installed wheel.
        sources = {"report_jobs/" + name: "first_worker/app_jobs/" + name for name in jobs}
        sources.update({name: f"first_worker/{name}.txt" for name in uploads + downloads})
        (root / "first_worker/app_jobs").mkdir(parents=True)
        contents = {}
        for target, source in sources.items():
            contents[target] = source.encode() + b"\r\n\x00\xff\n"
            (root / source).write_bytes(contents[target])
        contents["report_jobs/LICENSE"] = b"Synthetic license\n"
        package = self.enterContext(patch.object(scaffold, "distribution")).return_value
        package.locate_file.side_effect = lambda name: root / name
        package.read_text.return_value = "Synthetic license\n"
        with self.assertRaises(ValueError):
            scaffold.app_files(invoice_csv=True, invoice_upload=True)

        def tree(folder="."):
            folder = Path(folder)
            return {p.relative_to(folder).as_posix(): p.read_bytes() if p.is_file() else None
                    for p in folder.rglob("*")}

        self.enterContext(chdir(self.enterContext(tempfile.TemporaryDirectory())))
        Path("report_jobs").mkdir()
        Path("report_jobs/jobs.py").write_bytes(b"original")
        Path("invoice_upload.py").write_bytes(b"existing")
        Path("empty").mkdir()
        before = tree()
        outputs = {
            "--invoice-csv": (
                "Created demo. Review report_jobs/, invoice_csv.py and check_invoice_csv.py.\n"
                "From that folder with FastAPI, Pydantic 2 and HTTPX installed, run:\n"
                "python3 -EsB -m unittest -v check_invoice_csv\n"
            ),
            "--invoice-upload": (
                "Created demo. Review report_jobs/, invoice_upload.py and check_invoice_upload.py.\n"
                "Run the offline check from that folder in your app's Python environment with HTTPX.\n"
                "python3 -EsB -m unittest -v check_invoice_upload\n"
            ),
        }
        for option, omitted in (("--invoice-csv", uploads), ("--invoice-upload", downloads)):
            with self.subTest(option=option):
                parent = Path(self.enterContext(tempfile.TemporaryDirectory()))
                output = StringIO()
                with (chdir(parent), patch.object(sys, "argv", ["init", "demo", option]),
                      redirect_stdout(output)):
                    scaffold.main()
                self.assertEqual(output.getvalue(), outputs[option])
                expected = {name: data for name, data in contents.items() if name not in omitted}
                self.assertEqual(tree(parent / "demo"), {**expected, "report_jobs": None})

        with (patch.object(sys, "argv", ["init", "demo", "--invoice-upload"]),
              redirect_stdout(StringIO())):
            scaffold.main()
        after = tree()
        self.assertEqual({name: data for name, data in after.items()
                          if name != "demo" and not name.startswith("demo/")}, before)

        Path("demo/invoice_upload.py").write_bytes(b"edited")
        saved = tree()
        cases = [([name, "--invoice-upload"], "Destination exists")
                 for name in ("demo", "empty", "report_jobs", "invoice_upload.py")]
        cases += [(["other", "--invoice-upload", mode], "not allowed with argument")
                  for mode in ("--calculation", "--with-pdf", "--app-jobs", "--invoice-csv")]
        cases += [([name, "--invoice-upload"], "Choose a new folder name")
                  for name in ("nested/demo", "../demo", ".", "..")]
        for args, message in cases:
            with self.subTest(args=args):
                error = StringIO()
                with (patch.object(sys, "argv", ["init", *args]), redirect_stderr(error),
                      self.assertRaises(SystemExit) as stopped):
                    scaffold.main()
                self.assertEqual(stopped.exception.code, 2)
                self.assertIn(message, error.getvalue())
                self.assertEqual(tree(), saved)

    def test_pdf_is_opt_in_and_keeps_the_same_app_dependencies(self):
        from . import scaffold

        root = Path(__file__).resolve().parents[1]
        package = Mock()
        package.locate_file.side_effect = lambda name: root / name
        package.read_text.return_value = (root / "LICENSE").read_text()
        package.metadata = {"Requires-Python": ">=3.11"}
        package.requires = ["fastapi", "uvicorn"]
        with patch.object(scaffold, "distribution", return_value=package):
            plain = scaffold.project_files()
            report = scaffold.project_files(with_pdf=True)

        self.assertEqual(len(plain), 11)
        script = root / "forecast_pdf" / "forecast_pdf.py"
        self.assertEqual(report.pop("forecast_pdf.py"), script.read_bytes())
        self.assertEqual(
            report.pop(".gitignore"), plain.pop(".gitignore") + b"stock-risk.pdf\n"
        )
        self.assertEqual(plain, report)


class AppQueueTest(unittest.TestCase):
    def test_setup_mistakes_leave_the_original_queue_intact(self):
        from .app_jobs.jobs import Jobs

        root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        source = Path(__file__).with_name("app_jobs")
        package = root / "report_jobs"
        package.mkdir()
        for name in ("__init__.py", "__main__.py", "jobs.py", "calculation.py"):
            (package / name).write_bytes((source / name).read_bytes())

        def reject(action, path, message):
            result = subprocess.run(
                [sys.executable, "-EBS", "-m", "report_jobs", action, str(path)],
                cwd=root,
                capture_output=True,
                text=True,
                timeout=15,
            )
            self.assertEqual(result.returncode, 1)
            self.assertEqual(result.stdout, "")
            self.assertIn(message, result.stderr)
            self.assertNotIn("Traceback", result.stderr)
            self.assertNotIn(str(root), result.stderr)

        path = root / "private jobs.sqlite"
        reject("work", path.name, "absolute path")
        reject("work", path, "Do not run init")
        reject("init", path.parent / "missing" / path.name, "parent directory")
        self.assertFalse(path.exists())

        jobs = Jobs(path)
        jobs.init()
        pending = jobs.submit(1, "march", {"invoices": [50, 75], "payment": 125})
        saved = path.read_bytes()
        reject("init", path, "Nothing changed")
        unrelated = root / "unrelated.sqlite"
        unrelated.write_bytes(b"unrelated data")
        reject("work", unrelated, "Check the original queue")
        self.assertEqual(unrelated.read_bytes(), b"unrelated data")
        self.assertEqual(path.read_bytes(), saved)
        self.assertEqual(jobs.read(1, "march"), pending)
        self.assertTrue(jobs.work_one())
        self.assertEqual(jobs.read(1, "march")["result"], {"minimumInvoices": 2})

    def test_pending_reports_only_counts_without_calculating(self):
        from .app_jobs.jobs import Jobs

        root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        source = Path(__file__).with_name("app_jobs")
        package = root / "report_jobs"
        package.mkdir()
        for name in ("__init__.py", "__main__.py", "jobs.py"):
            (package / name).write_bytes((source / name).read_bytes())
        # The edited release fails if anything imports its calculation.
        edited = b'raise AssertionError("calculation imported")\n'
        (package / "calculation.py").write_bytes(edited)
        current = hashlib.sha256(edited).hexdigest()

        def pending(path):
            result = subprocess.run(
                [sys.executable, "-EBS", "-m", "report_jobs", "pending", str(path)],
                cwd=root,
                capture_output=True,
                text=True,
                timeout=15,
            )
            return result.returncode, result.stdout, result.stderr

        def check(here, other):
            # Exact output rules out any owner, request ID, input, path or revision.
            expected = (
                f"{here} pending on this calculation.\n"
                f"{other} pending on other revisions.\n"
            )
            if other:
                expected += "Use the original release to finish work on other revisions.\n"
            before = path.read_bytes()
            self.assertEqual(pending(path), (0, expected, ""))
            self.assertEqual(path.read_bytes(), before)

        path = root / "private jobs.sqlite"
        unreadable = (
            1,
            "",
            "Cannot read the queue. Check the app's original absolute path and permissions. "
            "Do not run init to recover existing jobs.\n",
        )
        self.assertEqual(pending(path), unreadable)
        self.assertFalse(path.exists())
        no_schema = root / "no schema.sqlite"
        no_schema.touch()
        self.assertEqual(pending(no_schema), unreadable)
        self.assertEqual(no_schema.read_bytes(), b"")

        jobs = Jobs(path)
        jobs.init()
        check(0, 0)
        revisions = (jobs.revision, "0" * 64, current)
        for owner, revision in enumerate(revisions, 1):
            with patch.object(jobs, "revision", revision):
                jobs.submit(owner, "march", {"invoices": [50, 75], "payment": 125})
        check(1, 2)
        for revision, counts in zip(revisions, ((1, 1), (1, 0), (0, 0))):
            with patch.object(jobs, "revision", revision):
                self.assertTrue(jobs.work_one())
            check(*counts)


class WorkCommandTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / "first-worker.sqlite"
        local.init(self.path)
        self.db = connect(self.path)
        self.addCleanup(self.db.close)
        # The server pins the first revision and keeps it across restarts.
        self.db.execute("CREATE TABLE demo_session AS SELECT revision FROM stock")
        self.revision = self.db.execute("SELECT revision FROM demo_session").fetchone()[
            0
        ]
        self.api = local.LocalJob(self.path)

    def command(self, *args):
        return {
            "args": [sys.executable, "-BS", "-m", "first_worker", *args],
            "cwd": self.path.parent,
            "env": {
                **os.environ,
                "PYTHONPATH": str(Path(__file__).resolve().parents[1]),
            },
            "text": True,
        }

    def work(self, *args, **options):
        return self.invoke("work", *args, **options)

    def invoke(self, *args, error=None, code=1):
        process = subprocess.run(
            **self.command(*args), capture_output=True, timeout=15, check=False
        )
        if error:
            self.assertEqual(process.returncode, code)
            self.assertEqual(process.stdout, "")
            self.assertIn(error, process.stderr)
            self.assertNotIn("Traceback", process.stderr)
            return
        self.assertEqual(process.returncode, 0, process.stderr)
        return json.loads(process.stdout)

    def test_wait_for_one_explicit_approval(self):
        other = record_stock(self.db, 2, 2, 50, local.TARGET)
        start(self.db, self.api, 2, other)
        with subprocess.Popen(
            **self.command("work", "--wait-for-approval", "5"),
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        ) as worker:
            self.assertIn("Waiting for local approval", worker.stderr.readline())
            self.assertEqual(local.status(self.path, self.revision)["state"], "ready")
            self.assertEqual(
                local.approve(self.path, self.revision)["state"], "pending"
            )
            out, err = worker.communicate(timeout=15)
        self.assertEqual((worker.returncode, err), (0, ""))
        self.assertEqual(json.loads(out), EXPECTED)
        self.assertEqual(self.work("--wait-for-approval", "1"), EXPECTED)
        waiting = self.db.execute("SELECT stock FROM demo WHERE answer IS NULL")
        self.assertEqual([row["stock"] for row in waiting], [50])

    def test_wait_expires_without_a_request(self):
        self.work("--wait-for-approval", "1", error="wait expired", code=3)
        self.assertEqual(local.status(self.path, self.revision)["state"], "ready")
        self.assertEqual(self.db.execute("SELECT count(*) FROM demo").fetchone()[0], 0)
        for seconds in ("0", "3601"):
            self.work("--wait-for-approval", seconds, error="1 to 3600", code=2)

    def test_watch_an_approval_between_intent_and_receipt(self):
        # The local submitter records intent before it has a receipt.
        states = [{"state": state} for state in ("ready", "unconfirmed", "pending")]
        with (
            patch.object(cli, "current", side_effect=states),
            patch.object(cli, "time") as clock,
            redirect_stderr(StringIO()),
        ):
            clock.monotonic.return_value = 0
            cli._wait_for_approval(self.db, self.revision, 5)
            self.assertEqual(clock.sleep.call_count, 2)
        self.assertEqual(local.status(self.path, self.revision)["state"], "ready")

    def test_late_approval_stays_pending(self):
        with (
            patch.object(cli, "DATABASE", self.path),
            patch.object(cli, "time") as clock,
            redirect_stderr(StringIO()),
        ):
            clock.monotonic.return_value = 0

            def late_approval(seconds):
                clock.monotonic.return_value = 1
                local.approve(self.path, self.revision)

            clock.sleep.side_effect = late_approval
            with self.assertRaises(SystemExit) as expired:
                cli.work_approved(wait_for_approval=1)
        self.assertEqual(expired.exception.code, 3)
        self.assertEqual(local.status(self.path, self.revision)["state"], "pending")

    def test_work_and_replay_skip_an_older_forecast(self):
        other = record_stock(self.db, 2, 2, 50, local.TARGET)
        start(self.db, self.api, 2, other)
        self.work(error="ready")
        start(self.db, self.api, 1, self.revision)
        self.assertEqual(self.work(), EXPECTED)
        self.assertEqual(self.work(), EXPECTED)
        waiting = self.db.execute("SELECT stock FROM demo WHERE answer IS NULL")
        self.assertEqual([row["stock"] for row in waiting], [50])

    def test_work_recovers_the_background_result_before_the_first_get(self):
        start(self.db, self.api, 1, self.revision)
        # A distinct valid result shows that the new process reads the saved answer.
        result = {"trials": 100000, "stockouts": 1, "totalShortfall": 2}
        with patch.object(local, "calculate", return_value=result) as calculate:
            self.assertEqual(local.work(self.path, self.revision), result)
        calculate.assert_called_once_with(300)
        self.assertEqual(self.work(), result)

    def copy_and_approve(self):
        package = self.path.parent / "first_worker"
        package.mkdir()
        for name in ("__init__.py", "__main__.py", "local.py"):
            (package / name).write_bytes(
                Path(local.__file__).with_name(name).read_bytes()
            )
        local.approve(self.path, self.revision)
        return package / "local.py"

    def test_only_the_original_calculation_can_finish_a_pending_job(self):
        entry = self.copy_and_approve()
        original = entry.read_bytes()
        entry.write_bytes(original.replace(b"seed * 21", b"seed * 20"))
        self.work(error="Calculation changed")
        entry.write_bytes(original)
        model = entry.with_name("model.py")
        model.write_text("raise AssertionError('imported report')\n")
        self.work(error="Calculation changed")
        self.assertEqual(local.status(self.path, self.revision)["state"], "pending")

        model.unlink()
        self.assertEqual(self.work(), EXPECTED)
        entry.write_bytes(original + b"# Edited after pickup\n")
        self.assertEqual(self.work(), EXPECTED)

    def test_same_size_edit_with_stale_bytecode_cannot_finish_a_pending_job(self):
        entry = self.copy_and_approve()
        original = entry.read_bytes()
        entry.write_bytes(original.replace(b"seed * 21", b"seed * 20"))
        os.utime(entry, (100, 100))
        py_compile.compile(
            str(entry),
            doraise=True,
            invalidation_mode=py_compile.PycInvalidationMode.TIMESTAMP,
        )
        entry.write_bytes(original)
        os.utime(entry, (100, 100))
        self.work(error="Stale Python cache")
        self.assertEqual(local.status(self.path, self.revision)["state"], "pending")
        os.utime(entry, (102, 102))
        self.assertEqual(self.work(), EXPECTED)

    def test_unversioned_pending_job_stays_pending(self):
        local.approve(self.path, self.revision)
        self.db.execute("DROP TABLE demo_source")
        self.work(error="No saved calculation version")
        self.assertEqual(local.status(self.path, self.revision)["state"], "pending")
        self.assertIsNone(self.db.execute("SELECT answer FROM demo").fetchone()[0])

    def test_work_never_confirms_a_lost_reply(self):
        with self.assertRaises(Stopped):
            start(self.db, local.LocalJob(self.path, lose_reply=True), 1, self.revision)
        self.work(error="unconfirmed")
        self.work("--wait-for-approval", "5", error="unconfirmed")
        self.assertIsNone(self.db.execute("SELECT answer FROM demo").fetchone()[0])
        self.assertIsNone(self.db.execute("SELECT run FROM forecasts").fetchone()[0])

    def test_local_receipt_without_a_server(self):
        self.db.execute("DROP TABLE demo_session")
        ready = {"revision": self.revision, "state": "ready"}
        self.assertEqual(self.invoke("receipt"), ready)
        with self.assertRaises(Stopped):
            start(self.db, local.LocalJob(self.path, lose_reply=True), 1, self.revision)
        self.assertEqual(self.invoke("receipt"), {**ready, "state": "unconfirmed"})
        self.assertIsNone(self.db.execute("SELECT run FROM forecasts").fetchone()[0])

        recover = ("receipt", "--recover", self.revision)
        for _ in range(2):
            self.assertEqual(self.invoke(*recover), {**ready, "state": "pending"})
        jobs = self.db.execute("SELECT count(*), count(answer) FROM demo").fetchone()
        self.assertEqual(tuple(jobs), (1, 0))
        self.assertEqual(local.work(self.path, self.revision), EXPECTED)

    def test_recover_only_the_selected_local_shop(self):
        shop = self.path.parent / "shop" / "stock.sqlite"
        marker = shop.with_name("revision")
        command = ("receipt", "--shop-units", "335")
        error = "saved local approval"
        self.invoke(*command, error=error)
        self.assertFalse(shop.parent.exists())
        shop.parent.mkdir()
        marker.write_text(self.revision)
        self.invoke(*command, "--recover", self.revision, error=error)
        self.assertFalse(shop.exists())

        local.init(shop)
        db = connect(shop)
        self.addCleanup(db.close)
        revision = record_stock(db, 1, 1, 335, local.TARGET)
        with self.assertRaises(Stopped):
            start(db, local.LocalJob(shop, lose_reply=True), 1, revision)

        default = self.path.read_bytes()
        original = shop.read_bytes()
        recover = ("--recover", revision)
        self.invoke(*command, *recover, error=error)  # Wrong marker.
        marker.write_text(revision)
        self.invoke(*command, "--recover", self.revision, error=error)
        self.invoke("receipt", "--shop-units", "334", *recover, error=error)
        self.assertEqual(
            self.invoke(*command), {"revision": revision, "state": "unconfirmed"}
        )
        self.assertEqual(shop.read_bytes(), original)
        self.assertIsNone(local.work(shop, revision))

        expected = {"revision": revision, "state": "pending"}
        for _ in range(2):
            self.assertEqual(self.invoke(*command, *recover), expected)
        jobs = db.execute("SELECT count(*), count(answer) FROM demo").fetchone()
        self.assertEqual(tuple(jobs), (1, 0))
        self.assertEqual(local.work(shop, revision)["stockouts"], 14135)
        self.assertEqual(local.status(shop, revision)["state"], "succeeded")
        self.assertEqual(self.path.read_bytes(), default)

    def test_shop_check_refuses_another_owner_or_server(self):
        shop = self.path.parent / "shop" / "stock.sqlite"
        shop.parent.mkdir()
        shop.with_name("revision").write_text(self.revision)
        with self.assertRaises(Stopped):
            start(self.db, local.LocalJob(self.path, lose_reply=True), 1, self.revision)
        args = ("receipt", "--shop-units", "300", "--recover", self.revision)

        def reject():
            before = self.path.read_bytes()
            shop.write_bytes(before)
            self.invoke(*args, error="saved local approval")
            self.assertEqual(shop.read_bytes(), before)

        reject()
        self.db.execute("DROP TABLE demo_session")
        self.db.execute("UPDATE stock SET owner=2")
        self.db.execute("UPDATE forecasts SET owner=2")
        reject()

    def test_shop_option_cannot_redirect_other_actions(self):
        for args in (("work",), ("approve-local",), ("receipt", "--shop-units", "0")):
            self.invoke(
                *args, "--shop-units", "335", error="use receipt --shop-units", code=2
            )

    def test_receipt_does_not_approve_or_create_a_job(self):
        recover = ("receipt", "--recover", self.revision)
        self.invoke(*recover, error="saved local approval")
        self.db.execute("UPDATE forecasts SET sent=1")
        self.invoke(*recover, error="saved local approval")
        self.assertEqual(self.db.execute("SELECT count(*) FROM demo").fetchone()[0], 0)
        self.assertIsNone(self.db.execute("SELECT run FROM forecasts").fetchone()[0])

    def test_receipt_rejects_a_different_revision_session_or_input(self):
        with self.assertRaises(Stopped):
            start(self.db, local.LocalJob(self.path, lose_reply=True), 1, self.revision)
        recover = ("receipt", "--recover")
        self.invoke(*recover, "another", error="saved local approval")
        self.db.execute("UPDATE demo_session SET revision='another'")
        self.invoke(*recover, self.revision, error="saved local approval")
        self.db.execute("UPDATE demo_session SET revision=?", (self.revision,))
        self.db.execute("UPDATE demo SET stock=301")
        self.invoke(*recover, self.revision, error="saved local approval")
        self.assertIsNone(self.db.execute("SELECT run FROM forecasts").fetchone()[0])

    def test_work_after_a_transfer_leaves_the_old_request_alone(self):
        start(self.db, self.api, 1, self.revision)
        record_stock(self.db, 2, 1, 300, local.TARGET)
        self.work(error="current forecast")
        self.work("--wait-for-approval", "5", error="current forecast")
        self.assertIsNone(self.db.execute("SELECT answer FROM demo").fetchone()[0])


def reply(state, *, status=200, headers=None, **fields):
    body = json.dumps({"state": state, "stock": 300, **fields})
    return status, headers or {}, body


class WaitTest(unittest.TestCase):
    """Script loopback replies and advance a fake clock instead of sleeping."""

    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / "first-worker.sqlite"
        local.init(self.path)
        self.now = 0
        self.sleeps = []
        self.replies = replies = []
        self.seen = seen = []

        class Handler(BaseHTTPRequestHandler):
            def do_GET(self):
                seen.append((self.command, self.path, dict(self.headers)))
                status, headers, body = replies.pop(0)
                self.send_response(status)
                for name, value in headers.items():
                    self.send_header(name, value)
                self.end_headers()
                self.wfile.write(body.encode())

            do_POST = do_GET

            def log_message(self, *args):
                pass

        server = TCPServer((cli.HOST, 0), Handler)
        self.addCleanup(server.server_close)
        thread = Thread(target=server.serve_forever, args=(0.01,))
        thread.start()
        self.addCleanup(thread.join)
        self.addCleanup(server.shutdown)

        self.db = connect(self.path)
        self.addCleanup(self.db.close)
        self.db.execute(
            "CREATE TABLE demo_session AS SELECT revision, NULL AS port, "
            "'read-secret' AS reader, 'approve-secret' AS approver FROM stock"
        )
        self.db.execute("UPDATE demo_session SET port=?", (server.server_address[1],))
        revision = self.db.execute("SELECT revision FROM demo_session").fetchone()[0]
        self.url = "/forecasts/" + revision

    def sleep(self, seconds):
        self.sleeps.append(seconds)
        self.now += seconds

    def run_cli(self, *args):
        clock = Mock()
        clock.monotonic.side_effect = lambda: self.now
        clock.sleep.side_effect = self.sleep
        out, err, code = StringIO(), StringIO(), 0
        with (
            patch.object(cli, "DATABASE", self.path),
            patch.object(cli, "time", clock),
            patch.object(sys, "argv", ["first_worker", *args]),
            redirect_stdout(out),
            redirect_stderr(err),
        ):
            try:
                cli.main()
            except SystemExit as stop:
                code = stop.code
        if isinstance(code, str):  # The interpreter prints this and exits 1.
            err.write(code)
            code = 1
        self.assertNotIn("secret", out.getvalue() + err.getvalue())
        return code, out.getvalue(), err.getvalue()

    def assert_only_reads(self, count):
        self.assertEqual([seen[:2] for seen in self.seen], [("GET", self.url)] * count)
        for _, _, headers in self.seen:
            self.assertEqual(headers["Authorization"], "Bearer read-secret")
            self.assertNotIn("X-Approve", headers)

    def test_wait_follows_each_server_delay_until_success(self):
        self.replies += [
            reply("pending", headers={"Retry-After": "5"}),
            reply("pending", headers={"Retry-After": "7"}),
            reply("succeeded", result=EXPECTED),
        ]
        code, out, _ = self.run_cli("status", "--wait")
        self.assertEqual(code, 0)
        self.assertEqual(json.loads(out), EXPECTED)
        self.assertEqual(self.sleeps, [5, 7])
        self.assert_only_reads(3)

    def test_wait_stops_without_sleeping_past_the_deadline(self):
        self.replies.append(reply("pending", headers={"Retry-After": "5"}))
        code, out, err = self.run_cli("status", "--wait", "5")
        self.assertEqual((code, out), (3, ""))
        self.assertIn("No final state", err)
        self.assertEqual(self.sleeps, [])
        self.assert_only_reads(1)

    def test_wait_never_submits_a_ready_forecast(self):
        self.replies.append(reply("ready"))
        code, out, err = self.run_cli("status", "--wait")
        self.assertEqual((code, out), (1, ""))
        self.assertIn("ready", err)
        self.assert_only_reads(1)
        self.assertEqual(self.sleeps, [])
        for action in ("approve-local", "work", "serve"):
            with self.subTest(action=action):
                self.assertEqual(self.run_cli(action, "--wait")[0], 2)
        for action in ("approve-local", "status", "serve"):
            with self.subTest(action=action):
                self.assertEqual(self.run_cli(action, "--wait-for-approval", "5")[0], 2)
        self.assert_only_reads(1)

    def test_wait_stops_on_the_first_unusable_reply(self):
        again = {"Retry-After": "5"}
        invalid = {**EXPECTED, "trials": 1}
        cases = {
            "unconfirmed": reply("unconfirmed"),
            "failed": reply("failed"),
            "unknown": reply("secret", headers=again),
            "no delay": reply("pending"),
            "negative": reply("pending", headers={"Retry-After": "-1"}),
            "fractional": reply("pending", headers={"Retry-After": "1.5"}),
            "other stock": reply("succeeded", stock=301, result=EXPECTED),
            "overlong": (
                200,
                again,
                reply("succeeded", result=EXPECTED)[2] + " " * 4096,
            ),
            "invalid result": reply("succeeded", result=invalid),
            "missing result": reply("succeeded"),
            "not JSON": (200, again, "secret"),
            "not an object": (200, again, '["secret"]'),
            "HTTP 202": reply("pending", status=202, headers=again),
            "redirect": reply("secret", status=302, headers={"Location": "/secret"}),
            "conflict": reply("secret", status=409, headers=again),
            "unavailable": reply("secret", status=503, headers=again),
        }
        for name, scripted in cases.items():
            with self.subTest(name):
                self.seen.clear()
                self.replies[:] = [scripted]
                code, out, _ = self.run_cli("status", "--wait")
                self.assertEqual((code, out), (1, ""))
                self.assertEqual(self.sleeps, [])
                self.assert_only_reads(1)

    def test_status_without_wait_still_prints_one_reply(self):
        self.replies.append(reply("pending", headers={"Retry-After": "5"}))
        body = self.replies[0][2]
        code, out, err = self.run_cli("status")
        self.assertEqual((code, err), (0, ""))
        self.assertEqual(out, f"GET {self.url} -> 200\nRetry-After: 5\n{body}\n")
        self.assertEqual(self.sleeps, [])
        self.assert_only_reads(1)
