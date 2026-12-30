"""Run python -B -m django_csv_import.check without using an existing Django project."""

from .demo import configure

if __name__ == "__main__":
    configure(":memory:")
    from django.conf import settings
    from django.core.management import call_command

    settings.ROOT_URLCONF = "django_csv_import.urls"
    call_command("test", "django_csv_import", interactive=False)
