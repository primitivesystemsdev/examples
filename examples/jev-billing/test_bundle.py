"""Run with python3 -IBS examples/jev-billing/test_bundle.py."""

import hashlib
from pathlib import Path
import runpy
import tempfile
import unittest
from unittest.mock import patch
from zipfile import ZipFile


kit = runpy.run_path(str(Path(__file__).with_name('bundle.py')))


class OfflineKit(unittest.TestCase):
    def test_reproducible_private_kit(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / 'billing kit'
            kit['write'](output)
            archive = output / kit['NAME']
            original = archive.read_bytes()
            self.assertEqual(original, kit['build'](kit['ROOT']))
            expected = hashlib.sha256(original).hexdigest()
            self.assertEqual((output / 'SHA256SUMS').read_text(), f'{expected}  {archive.name}\n')
            with ZipFile(archive) as bundle:
                self.assertIsNone(bundle.testzip())
                self.assertEqual(len(bundle.infolist()), 15)
                for item in bundle.infolist():
                    self.assertEqual(item.external_attr >> 16, 0o100600)
                    self.assertTrue(item.filename.startswith('jev-billing/'))
                self.assertIn(b'jev-recipes contributors', bundle.read('jev-billing/JEV-LICENSE'))
                self.assertIn(b'Hand-authored fixture', bundle.read('jev-billing/decision.json'))
            with self.assertRaises(FileExistsError):
                kit['write'](output)
            self.assertEqual(archive.read_bytes(), original)

    def test_changed_fixture_stops_the_build(self):
        original = Path.read_bytes

        def changed(path):
            data = original(path)
            return data + b'\n' if path.name == 'invoice.json' else data

        with patch.object(Path, 'read_bytes', changed):
            with self.assertRaisesRegex(ValueError, 'inputs changed'):
                kit['build'](kit['ROOT'])


if __name__ == '__main__':
    unittest.main()
