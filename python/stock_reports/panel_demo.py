"""Approve one synthetic count and collect its CSV in a new Django process."""

import argparse
import os
import re
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory


def _step(directory, phase, report_id=None):
    import django
    from django.conf import settings
    from django.core.management import call_command

    from first_worker.local import LocalJob

    os.environ["DJANGO_SETTINGS_MODULE"] = "stock_reports.test_settings"
    settings.DEBUG = True
    settings.ALLOWED_HOSTS = ["testserver"]
    settings.DATABASES["default"]["NAME"] = Path(directory) / "shop.sqlite3"
    settings.INVENTORY_API = LocalJob(Path(directory) / "jobs.sqlite3")
    django.setup()

    if phase == "work":
        call_command("local_forecast", "--report", report_id)
        return

    from django.contrib.auth import get_user_model
    from django.contrib.auth.models import Permission
    from django.test import Client
    from django.urls import reverse

    from .models import StockReport

    users = get_user_model().objects
    if phase == "approve":
        call_command("migrate", run_syncdb=True, verbosity=0, interactive=False)
        call_command("local_forecast", "--init", stdout=sys.stderr)
        buyer = users.create_user("buyer", is_staff=True)
        buyer.user_permissions.add(Permission.objects.get(
            content_type__app_label="stock_reports", codename="change_stockreport",
        ))
        row = StockReport.capture(buyer, item=42, stock=300)
    else:
        buyer = users.get(username="buyer")
        row = StockReport.objects.get(pk=report_id, owner=buyer)

    client = Client(enforce_csrf_checks=True)
    client.force_login(buyer)
    url = reverse("local-forecast", args=[row.pk])
    page = client.get(url).content.decode()
    if phase == "approve":
        fields = dict(re.findall(r'<input type="hidden" name="([^"]+)" value="([^"]+)"', page))
        if fields.get("start") != str(row.pk) or "csrfmiddlewaretoken" not in fields:
            raise RuntimeError("Expected the signed-in buyer's approval form.")
        client.post(url, fields)  # Discard the reply. Read the same page instead of resubmitting.
        if b'hx-trigger="load delay:3s"' not in client.get(url).content:
            raise RuntimeError("Expected a pending receipt.")
        print(row.pk)
        return

    if f'href="{url}?download"' not in page or "hx-trigger" in page:
        raise RuntimeError("Expected a completed forecast with a download link.")
    file = client.get(url + "?download")
    expected = ("item,captured,stock,trials,stockouts,shortfall\r\n"
                f"42,{row.captured.isoformat()},300,100000,49415,1319085\r\n")
    if file.status_code != 200 or file["Content-Type"] != "text/csv" or file.content != expected.encode():
        raise RuntimeError("The CSV did not match the original count.")
    sys.stdout.buffer.write(file.content)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--csv", type=Path, metavar="FILE", help="also save a new synthetic CSV")
    output = parser.parse_args().csv
    if output and (output.suffix.lower() != ".csv" or output.exists() or output.is_symlink()):
        parser.error("choose a new .csv file")

    with TemporaryDirectory() as directory:
        # Each phase starts without the caller's settings, imports or service credentials.
        env = {"HOME": directory, "TMPDIR": directory, "PATH": os.defpath}
        if "SystemRoot" in os.environ:
            env["SystemRoot"] = os.environ["SystemRoot"]

        def run(phase, *args):
            step = "import sys; from stock_reports.panel_demo import _step; _step(*sys.argv[1:])"
            return subprocess.run(
                [sys.executable, "-sB", "-c", step, directory, phase, *args],
                cwd=Path(__file__).resolve().parents[1], env=env, check=True, timeout=60,
                stdout=subprocess.DEVNULL if phase == "work" else subprocess.PIPE,
            ).stdout

        report = run("approve").decode().strip()
        print(f"Report {report} is pending after a lost approval reply.", flush=True)
        run("work", report)
        print("Discarded the worker reply. Checking the same report as its owner.", flush=True)
        data = run("read", report)

    print(data.decode(), end="")
    if output:
        with output.open("xb") as file:
            file.write(data)
        print(f"Saved {output}")


if __name__ == "__main__":
    main()
