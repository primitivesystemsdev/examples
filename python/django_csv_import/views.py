"""Save a bounded body once. Only the original signed-in owner can check it."""

import re
from hashlib import sha256

from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_GET, require_POST, require_http_methods

from .jobs import PREVIEW_REVISION, REVISION, confirm_preview, review_id
from .models import Upload

MAX_BYTES = 65_536


def reply(data, status=200):
    return JsonResponse(data, status=status, headers={"Cache-Control": "no-store"})


@require_GET
@never_cache
@csrf_protect
def import_page(request, template="django_csv_import/upload.html"):
    if not request.user.is_authenticated or not request.user.is_active:
        return reply({}, 404)
    return render(request, template)


def _allowed(owner, request_id):
    return (owner.is_authenticated and owner.is_active
            and re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,63}", request_id))


def _receipt(item, preview, *, accepted=False):
    if item is None:
        return reply({}, 404)
    if preview:
        if (item.revision != PREVIEW_REVISION
                or item.state not in ("preparing", "previewed", "ready", "rejected")
                or item.digest != sha256(bytes(item.payload)).hexdigest()):
            return reply({}, 409)
    elif item.revision.startswith("preview-") or item.state in ("preparing", "previewed"):
        return reply({}, 409)
    state = "pending" if item.state == "preparing" else item.state
    if accepted:
        return reply({"state": state, "digest": item.digest}, 202 if state == "pending" else 200)
    data = {"state": state, "rows": item.rows, "digest": item.digest, "summary": item.summary}
    if preview:
        data["review"] = review_id(item)
    return reply(data)


@require_http_methods(["GET", "POST"])
@csrf_protect
def upload(request, request_id, preview=False):
    owner = request.user
    if not _allowed(owner, request_id):
        return reply({}, 404)
    if request.method == "GET":
        saved = Upload.objects.filter(owner=owner, request_id=request_id)
        if not preview:
            saved = saved.defer("payload")
        return _receipt(saved.first(), preview)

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
        defaults={
            "digest": digest, "payload": raw,
            "revision": PREVIEW_REVISION if preview else REVISION,
            "state": "preparing" if preview else "pending",
        },
    )
    if item.digest != digest or bytes(item.payload) != raw:
        return reply({"error": "Check the original upload."}, 409)
    return _receipt(item, preview, accepted=True)


@require_POST
@csrf_protect
def confirm(request, request_id):
    if not _allowed(request.user, request_id):
        return reply({}, 404)
    if request.content_type != "text/plain":
        return reply({}, 415)
    review = request.read(65)
    length = request.META.get("CONTENT_LENGTH")
    if (length and str(length).lstrip("0") != "64") or not re.fullmatch(rb"[0-9a-f]{64}", review):
        return reply({}, 400)
    item = Upload.objects.filter(owner=request.user, request_id=request_id).first()
    if item is None:
        return reply({}, 404)
    saved = confirm_preview(item, review.decode("ascii"))
    return _receipt(saved, True) if saved else reply({}, 409)
