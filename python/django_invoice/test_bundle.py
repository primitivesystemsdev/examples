"""From python/, run python -EBS -m unittest django_invoice.test_bundle."""

import io
import posixpath
import re
import unittest
import zipfile

from . import bundle


class BundleTest(unittest.TestCase):
    def test_extracted_entry_points(self):
        cases = (
            ({}, "", "django_invoice.check", "django_invoice/README.md"),
            ({"with_request": True}, "", "django_invoice.request_order", "django_invoice/request.md"),
            ({"billing_csv": True}, "django-billing-csv/", "django_billing.demo_csv", "python/django_billing/CSV.md"),
        )
        for mode, prefix, module, guide in cases:
            with self.subTest(mode=mode):
                data = bundle.build(**mode)
                self.assertEqual(data, bundle.build(**mode))
                with zipfile.ZipFile(io.BytesIO(data)) as archive:
                    names = archive.namelist()
                    self.assertEqual(names, sorted(set(names)))
                    intro = archive.read(prefix + "README.md").decode()
                    self.assertIn("python -B -m " + module, intro)
                    self.assertIn(guide, intro)
                    self.assertIn(prefix + guide, names)
                    cwd = prefix + "python/" if prefix else ""
                    self.assertIn(cwd + module.replace(".", "/") + ".py", names)
                    for name in names:
                        if not name.endswith(".md"):
                            continue
                        text = archive.read(name).decode()
                        self.assertNotRegex(text, r"checkout-only|/releases/|curl |uv run|--max-filesize|[0-9a-f]{64}")
                        for link in re.findall(r"\]\(([^)]+)\)", text):
                            if not link.startswith(("https://", "#")):
                                target = posixpath.join(posixpath.dirname(name), link.split("#")[0])
                                self.assertIn(posixpath.normpath(target), names)

    def test_download_boundaries_fail_closed(self):
        for source in bundle.CHECKOUT_SECTIONS:
            with self.subTest(source=source):
                data = (bundle.ROOT / source).read_bytes()
                for marker in (b"<!-- checkout-only -->", b"<!-- /checkout-only -->"):
                    with self.assertRaises(RuntimeError):
                        bundle.local_guide(source, data.replace(marker, b"", 1))
                with self.assertRaises(RuntimeError):
                    bundle.local_guide(source, data + b"\ncurl --max-filesize 42")
                # Updating a published release link must not change the extracted guide.
                self.assertIn(b"/releases/", data)
                self.assertEqual(bundle.local_guide(source, data),
                                 bundle.local_guide(source, data.replace(b"/releases/", b"/releases/new/")))
