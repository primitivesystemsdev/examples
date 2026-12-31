"""Check staging against synthetic files in temporary directories."""

import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from . import stage_worker

# Kept separate from the copier so an allowlist change fails here.
EXPECTED = {
    "postgres_reports/__init__.py": "postgres_reports/__init__.py",
    "postgres_reports/service.py": "postgres_reports/service.py",
    "postgres_reports/db.py": "postgres_reports/db.py",
    "postgres_reports/readings/__init__.py": "postgres_reports/readings/__init__.py",
    "postgres_reports/readings/worker.py": "postgres_reports/readings/worker.py",
    "postgres_reports/readings/service.py": "postgres_reports/readings/service.py",
    "LICENSE": "LICENSE",
    "railway.json": "postgres_reports/readings/railway/railway.json",
    ".python-version": "postgres_reports/readings/railway/.python-version",
    "requirements.txt": "postgres_reports/readings/railway/requirements.txt",
}
RENDER_SOURCE = "postgres_reports/readings/render-worker.yaml"
RENDER_EXPECTED = {
    "postgres_reports/__init__.py": "postgres_reports/__init__.py",
    "postgres_reports/service.py": "postgres_reports/service.py",
    "postgres_reports/db.py": "postgres_reports/db.py",
    "postgres_reports/readings/__init__.py": "postgres_reports/readings/__init__.py",
    "postgres_reports/readings/worker.py": "postgres_reports/readings/worker.py",
    "postgres_reports/readings/service.py": "postgres_reports/readings/service.py",
    "LICENSE": "LICENSE",
    "render.yaml": RENDER_SOURCE,
    ".python-version": "postgres_reports/readings/railway/.python-version",
    "requirements.txt": "postgres_reports/readings/railway/requirements.txt",
}
# Everything in the real Blueprint except its comments.
RENDER_CONFIG = """\
services:
  - type: worker
    name: readings-worker
    runtime: python
    region: oregon
    plan: 0.5c-512mb
    numInstances: 1
    autoDeployTrigger: "off"
    maxShutdownDelaySeconds: 300
    buildCommand: "python -m pip install --only-binary=:all: -r requirements.txt"
    startCommand: python -EB -m postgres_reports.readings.service
    envVars:
      - key: REPORT_DSN
        sync: false
"""
UNLISTED = (
    "postgres_reports/worker.py",
    "postgres_reports/readings/routes.py",
    "postgres_reports/readings/railway/notes.txt",
    RENDER_SOURCE,  # Listed only with --render.
)


def snapshot(root):
    return {
        path.relative_to(root).as_posix(): path.read_bytes()
        for path in root.rglob("*") if path.is_file()
    }


