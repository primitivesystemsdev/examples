"""Run this demo from python/ with python -m django_csv_import.try_local."""

import getpass
import mimetypes
import os
from pathlib import Path
import secrets
import sys
import warnings

import django
from django.conf import settings
from django.core.management import call_command

HERE = Path(__file__).resolve().parent
STATE = HERE.parent.parent / ".invoice-demo"
DATABASE = STATE / "demo.sqlite3"
urlpatterns = []


def run():
    args = sys.argv[1:]
    if args not in (["setup"], ["runserver"], ["import_invoice_csv"],
                    ["password", "north"], ["password", "south"]):
        raise SystemExit("Choose setup, runserver, import_invoice_csv or password north|south.")
    os.umask(0o077)
    if args == ["setup"]:
        try:
            STATE.mkdir(mode=0o700)
        except FileExistsError:
            raise SystemExit("Keep the existing .invoice-demo. Run the server or use a fresh copy.")
        (STATE / ".gitignore").write_text("*\n")
    elif STATE.is_symlink() or DATABASE.is_symlink() or not DATABASE.is_file():
        raise SystemExit("Use the original demo folder. For a fresh copy, run setup first.")

    settings.configure(
        SECRET_KEY=secrets.token_hex(32),
        DEBUG=True,
        ALLOWED_HOSTS=["127.0.0.1"],
        ROOT_URLCONF=__name__,
        INSTALLED_APPS=[
            "django.contrib.auth", "django.contrib.contenttypes", "django.contrib.sessions",
            "django.contrib.staticfiles", "django_csv_import",
        ],
        DATABASES={"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": DATABASE}},
        MIDDLEWARE=[
            "django.contrib.sessions.middleware.SessionMiddleware",
            "django.middleware.csrf.CsrfViewMiddleware",
            "django.contrib.auth.middleware.AuthenticationMiddleware",
        ],
        TEMPLATES=[{
            "BACKEND": "django.template.backends.django.DjangoTemplates",
            "DIRS": [HERE], "APP_DIRS": True,
            "OPTIONS": {"context_processors": ["django_csv_import.try_local.demo_context"]},
        }],
        STATIC_URL="/static/",
        SESSION_COOKIE_NAME="invoice_demo_session",
        CSRF_COOKIE_NAME="invoice_demo_csrf",
        USE_I18N=False,
        USE_TZ=True,
        DEFAULT_AUTO_FIELD="django.db.models.BigAutoField",
    )
    django.setup()

    if args == ["setup"]:
        from django.contrib.auth.models import User

        call_command("migrate", run_syncdb=True, interactive=False, verbosity=0)
        for username in ("north", "south"):
            User.objects.create_user(username)
        args = ["password", "north"]

    if args[0] == "password":
        warnings.simplefilter("error", getpass.GetPassWarning)
        call_command("changepassword", args[1])
    elif args == ["import_invoice_csv"]:
        call_command("import_invoice_csv")
    else:
        from django.contrib.auth.views import LoginView
        from django.urls import include, path

        class DemoLogin(LoginView):
            template_name = "login.html"

            def get_success_url(self):
                return "/imports/"

        urlpatterns.extend([
            path("", DemoLogin.as_view()),
            path("imports/", include("django_csv_import.urls")),
        ])
        mimetypes.add_type("text/javascript", ".mjs")
        call_command("runserver", "127.0.0.1:8000", use_reloader=False, skip_checks=False)


if __name__ == "__main__":
    run()
