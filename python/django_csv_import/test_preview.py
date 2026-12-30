"""The worker may preview a CSV. Only the owner can commit that exact review."""

from hashlib import sha256
from unittest.mock import patch

from django.conf import settings
from django.contrib.auth.models import User
from django.middleware.csrf import get_token
from django.test import Client, RequestFactory, TestCase, override_settings
from django.urls import include, path, resolve

from . import jobs
from .models import InvoiceLine, Upload

urlpatterns = [path("imports/", include("django_csv_import.urls"))]
CSV = b"reference,invoice,cents,target\nmarch,A,50,125\nmarch,B,75,125\n"
URL = "/imports/daily-1"
PREVIEW = URL + "/preview"
CONFIRM = URL + "/confirm"


@override_settings(
    ROOT_URLCONF=__name__,
    SESSION_ENGINE="django.contrib.sessions.backends.signed_cookies",
    MIDDLEWARE=[
        "django.contrib.sessions.middleware.SessionMiddleware",
        "django.middleware.csrf.CsrfViewMiddleware",
        "django.contrib.auth.middleware.AuthenticationMiddleware",
    ],
)
class PreviewTests(TestCase):
    def setUp(self):
        self.client = Client(enforce_csrf_checks=True)
        self.client.force_login(User.objects.create_user(username="north"))
        page = RequestFactory().get("/")
        self.token = get_token(page)
        self.client.cookies[settings.CSRF_COOKIE_NAME] = page.META["CSRF_COOKIE"]

    def post(self, url, data):
        kind = "text/plain" if url == CONFIRM else "text/csv"
        return self.client.post(url, data, content_type=kind, HTTP_X_CSRFTOKEN=self.token)

    def prepare(self):
        self.assertEqual(self.post(PREVIEW, CSV).status_code, 202)
        self.assertEqual(jobs.work_one(), "previewed")
        return self.client.get(PREVIEW).json()["review"]

    def test_reopen_after_each_lost_reply(self):
        self.assertEqual(resolve("/imports/preview/").url_name, "invoice-preview-page")
        self.assertEqual(resolve("/imports/preview").url_name, "invoice-csv")
        self.assertEqual(self.client.post(PREVIEW, CSV, content_type="text/csv").status_code, 403)
        self.post(PREVIEW, CSV)  # Discard the response.
        self.assertEqual(self.client.get(PREVIEW).json(), {
            "state": "pending", "digest": sha256(CSV).hexdigest(),
            "rows": 0, "summary": None, "review": None,
        })
        self.assertEqual(self.post(CONFIRM, "0" * 64).status_code, 409)
        self.assertEqual(self.post(URL, CSV).status_code, 409)
        self.assertEqual(self.post(PREVIEW, CSV.replace(b"A,", b"C,")).status_code, 409)
        self.assertFalse(Upload.objects.filter(state="pending", revision=jobs.REVISION).exists())
        self.assertEqual(jobs.work_one(), "previewed")
        self.assertEqual(jobs.work_one(), "idle")
        receipt = self.client.get(PREVIEW).json()
        review = receipt["review"]
        self.assertRegex(review, r"^[0-9a-f]{64}$")
        self.assertEqual((receipt["rows"], receipt["summary"]), (2, {"march": 2}))
        denied = self.client.post(CONFIRM, review, content_type="text/plain")
        self.assertEqual(denied.status_code, 403)
        self.assertFalse(InvoiceLine.objects.exists())

        stale = Upload.objects.get()
        self.post(CONFIRM, review)  # Also lose the confirmation response.
        ready = {**receipt, "state": "ready"}
        self.assertEqual(self.client.get(PREVIEW).json(), ready)
        self.assertEqual(self.post(CONFIRM, review).json(), ready)
        self.assertEqual(jobs.confirm_preview(stale, review).state, "ready")
        self.assertEqual(InvoiceLine.objects.count(), 2)

    def test_same_key_and_file_under_another_owner_need_their_own_review(self):
        review = self.prepare()
        self.client.force_login(User.objects.create_user(username="south"))
        self.assertEqual(self.client.get(PREVIEW).status_code, 404)
        self.assertEqual(self.post(CONFIRM, review).status_code, 404)
        self.assertNotEqual(self.prepare(), review)
        self.assertEqual(self.post(CONFIRM, review).status_code, 409)
        self.assertFalse(InvoiceLine.objects.exists())

    def test_rejected_upload_cannot_commit(self):
        self.post(PREVIEW, CSV + b"invalid\n")
        self.assertEqual(jobs.work_one(), "rejected")
        self.assertIsNone(self.client.get(PREVIEW).json()["review"])
        self.assertEqual(self.post(CONFIRM, "0" * 64).status_code, 409)
        self.assertEqual(Upload.objects.get().state, "rejected")
        self.assertFalse(InvoiceLine.objects.exists())

    def test_stale_receipt_and_failed_insert_leave_no_lines(self):
        review = self.prepare()
        with patch.object(jobs, "insert_rows", side_effect=RuntimeError("interrupted")):
            with self.assertRaisesMessage(RuntimeError, "interrupted"):
                self.post(CONFIRM, review)
        self.assertEqual(self.client.get(PREVIEW).json()["state"], "previewed")
        other = CSV.replace(b"A,", b"C,")
        Upload.objects.update(payload=other)
        self.assertEqual(self.client.get(PREVIEW).status_code, 409)
        Upload.objects.update(digest=sha256(other).hexdigest())
        self.assertEqual(self.post(CONFIRM, review).status_code, 409)
        Upload.objects.update(payload=CSV, digest=sha256(CSV).hexdigest(), summary={"march": 1})
        self.assertEqual(self.post(CONFIRM, review).status_code, 409)
        Upload.objects.update(summary={"march": 2}, revision=jobs.REVISION)
        self.assertEqual(self.post(CONFIRM, review).status_code, 409)
        self.assertEqual(self.client.get(PREVIEW).status_code, 409)
        self.assertEqual(jobs.work_one(), "idle")
        self.assertFalse(InvoiceLine.objects.exists())
