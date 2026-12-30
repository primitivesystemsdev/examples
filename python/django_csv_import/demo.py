"""Run python -B -m django_csv_import.demo from python/. No server or project needed."""

import json
import os
import secrets
import sys
from hashlib import sha256
from io import StringIO
from multiprocessing import get_context
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import django
from django.conf import settings
from django.db import connections

KEY = "daily-1"
URL = f"/imports/{KEY}"
SAMPLE = (
    b"reference,invoice,cents,target\n"
    b"march,A,50,125\napril,B,60,120\nmarch,C,75,125\n"
    b"april,D,60,120\nmarch,E,100,125\n"
)


def configure(database):
    settings.configure(
        SECRET_KEY=secrets.token_hex(32),
        USE_TZ=True,
        USE_I18N=False,
        ALLOWED_HOSTS=["testserver"],
        DEFAULT_AUTO_FIELD="django.db.models.BigAutoField",
        INSTALLED_APPS=["django.contrib.auth", "django.contrib.contenttypes", "django_csv_import"],
        DATABASES={"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": database}},
    )
    django.setup()


def require(ok, message):
    if not ok:
        raise SystemExit(message)


def child(database, interrupt):
    configure(database)
    from . import jobs
    from .models import InvoiceLine

    if interrupt:
        insert = jobs.insert_rows

        def stop_before_commit(*args, **kwargs):
            insert(*args, **kwargs)
            require(InvoiceLine.objects.count() == 5, "Expected five uncommitted lines.")
            os._exit(73)  # Deliberately bypass Django's normal cleanup in this child only.

        with patch("django_csv_import.jobs.insert_rows", stop_before_commit):
            jobs.work_one()
        raise SystemExit("Worker missed the interruption point.")

    from django.core.management import call_command

    state = call_command("import_invoice_csv", stdout=StringIO())
    require(state == "ready", "Worker did not finish the saved import.")
    connections.close_all()


def run_worker(database, *, interrupt):
    connections.close_all()
    process = get_context("spawn").Process(target=child, args=(database, interrupt))
    process.start()
    try:
        process.join(25)
        require(process.exitcode is not None, "Demo worker timed out.")
        require(process.exitcode == (73 if interrupt else 0), "Unexpected worker exit.")
    finally:
        if process.is_alive():
            process.kill()
            process.join(5)
        if not process.is_alive():
            process.close()


def exercise(database):
    from django.contrib.auth import get_user_model
    from django.core.management import call_command
    from django.middleware.csrf import get_token
    from django.test import RequestFactory

    from .jobs import work_one
    from .models import InvoiceLine, Upload
    from .views import upload

    call_command("migrate", run_syncdb=True, interactive=False, verbosity=0)
    users = get_user_model().objects
    north = users.create_user(username="north")
    south = users.create_user(username="south")

    # Simulate an authenticated form page and submit the original bytes just once.
    client = RequestFactory()
    page = client.get(URL)
    token = get_token(page)
    client.cookies[settings.CSRF_COOKIE_NAME] = page.META["CSRF_COOKIE"]
    request = client.post(URL, data=SAMPLE, content_type="text/csv", HTTP_X_CSRFTOKEN=token)
    request.user = north
    require(upload(request, KEY).status_code == 202, "Expected a pending upload.")
    print("North saved once. Discarded the response body.")

    def read(user):
        check = RequestFactory().get(URL)
        check.user = user
        return upload(check, KEY)

    def reopen(state, rows):
        connections.close_all()
        require(read(south).status_code == 404, "South should see no upload.")
        response = read(north)
        require(response.status_code == 200, "North could not reopen the original request.")
        saved = json.loads(response.content)
        require(saved["digest"] == sha256(SAMPLE).hexdigest(), "Expected the same CSV.")
        require(saved["state"] == state, "Unexpected receipt state.")
        require(Upload.objects.count() == 1, "Expected one saved upload.")
        require(InvoiceLine.objects.count() == rows, "Unexpected number of committed lines.")
        return saved

    reopen("pending", 0)
    print("A fresh client found the pending request. South received 404.")
    run_worker(database, interrupt=True)
    reopen("pending", 0)
    print("Worker stopped after inserting 5 rows. Still pending with 0 committed rows.")

    run_worker(database, interrupt=False)
    saved = reopen("ready", 5)
    require(saved["rows"] == 5, "Expected five rows in the receipt.")
    require(saved["summary"] == {"march": 2, "april": 2}, "Unexpected invoice match.")
    require(work_one() == "idle", "Unexpected extra work.")
    print("North ready with 5 rows. March and April each need 2 invoices. South received 404.")
    print("Worker idle. No second upload.")


if __name__ == "__main__":
    if len(sys.argv) != 1:
        raise SystemExit("The demo accepts no arguments and always creates a private database.")
    with TemporaryDirectory(prefix="django-import-") as folder:
        database = Path(folder) / "demo.sqlite3"
        configure(database)
        try:
            exercise(database)
        finally:
            connections.close_all()
