"""A Django fragment for one immutable local stock count. No hosted dispatch."""

import sqlite3
from dataclasses import asdict
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.exceptions import PermissionDenied
from django.core.management import CommandError
from django.db import transaction
from django.http import Http404, HttpResponse, HttpResponseRedirect
from django.shortcuts import get_object_or_404, render
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_http_methods

from first_worker.local import LocalJob
from inventory_api import Stopped

from .admin import process
from .csv_response import report_csv
from .management.commands.local_forecast import saved_output
from .models import StockReport


@never_cache
@require_http_methods(["GET", "POST"])
@csrf_protect
def forecast(request, report_id):
    api = getattr(settings, "INVENTORY_API", None)
    user = request.user
    if settings.DEBUG is not True or type(api) is not LocalJob:
        raise Http404
    if not user.is_active or not user.is_staff:
        raise Http404
    can_start = user.has_perm("stock_reports.change_stockreport")
    if not (can_start or user.has_perm("stock_reports.view_stockreport")):
        raise Http404
    row = get_object_or_404(StockReport, pk=report_id, owner=user, target=asdict(api.target))
    if not api.database.is_file():
        return HttpResponse("Check the local jobs database.", status=409)

    if request.method == "POST":
        if not can_start or request.POST.get("start") != str(row.pk) or request.GET:
            raise Http404

        def approve():
            if settings.INVENTORY_API is not api or settings.DEBUG is not True:
                return
            try:
                process(row, submit=True)
            except (
                Stopped, PermissionDenied, StockReport.DoesNotExist,
                get_user_model().DoesNotExist, sqlite3.Error, OSError,
            ):
                # The redirect reads the saved state, including an unconfirmed receipt.
                return

        if row.state == "ready" and not row.sent and not row.run:
            transaction.on_commit(approve)
        return HttpResponseRedirect(request.path + "?check")

    poll = False
    if row.state in ("pending", "succeeded"):
        receipt = {"key": row.request_key.hex, "stock": row.stock, "run": row.run}
        try:
            output = saved_output(api.database, receipt)
        except (CommandError, Stopped, sqlite3.Error):
            row.state = "unavailable"
        else:
            # Display only this receipt. Never write an admin update on GET.
            if output is not None:
                row.state, row.output = "succeeded", output
            elif row.state == "pending" and row.sent:
                poll = timedelta() <= timezone.now() - row.sent < timedelta(minutes=5)
            else:
                row.state = "unavailable"
    elif "check" in request.GET and row.state == "ready":
        row.state = "unavailable"
    if "download" in request.GET:
        try:
            return report_csv([row])
        except Stopped:
            return HttpResponse("No verified CSV available.", status=409)
    return render(request, "stock_reports/local_panel.html", {
        "row": row, "poll": poll, "can_start": can_start, "url": request.path,
    })
