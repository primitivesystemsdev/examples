"""Run in the November test environment with python -EsB test_november_mount.py."""
import hashlib
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from uuid import UUID

from openpyxl import Workbook

from november_xlsx import Approval, FILTERED, checked_november_sales


class MountTest(unittest.TestCase):
    def test_matching_digest_and_row_count_are_not_enough(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            file = root / FILTERED
            for changed in (False, True):
                book = Workbook(write_only=True)
                sheet = book.create_sheet("Sales")
                sheet.append(("account", "month", "row", "total_cents"))
                for i in range(100_000):
                    cents = 17 * i % 997
                    if cents >= 900:
                        sheet.append(("alice", "2026-11", i, cents + int(changed and i == 53)))
                book.save(file)
                original = file.read_bytes()
                digest = hashlib.sha256(original).hexdigest()
                grant = Approval(UUID(int=1), 1_900_000_000, digest)

                def mount():
                    return checked_november_sales(root, lambda: None, grant, python=sys.executable)

                if changed:
                    with self.assertRaises(RuntimeError):
                        mount()
                else:
                    self.assertEqual(len(mount().routes), 2)
                self.assertEqual(file.read_bytes(), original)


if __name__ == "__main__":
    unittest.main()
