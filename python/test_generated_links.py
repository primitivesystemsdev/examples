"""Check the short, inline links in the generated FastAPI router's README."""

import re
import unittest
from pathlib import Path
from unittest.mock import patch

from first_worker import scaffold


def bad_links(text, names):
    links = re.findall(r"\[[^\[\]]+\]\(([^()\s]+)\)", text)
    if text.count("](") != len(links):
        raise AssertionError("README.md has inline link syntax this test cannot check.")
    headings = re.findall(r"^#+ (.+)$", text, re.MULTILINE)
    anchors = {"#" + re.sub(r"[^\w -]", "", h.lower()).replace(" ", "-") for h in headings}
    # The package is flat, so a local link must exactly name a generated file.
    return [link for link in links
            if not link.startswith("https://") and link not in anchors and link not in names]


class GeneratedLinksTest(unittest.TestCase):
    def test_generated_readme(self):
        root = Path(__file__).resolve().parent
        with patch.object(scaffold, "distribution") as lookup:
            package = lookup.return_value
            package.locate_file.side_effect = root.joinpath
            package.read_text.return_value = (root / "LICENSE").read_text(encoding="utf-8")
            files = scaffold.app_files()
        self.assertEqual(bad_links(files["README.md"].decode(), set(files)), [])

    def test_only_links_that_travel_with_the_package(self):
        outside = "../../postgres_reports/README.md"
        text = (f"# A heading\n[Two workers]({outside}) [Jobs](jobs.py) [Gone](missing.py)\n"
                "[a](https://example.com/x.md#gone) [b](#a-heading) [c](#gone)\n")
        self.assertEqual(bad_links(text, {"jobs.py"}), [outside, "missing.py", "#gone"])
