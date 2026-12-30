"""Save a bounded body once. Only the original signed-in owner can check it."""

import re
from hashlib import sha256

from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_GET, require_http_methods

from .jobs import REVISION
from .models import Upload

MAX_BYTES = 65_536


def reply(data, status=200):
    return JsonResponse(data, status=status, headers={"Cache-Control": "no-store"})


@require_GET
@never_cache
@csrf_protect
def import_page(request):
    if not request.user.is_authenticated or not request.user.is_active:
        return reply({}, 404)
    return render(request, "django_csv_import/upload.html")


@require_http_methods(["GET", "POST"])
@csrf_protect
def upload(request, request_id):
    owner = request.user
    if (not owner.is_authenticated or not owner.is_active
            or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,63}", request_id)):
        return reply({}, 404)
    if request.method == "GET":
        saved = Upload.objects.filter(owner=owner, request_id=request_id)
        item = saved.values("state", "summary", "rows", "digest").first()
        return reply(item) if item is not None else reply({}, 404)

    if request.content_type != "text/csv":
        return reply({}, 415)
    raw = request.read(MAX_BYTES + 1)
    if not raw or len(raw) > MAX_BYTES:
        return reply({}, 413 if raw else 400)
    length = request.META.get("CONTENT_LENGTH")
    if length and str(length).lstrip("0") != str(len(raw)):
        return reply({}, 400)
    digest = sha256(raw).hexdigest()
    item, _ = Upload.objects.get_or_create(
        owner=owner,
        request_id=request_id,
        defaults={"digest": digest, "payload": raw, "revision": REVISION},
    )
    if item.digest != digest or bytes(item.payload) != raw:
        return reply({"error": "Check the original upload."}, 409)
    status = 202 if item.state == "pending" else 200
    return reply({"state": item.state, "digest": digest}, status)
