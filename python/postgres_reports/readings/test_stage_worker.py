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
UNLISTED = (
    "postgres_reports/worker.py",
    "postgres_reports/readings/routes.py",
    "postgres_reports/readings/railway/notes.txt",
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

    def assert_staged(self, root):
        expected = {target: (root / source).read_bytes() for target, source in EXPECTED.items()}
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
        root = self.fixture()
        script = root / "postgres_reports/readings/stage_worker.py"
        script.write_bytes(Path(stage_worker.__file__).read_bytes())

        def run(*args):
            return subprocess.run(
                [sys.executable, "-EBS", "-m", "postgres_reports.readings.stage_worker", *args],
                cwd=root, capture_output=True, text=True, timeout=30,
            )

        shown = run("--help")
        self.assertEqual(shown.returncode, 0, shown.stderr)
        self.assertIn("readings-worker/", shown.stdout)
        self.assertNotEqual(run("elsewhere").returncode, 0)
        self.assertFalse((root / "readings-worker").exists())

        staged = run()
        self.assertEqual(staged.returncode, 0, staged.stderr)
        self.assert_staged(root)

        repeated = run()
        self.assertNotEqual(repeated.returncode, 0)
        self.assertIn("left in place", repeated.stderr)
        self.assert_staged(root)


if __name__ == "__main__":
    unittest.main()
