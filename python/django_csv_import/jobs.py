"""Compute before taking the write lock. Commit all rows with the receipt."""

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


def work_one():
    candidate = Upload.objects.filter(state="pending", revision=REVISION).order_by("pk").first()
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
            state="pending", revision=REVISION, payload=raw, digest=candidate.digest,
        )
        if same.update(state="writing") != 1:
            return "changed"
        owner = get_user_model().objects.select_for_update().filter(pk=candidate.owner_id).first()
        if not rows or not owner or not owner.is_active:
            candidate.state = "rejected"
        else:
            insert_rows(candidate, rows)
            candidate.rows = len(rows)
            candidate.summary = answer
            candidate.state = "ready"
        candidate.save(update_fields=["state", "rows", "summary"])
        return candidate.state
