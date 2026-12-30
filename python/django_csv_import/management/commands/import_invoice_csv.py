"""Run one local pickup, without starting a worker inside the web process."""

from django.core.management.base import BaseCommand

from ...jobs import work_one


class Command(BaseCommand):
    help = "Try one pending invoice CSV on the configured database and exit."

    def handle(self, *args, **options):
        return work_one()