class StageWorkerTest(unittest.TestCase):
    def fixture(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        root = Path(temporary.name)
        for name in (*EXPECTED.values(), *UNLISTED):
            path = root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            # The CLI imports the source packages. Other files are not valid Python.
            prefix = b"# " if path.name == "__init__.py" else b"\x00\xff"
            path.write_bytes(prefix + name.encode() + b"\r\n")
        return root

    def command_fixture(self):
        root = self.fixture()
        script = root / "postgres_reports/readings/stage_worker.py"
        script.write_bytes(Path(stage_worker.__file__).read_bytes())

        def run(*args):
            return subprocess.run(
                [sys.executable, "-EBS", "-m", "postgres_reports.readings.stage_worker", *args],
                cwd=root, capture_output=True, text=True, timeout=30,
            )

        return root, run

    def assert_staged(self, root, files=EXPECTED):
        expected = {target: (root / source).read_bytes() for target, source in files.items()}
        self.assertEqual(snapshot(root / "readings-worker"), expected)

    def test_copies_only_the_allowlist(self):
        root = self.fixture()
        before = snapshot(root)
        stage_worker.stage(root)
        self.assert_staged(root)
        after = snapshot(root)
        self.assertEqual({name: after[name] for name in before}, before)

    def test_refuses_missing_inputs(self):
        for name in EXPECTED.values():
            with self.subTest(name):
                root = self.fixture()
                (root / name).unlink()
                with self.assertRaisesRegex(ValueError, "missing"):
                    stage_worker.stage(root)
                self.assertFalse((root / "readings-worker").exists())

    def test_refuses_symlink_files_and_parents(self):
        parents = (
            "postgres_reports", "postgres_reports/readings", "postgres_reports/readings/railway",
        )
        for name in (*EXPECTED.values(), *parents):
            with self.subTest(name):
                root = self.fixture()
                real = (root / name).rename(root / "real")
                (root / name).symlink_to(real)
                with self.assertRaisesRegex(ValueError, "symlink"):
                    stage_worker.stage(root)
                self.assertFalse((root / "readings-worker").exists())

    def test_refuses_existing_output(self):
        for kind in ("directory", "file", "dangling symlink"):
            with self.subTest(kind):
                root = self.fixture()
                output = root / "readings-worker"
                if kind == "directory":
                    output.mkdir()
                    (output / "keep").write_bytes(b"mine")
                elif kind == "file":
                    output.write_bytes(b"mine")
                else:
                    output.symlink_to(root / "absent")
                before = snapshot(root)
                with self.assertRaises(FileExistsError):
                    stage_worker.stage(root)
                self.assertEqual(snapshot(root), before)
                self.assertEqual(output.is_symlink(), kind == "dangling symlink")

    def test_command(self):
        root, run = self.command_fixture()
        shown = run("--help")
        self.assertEqual(shown.returncode, 0, shown.stderr)
        for text in ("readings-worker/", "--render", "paid worker", "starts polling", "separate approval"):
            self.assertIn(text, shown.stdout)
        self.assertNotEqual(run("elsewhere").returncode, 0)
        self.assertFalse((root / "readings-worker").exists())

        staged = run()
        self.assertEqual(staged.returncode, 0, staged.stderr)
        self.assert_staged(root)

        repeated = run()
        self.assertNotEqual(repeated.returncode, 0)
        self.assertIn("left in place", repeated.stderr)
        self.assert_staged(root)

    def test_render_command(self):
        root, run = self.command_fixture()
        before = snapshot(root)
        staged = run("--render")
        self.assertEqual(staged.returncode, 0, staged.stderr)
        self.assert_staged(root, RENDER_EXPECTED)
        after = snapshot(root)
        self.assertEqual({name: after[name] for name in before}, before)

        # Neither layout may replace the other.
        for args in (("--render",), ()):
            with self.subTest(args):
                repeated = run(*args)
                self.assertNotEqual(repeated.returncode, 0)
                self.assertIn("left in place", repeated.stderr)
                self.assertEqual(snapshot(root), after)

    def test_invalid_arguments_write_nothing(self):
        root, run = self.command_fixture()
        before = snapshot(root)
        for args in (
            ("--rend",), ("--render=true",), ("--Render",), ("",),
            ("--render", "--render"), ("--render", "elsewhere"),
            ("--render", "--help"), ("--unknown", "--render"),
        ):
            with self.subTest(args):
                refused = run(*args)
                self.assertNotEqual(refused.returncode, 0)
                self.assertIn("See --help.", refused.stderr)
                self.assertFalse((root / "readings-worker").exists())
                self.assertEqual(snapshot(root), before)

    def test_render_refuses_missing_or_symlinked_blueprint(self):
        for problem in ("missing", "symlink"):
            with self.subTest(problem):
                root = self.fixture()
                source = root / RENDER_SOURCE
                real = source.rename(root / "real")
                if problem == "symlink":
                    source.symlink_to(real)
                with self.assertRaisesRegex(ValueError, problem):
                    stage_worker.stage(root, render=True)
                self.assertFalse((root / "readings-worker").exists())
                stage_worker.stage(root)  # Railway staging does not need it.
                self.assert_staged(root)

    def test_blueprint_is_exact_and_has_no_values(self):
        text = Path(stage_worker.__file__).with_name("render-worker.yaml").read_bytes().decode()
        lines = text.splitlines(keepends=True)
        self.assertEqual("".join(line for line in lines if not line.startswith("#")), RENDER_CONFIG)
        comments = "".join(line for line in lines if line.startswith("#"))
        for phrase in ("paid worker", "starts polling", "separate approval"):
            self.assertIn(phrase, comments)
        for secret in ("://", "password", "REPORT_DSN="):
            self.assertNotIn(secret, comments)


if __name__ == "__main__":
    unittest.main()
