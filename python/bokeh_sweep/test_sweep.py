"""Standard-library checks. All jobs go to temporary local queues."""

import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from sweep import DRIVES, OWNER, Conflict, Jobs, init_queue, inspect_sweep, requests, save, work


class SweepTests(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / "trial.sqlite"
        self.jobs = Jobs(self.path)
        init_queue(self.path)

    def test_init_preserves_existing_queue_and_orphaned_files(self):
        with self.assertRaises(FileExistsError):
            init_queue(self.path)
        for suffix in ("-journal", "-wal", "-shm"):
            with self.subTest(suffix=suffix):
                target = self.path.with_name("new" + suffix + ".sqlite")
                sidecar = target.with_name(target.name + suffix)
                sidecar.write_bytes(b"keep")
                with self.assertRaisesRegex(FileExistsError, "original queue"):
                    init_queue(target)
                self.assertFalse(target.exists())
                self.assertEqual(sidecar.read_bytes(), b"keep")

    def test_init_stops_at_a_dangling_sidecar_link(self):
        target = self.path.with_name("new.sqlite")
        link = target.with_name(target.name + "-wal")
        link.symlink_to("missing")
        with self.assertRaisesRegex(FileExistsError, "original queue"):
            init_queue(target)
        self.assertFalse(target.exists())
        self.assertTrue(link.is_symlink())

    def test_reopen_after_one_then_finish(self):
        save(self.jobs, "0.20")
        self.assertEqual(work(Jobs(self.path), "0.20", once=True), 1)
        missing, pending, points = inspect_sweep(Jobs(self.path), "0.20")
        self.assertEqual((len(missing), len(pending)), (0, 20))
        # Without forcing, a mass initially at rest at x=1 stays there.
        self.assertEqual(points, {"amplitude": [0.0] * 24, "position": [1.0] * 24})
        save(Jobs(self.path), "0.20")
        self.assertEqual(work(Jobs(self.path), "0.20"), 20)
        self.assertEqual(work(Jobs(self.path), "0.20"), 0)
        missing, pending, points = inspect_sweep(Jobs(self.path), "0.20")
        self.assertFalse(missing or pending)
        self.assertEqual(len(points["position"]), 504)
        self.assertEqual(points["amplitude"][-24:], [0.4] * 24)
        self.assertGreater(points["position"][24], 1)
        self.assertEqual(len(inspect_sweep(self.jobs, "0.30")[0]), len(DRIVES))

    def test_partial_save_requires_explicit_completion(self):
        key, batch = next(requests("0.30"))
        self.jobs.submit(OWNER, key, batch)
        with self.assertRaises(ValueError):
            work(self.jobs, "0.30")
        self.assertEqual(len(inspect_sweep(self.jobs, "0.30")[0]), 20)
        save(self.jobs, "0.30")
        self.assertEqual(len(inspect_sweep(self.jobs, "0.30")[1]), 21)

    def test_wrong_input_blocks_whole_sweep_before_work(self):
        items = list(requests("0.20"))
        key, batch = items[-1]
        self.jobs.submit(OWNER, key, {**batch, "drive": 99})
        with self.assertRaises(Conflict):
            save(self.jobs, "0.20")
        self.assertIsNone(self.jobs.read(OWNER, items[0][0]))
        for key, batch in items[:-1]:
            self.jobs.submit(OWNER, key, batch)
        with self.assertRaises(Conflict):
            work(self.jobs, "0.20")
        self.assertEqual(self.jobs.read(OWNER, items[0][0])["state"], "pending")

    def test_different_revision_is_never_plotted(self):
        save(self.jobs, "0.20")
        other = Jobs(self.path)
        other.revision = "different"
        with self.assertRaises(Conflict):
            inspect_sweep(other, "0.20")
