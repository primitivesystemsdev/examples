"""Compute before taking the write lock. Commit all rows with the receipt."""

import json
from hashlib import sha256

from django.contrib.auth import get_user_model
from django.db import transaction

from first_worker.app_jobs.calculation import calculate
from first_worker.app_jobs.jobs import REVISION as CALCULATION, check_source

from .load_rows import insert_rows
from .models import Upload
from .parse import BadCSV, parse_rows

# Bump the prefix when changing the CSV contract or grouping rules.
REVISION = "csv-1-" + CALCULATION
PREVIEW_REVISION = "preview-" + REVISION


def _summary(rows):
    amounts = {}
    targets = {}
    for reference, _, cents, target in rows:
        amounts.setdefault(reference, []).append(cents)
        targets[reference] = target
    return {
        ref: calculate({"invoices": invoices, "payment": targets[ref]})["minimumInvoices"]
        for ref, invoices in amounts.items()
    }


def _active_owner(item):
    owner = get_user_model().objects.select_for_update().filter(pk=item.owner_id).first()
    return owner is not None and owner.is_active


def work_one():
    # A preview must not look like a direct upload, even to an older worker.
    direct = Upload.objects.filter(state="pending", revision=REVISION)
    previews = Upload.objects.filter(state="preparing", revision=PREVIEW_REVISION)
    candidate = (direct | previews).order_by("pk").first()
    if candidate is None:
        return "idle"
    check_source()
    raw = bytes(candidate.payload)
    if sha256(raw).hexdigest() != candidate.digest:
        raise RuntimeError("The saved CSV changed. Check the original request.")
    try:
        rows = parse_rows(raw)
    except BadCSV:
        rows = []
    answer = _summary(rows)

    # Two processes can compute the same answer. Only one can claim this
    # exact snapshot. The claim disappears on rollback, including a crash.
    with transaction.atomic():
        same = Upload.objects.filter(
            pk=candidate.pk, owner_id=candidate.owner_id, request_id=candidate.request_id,
            state=candidate.state, revision=candidate.revision, payload=raw, digest=candidate.digest,
        )
        if same.update(state="writing") != 1:
            return "changed"
        if not rows or not _active_owner(candidate):
            candidate.state = "rejected"
        else:
            if candidate.revision == PREVIEW_REVISION:
                candidate.state = "previewed"
            else:
                insert_rows(candidate, rows)
                candidate.state = "ready"
            candidate.rows = len(rows)
            candidate.summary = answer
        candidate.save(update_fields=["state", "rows", "summary"])
        return candidate.state


def review_id(item):
    """Identify one reviewed result across retries. The session grants access."""
    if item.state not in ("previewed", "ready"):
        return None
    fields = [item.pk, item.owner_id, item.request_id, item.revision,
              item.digest, item.rows, item.summary]
    return sha256(json.dumps(fields, sort_keys=True).encode()).hexdigest()


def confirm_preview(item, review):
    """Only an explicit confirmation can insert a preview's lines."""
    raw = bytes(item.payload)
    if (item.revision != PREVIEW_REVISION or item.digest != sha256(raw).hexdigest()
            or not review or review != review_id(item)):
        return None
    if item.state == "ready":
        return item
    check_source()
    # Reparse at most 64 KiB. The worker already calculated the summary.
    rows = parse_rows(raw)
    if len(rows) != item.rows:
        return None
    same = Upload.objects.filter(
        pk=item.pk, owner_id=item.owner_id, request_id=item.request_id,
        revision=PREVIEW_REVISION, digest=item.digest, payload=raw,
        rows=item.rows, summary=item.summary,
    )
    with transaction.atomic():
        if same.filter(state="previewed").update(state="ready") != 1:
            return same.filter(state="ready").first()  # A concurrent confirmation won.
        if not _active_owner(item):
            transaction.set_rollback(True)
            return None
        insert_rows(item, rows)
        item.state = "ready"
        return item
