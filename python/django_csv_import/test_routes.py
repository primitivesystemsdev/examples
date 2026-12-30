"""Exercise the actual URL, session, CSRF check and management command together."""

from hashlib import sha256
from io import BytesIO, StringIO

from django.conf import settings
from django.contrib.auth.models import User
from django.core.management import call_command
from django.middleware.csrf import get_token
from django.test import Client, RequestFactory, TransactionTestCase, override_settings
from django.urls import include, path

from .load_rows import insert_rows
from .models import InvoiceLine, Upload

urlpatterns = [path("imports/", include("django_csv_import.urls"))]


@override_settings(
    ROOT_URLCONF=__name__,
    SESSION_ENGINE="django.contrib.sessions.backends.signed_cookies",
    MIDDLEWARE=[
        "django.contrib.sessions.middleware.SessionMiddleware",
        "django.middleware.csrf.CsrfViewMiddleware",
        "django.contrib.auth.middleware.AuthenticationMiddleware",
    ],
)
class RouteTests(TransactionTestCase):
    url = "/imports/daily-1"

    def setUp(self):
        self.client = Client(enforce_csrf_checks=True)
        self.client.force_login(User.objects.create_user(username="north"))
        page = RequestFactory().get("/")
        self.token = get_token(page)
        self.client.cookies[settings.CSRF_COOKIE_NAME] = page.META["CSRF_COOKIE"]

    def post(self, data, **extra):
        return self.client.post(
            self.url, data=data, content_type="text/csv", HTTP_X_CSRFTOKEN=self.token, **extra,
        )

    def test_reopen_500_lines_after_the_request(self):
        body = b"reference,invoice,cents,target\n" + b"".join(
            f"r{i % 5},i{i},10,1000\n".encode() for i in range(500)
        )
        self.assertEqual(Client().get(self.url).status_code, 404)
        self.assertEqual(self.client.post(self.url, body, content_type="text/csv").status_code, 403)
        self.assertEqual(self.post(body).status_code, 202)
        self.assertEqual(call_command("import_invoice_csv", stdout=StringIO()), "ready")
        result = self.client.get(self.url)
        self.assertEqual(result["Cache-Control"], "no-store")
        self.assertEqual(result.json(), {
            "state": "ready", "rows": 500, "digest": sha256(body).hexdigest(),
            "summary": {f"r{i}": 100 for i in range(5)},
        })
        self.assertEqual(self.post(body).status_code, 200)
        self.assertEqual(self.post(body + b"\n").status_code, 409)
        self.assertEqual(call_command("import_invoice_csv", stdout=StringIO()), "idle")
        self.assertEqual(InvoiceLine.objects.count(), 500)

    def test_incomplete_and_oversize_bodies_are_not_saved(self):
        # A short WSGI stream can end before the advertised body length.
        short = {"wsgi.input": BytesIO(b"partial"), "CONTENT_LENGTH": "42"}
        self.assertEqual(self.post(b"partial", **short).status_code, 400)
        self.assertEqual(self.post(b"x" * 65_537).status_code, 413)
        self.assertFalse(Upload.objects.exists())

    def test_do_not_bulk_insert_in_autocommit(self):
        with self.assertRaisesMessage(RuntimeError, "receipt transaction"):
            insert_rows(None, [])
