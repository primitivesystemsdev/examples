"""Run python -IB examples/django-match/test_preview.py in the Django demo environment."""

import json
from hashlib import sha256
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

HERE = Path(__file__).resolve().parent
PYTHON = HERE.parents[1] / "python"


class PreviewTest(unittest.TestCase):
    def test_only_the_saved_sample_stages_the_three_invoice_payment(self):
        sys.path.insert(0, str(PYTHON))
        from django_csv_import.demo import configure
        configure(":memory:")
        from django.contrib.auth import get_user_model
        from django.core.management import call_command
        from django.test import RequestFactory
        from django_csv_import.jobs import PREVIEW_REVISION, work_one
        from django_csv_import.models import InvoiceLine, Upload
        from django_csv_import.views import upload

        call_command("migrate", run_syncdb=True, verbosity=0, interactive=False)
        user = get_user_model().objects.create_user(username="north")
        raw = (PYTHON / "django_csv_import/static/django_csv_import/invoices.csv").read_bytes()
        Upload.objects.create(owner=user, request_id="daily-1", payload=raw, state="preparing",
                              digest=sha256(raw).hexdigest(), revision=PREVIEW_REVISION)
        request = RequestFactory().get("/imports/daily-1/preview")
        request.user = user
        self.assertEqual(work_one(), "previewed")
        saved = upload(request, "daily-1", preview=True).content

        with TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            source, stage = root / "my receipt.json", root / "stage"

            def run(body):
                source.write_bytes(body)
                return subprocess.run([sys.executable, "-IB", HERE / "stage.py", "--csv-preview",
                                       source, stage], capture_output=True, timeout=15)

            for change in ({"digest": "0" * 64}, {"state": "pending"}, {"review": None},
                           {"summary": {"march": 2, "april": 1}}):
                self.assertNotEqual(run(json.dumps(json.loads(saved) | change).encode()).returncode, 0)
                self.assertFalse(stage.exists())
            result = run(saved)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual((stage / "input.json").read_bytes(), b'{"invoices":[50,75,100],"payment":125}')
            self.assertEqual((stage / "result.json").read_bytes(), b'{"minimumInvoices":2}')
            self.assertEqual(InvoiceLine.objects.count(), 0)
            self.assertEqual(Upload.objects.get().state, "previewed")


if __name__ == "__main__":
    unittest.main()
