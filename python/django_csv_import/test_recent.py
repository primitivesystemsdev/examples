"""Find a forgotten request ID without exposing or changing anyone's import."""

import re
from hashlib import sha256

from django.contrib.auth.models import User
from django.db import DatabaseError, connection
from django.test import TestCase, override_settings
from django.test.utils import CaptureQueriesContext
from django.urls import include, path

from .jobs import PREVIEW_REVISION, REVISION
from .models import InvoiceLine, Upload

urlpatterns = [path("imports/", include("django_csv_import.urls"))]
DIRECT = "/imports/"
PREVIEW = "/imports/preview/"
PAYLOAD = b"private-payload"
DIGEST = sha256(PAYLOAD).hexdigest()


@override_settings(
    ROOT_URLCONF=__name__,
    SESSION_ENGINE="django.contrib.sessions.backends.signed_cookies",
    MIDDLEWARE=[
        "django.contrib.sessions.middleware.SessionMiddleware",
        "django.middleware.csrf.CsrfViewMiddleware",
        "django.contrib.auth.middleware.AuthenticationMiddleware",
    ],
    STATIC_URL="/static/",
    TEMPLATES=[{"BACKEND": "django.template.backends.django.DjangoTemplates", "APP_DIRS": True}],
)
class RecentImportTests(TestCase):
    def setUp(self):
        self.north = User.objects.create_user(username="north")
        self.south = User.objects.create_user(username="south")
        self.client.force_login(self.north)

    def save(self, request_id, state="pending", revision=REVISION, owner=None):
        return Upload.objects.create(
            owner=owner or self.north, request_id=request_id, state=state, revision=revision,
            payload=PAYLOAD, digest=DIGEST, rows=2, summary={"private-summary": 2},
        )

    def recent(self, url):
        page = self.client.get(url)
        self.assertContains(page, "Recent imports")
        self.assertIn("no-store", page["Cache-Control"])
        for private in ("private-payload", "private-summary", DIGEST):
            self.assertNotContains(page, private)
        return re.findall(r"<strong>([^<]+)</strong>\s*<code>([^<]+)</code>", page.content.decode())

    def test_accounts_sharing_a_browser_see_only_their_own_ids(self):
        for url, revision, state in ((DIRECT, REVISION, "pending"),
                                     (PREVIEW, PREVIEW_REVISION, "preparing")):
            with self.subTest(url=url):
                mode = "direct" if url == DIRECT else "preview"
                self.save(f"north-{mode}", state, revision)
                self.save(f"south-{mode}", "rejected", revision, self.south)
                self.client.force_login(self.north)
                self.assertEqual(self.recent(url), [("Pending", f"north-{mode}")])
                self.client.logout()
                denied = self.client.get(url)
                self.assertEqual((denied.status_code, denied.json()), (404, {}))
                self.assertIn("no-store", denied["Cache-Control"].split(", "))
                self.client.force_login(self.south)
                self.assertEqual(self.recent(url), [("Rejected", f"south-{mode}")])

    def test_each_page_lists_its_own_mode_in_its_own_words(self):
        for state in ("pending", "ready", "rejected", "writing"):
            self.save(f"direct-{state}", state)
        for state in ("preparing", "previewed", "ready", "rejected", "writing"):
            self.save(f"preview-{state}", state, PREVIEW_REVISION)
        self.assertEqual(self.recent(DIRECT), [
            ("Unknown state", "direct-writing"), ("Rejected", "direct-rejected"),
            ("Ready", "direct-ready"), ("Pending", "direct-pending"),
        ])
        self.assertEqual(self.recent(PREVIEW), [
            ("Unknown state", "preview-writing"), ("Rejected", "preview-rejected"),
            ("Ready", "preview-ready"), ("Previewed", "preview-previewed"),
            ("Pending", "preview-preparing"),
        ])

    def test_newest_five_come_from_the_exact_revision(self):
        for url, revision, state in ((DIRECT, REVISION, "pending"),
                                     (PREVIEW, PREVIEW_REVISION, "preparing")):
            with self.subTest(url=url):
                for number in range(6):
                    self.save(f"{state}-{number}", state, revision)
                self.save(f"{state}-old", state, revision[:-1])
                self.assertEqual(self.recent(url), [
                    ("Pending", f"{state}-{number}") for number in (5, 4, 3, 2, 1)
                ])

    def test_listing_and_checking_by_id_only_read(self):
        self.save("direct-1")
        self.save("preview-1", "previewed", PREVIEW_REVISION)
        before = list(Upload.objects.order_by("pk").values())
        for url, address, request_id, state in (
            (DIRECT, "/imports/REQUEST-ID", "direct-1", "pending"),
            (PREVIEW, "/imports/REQUEST-ID/preview", "preview-1", "previewed"),
        ):
            with self.subTest(url=url):
                with CaptureQueriesContext(connection) as queries:
                    page = self.client.get(url)
                self.assertContains(page, f'name="recent-id" value="{request_id}"')
                self.assertContains(page, 'id="original-csv"')
                self.assertNotContains(page, 'checked="checked"')
                statements = [query["sql"] for query in queries]
                self.assertTrue(all(sql.startswith("SELECT") for sql in statements))
                uploads = [sql for sql in statements if Upload._meta.db_table in sql]
                self.assertEqual(len(uploads), 1)
                for field in ("payload", "summary", "digest"):
                    self.assertNotIn(connection.ops.quote_name(field), uploads[0])
                receipt = self.client.get(address.replace("REQUEST-ID", request_id))
                self.assertEqual((receipt.status_code, receipt.json()["state"]), (200, state))
        self.assertEqual(list(Upload.objects.order_by("pk").values()), before)
        self.assertFalse(InvoiceLine.objects.exists())

    def test_empty_and_unavailable_lists_are_different(self):
        def fail(execute, sql, params, many, context):
            if Upload._meta.db_table in sql:
                raise DatabaseError("private-error")
            return execute(sql, params, many, context)

        for url, empty in ((DIRECT, "No recent direct imports found"),
                           (PREVIEW, "No recent previews found")):
            with self.subTest(url=url):
                self.assertEqual(self.recent(url), [])
                self.assertContains(self.client.get(url), empty)
                with connection.execute_wrapper(fail):
                    with self.assertLogs("django_csv_import.views", "ERROR"):
                        page = self.client.get(url)
                self.assertContains(page, "Recent imports are unavailable.")
                self.assertContains(page, 'id="check"')
                self.assertIn("no-store", page["Cache-Control"])
                self.assertNotContains(page, empty)
                self.assertNotContains(page, "private-error")
