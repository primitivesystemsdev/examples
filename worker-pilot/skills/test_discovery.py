"""Run with python3 -ISB worker-pilot/skills/test_discovery.py."""
from hashlib import sha256
import json
from pathlib import Path
from runpy import run_path
from tempfile import TemporaryDirectory
import unittest
from urllib.parse import urljoin


build = run_path(str(Path(__file__).with_name("discovery.py")))["build"]
INDEX = ".well-known/agent-skills/index.json"


class CatalogTest(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.site = Path(temp.name) / "examples"

    def test_both_urls_use_the_same_downloads(self):
        build(self.site, site=True)
        project = self.site / INDEX
        picker = self.site / "skills" / INDEX
        self.assertEqual(list(project.parent.iterdir()), [project])
        self.assertEqual(len(list(picker.parent.glob("*.zip"))), 8)
        root = json.loads(project.read_bytes())
        child = json.loads(picker.read_bytes())
        self.assertEqual(len(root["skills"]), 8)
        names = [skill["name"] for skill in root["skills"]]
        self.assertIn("first-typescript-worker", names)
        self.assertIn("first-python-worker", names)
        base = "https://example.org/examples/"
        for a, b in zip(root["skills"], child["skills"], strict=True):
            entry = a.pop("url")
            url = b.pop("url")
            self.assertEqual(urljoin(base + INDEX, entry), urljoin(base + "skills/" + INDEX, url))
            archive = picker.parent / url
            self.assertEqual(archive.parent, picker.parent)
            self.assertEqual(a["digest"], "sha256:" + sha256(archive.read_bytes()).hexdigest())
        self.assertEqual(root, child)
        single = self.site / "standalone"
        build(single)
        self.assertEqual((single / INDEX).read_bytes(), picker.read_bytes())

    def test_repository_catalog_links_the_generated_archives(self):
        build(self.site, site=True)
        expected = json.loads((self.site / INDEX).read_bytes())
        for entry in expected["skills"]:
            entry["url"] = urljoin("https://primitivesystemsdev.github.io/examples/" + INDEX, entry["url"])
        checkout = Path(__file__).resolve().parents[2]
        self.assertEqual(json.loads((checkout / INDEX).read_bytes()), expected)

    def test_existing_project_catalog_stops_before_picker_write(self):
        current = self.site / INDEX
        current.parent.mkdir(parents=True)
        current.write_text("previous")
        with self.assertRaises(FileExistsError):
            build(self.site, site=True)
        self.assertEqual(current.read_text(), "previous")
        self.assertFalse((self.site / "skills").exists())

    def test_linked_picker_stops_before_writing_either_catalog(self):
        self.site.mkdir()
        (self.site / "skills").symlink_to(self.site.parent, target_is_directory=True)
        with self.assertRaises(ValueError):
            build(self.site, site=True)
        self.assertFalse((self.site / INDEX).exists())
        self.assertFalse((self.site.parent / INDEX).exists())


if __name__ == "__main__":
    unittest.main()
