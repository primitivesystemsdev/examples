import json
import subprocess
import sys
from hashlib import sha256
from pathlib import Path

from django.conf import settings
from django.contrib.auth.models import User
from django.middleware.csrf import get_token
from django.test import RequestFactory, SimpleTestCase, TestCase

from .jobs import work_one
from .models import InvoiceLine, Upload
from .views import upload

CSV = (b"reference,invoice,cents,target\n"
       b"pair,private_a,50,100\nodd,private_b,50,75\npair,private_c,50,100\n")


class ImportTests(TestCase):
    def setUp(self):
        self.factory = RequestFactory()
        self.north = User.objects.create_user(username="north")
        self.south = User.objects.create_user(username="south")

    def call(self, owner, data=None, *, key="daily-1", csrf=True):
        path = f"/imports/{key}"
        if data is None:
            request = self.factory.get(path)
        else:
            request = self.factory.post(path, data=data, content_type="text/csv")
            if csrf:
                request.META[settings.CSRF_HEADER_NAME] = get_token(request)
                request.COOKIES[settings.CSRF_COOKIE_NAME] = request.META["CSRF_COOKIE"]
        request.user = owner
        return upload(request, key)

    def test_invalid_requests_save_nothing(self):
        self.assertEqual(self.call(self.north, CSV, csrf=False).status_code, 403)
        self.assertEqual(self.call(self.north, CSV, key="bad key").status_code, 404)
        self.assertFalse(Upload.objects.exists())

    def test_recover_pending_then_read_original_totals(self):
        self.assertEqual(self.call(self.north, CSV).status_code, 202)
        pending = self.call(self.north)
        self.assertEqual(pending.status_code, 200)
        self.assertEqual(json.loads(pending.content)["state"], "pending")
        self.assertEqual(json.loads(pending.content)["digest"], sha256(CSV).hexdigest())
        self.assertEqual(self.call(self.north, CSV).status_code, 202)
        conflict = self.call(self.north, CSV.replace(b"50", b"51"))
        self.assertEqual(conflict.status_code, 409)
        self.assertNotIn(b"private_", conflict.content)
        self.assertEqual(Upload.objects.count(), 1)
        self.assertEqual(work_one(), "ready")
        self.assertEqual(work_one(), "idle")
        response = self.call(self.north)
        self.assertEqual(response.status_code, 200)
        receipt = json.loads(response.content)
        self.assertEqual(receipt["state"], "ready")
        self.assertEqual(receipt["digest"], sha256(CSV).hexdigest())
        self.assertEqual(receipt["rows"], 3)
        self.assertEqual(receipt["summary"], {"pair": 2, "odd": None})
        self.assertEqual(InvoiceLine.objects.count(), 3)

    def test_same_id_belongs_to_each_owner(self):
        self.assertEqual(self.call(self.north, CSV).status_code, 202)
        self.assertEqual(work_one(), "ready")
        self.assertEqual(self.call(self.south).status_code, 404)
        self.assertEqual(self.call(self.south, CSV.replace(b"odd", b"other")).status_code, 202)
        self.assertEqual(work_one(), "ready")
        self.assertIn("other", json.loads(self.call(self.south).content)["summary"])
        self.assertIn("odd", json.loads(self.call(self.north).content)["summary"])

    def test_access_revoked_before_pickup(self):
        self.assertEqual(self.call(self.north, CSV).status_code, 202)
        self.north.is_active = False
        self.north.save(update_fields=["is_active"])
        self.assertEqual(self.call(self.north).status_code, 404)
        self.assertEqual(work_one(), "rejected")
        self.assertEqual(Upload.objects.get().state, "rejected")
        self.assertFalse(InvoiceLine.objects.exists())

    def test_invalid_last_row_rejects_whole_upload(self):
        bad = CSV + b"new,private_a,1,1\n"
        self.assertEqual(self.call(self.north, bad).status_code, 202)
        self.assertEqual(work_one(), "rejected")
        self.assertFalse(InvoiceLine.objects.exists())
        response = self.call(self.north)
        self.assertEqual(response.status_code, 200)
        self.assertNotIn(b"private_", response.content)
        receipt = json.loads(response.content)
        self.assertEqual(receipt["state"], "rejected")
        self.assertIn("rows", receipt)
        self.assertIn("summary", receipt)


class DemoTests(SimpleTestCase):
    def demo(self, body):
        return subprocess.run(
            [sys.executable, "-B", "-m", "django_csv_import.demo", "--stdin"],
            cwd=Path(__file__).resolve().parents[1], input=body, capture_output=True, timeout=65,
        )

    def test_restart_preserves_the_original_bytes_and_groups(self):
        body = CSV.replace(b"\n", b"\r\n")
        result = self.demo(body)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn(b"Still pending with 0 committed rows.", result.stdout)
        receipt, = (line for line in result.stdout.splitlines() if line.startswith(b"{"))
        self.assertEqual(json.loads(receipt), {
            "digest": sha256(body).hexdigest(), "state": "ready", "rows": 3,
            "summary": {"pair": 2, "odd": None},
        })
        self.assertIn(b"Worker idle. No second upload.", result.stdout)
        self.assertNotIn(b"private_", result.stdout)

    def test_rejected_input_never_falls_back_to_the_sample(self):
        for body in (b"", CSV + b"pair,private_a,50,100\n", CSV.ljust(65537)):
            with self.subTest(length=len(body)):
                result = self.demo(body)
                self.assertEqual(result.returncode, 1)
                self.assertEqual(result.stdout, b"")
                self.assertIn(b"CSV rejected before starting the demo.", result.stderr)
                self.assertNotIn(b"private_", result.stderr)
                if len(body) > 65536:
                    self.assertIn(b"Expected 1 to 65536 bytes.", result.stderr)
