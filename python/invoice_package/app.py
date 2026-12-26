"""Two approved payments on one private queue. No framework required."""

import io
import re
from zipfile import ZipFile, ZipInfo

from .__main__ import report_files


def _cents(value):
    return type(value) is int and 1 <= value <= 250_000


def _pair(authorize):
    selection = authorize()
    if selection is None:
        raise PermissionError("Access to both payments is required.")
    jobs, owner, payments = selection
    if type(payments) is not dict or len(payments) != 2:
        raise ValueError("Select two distinct payment references.")
    approved = {}
    for ref, batch in payments.items():
        if type(ref) is not str or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,63}", ref):
            raise ValueError("Use a stable payment reference.")
        if type(batch) is not dict or set(batch) != {"payment", "invoices"}:
            raise ValueError("Supply a payment and invoices.")
        invoices = batch["invoices"]
        if not (_cents(batch["payment"]) and type(invoices) is list
                and 1 <= len(invoices) <= 100 and all(map(_cents, invoices))):
            raise ValueError("Use 1 to 100 invoices and integer amounts from 1 to 250000 cents.")
        approved[ref] = {"payment": batch["payment"], "invoices": invoices.copy()}
    return jobs, owner, approved


def submit_pair(authorize):
    """Check both batches first. Each approved request commits separately."""
    jobs, owner, payments = _pair(authorize)
    for ref, batch in payments.items():
        jobs.submit(owner, ref, batch)


def report_zip(authorize):
    """Recheck export rights and both receipts. Return one private download."""
    jobs, owner, payments = _pair(authorize)
    files = report_files(jobs, owner=owner, approved=payments)
    buffer = io.BytesIO()
    with ZipFile(buffer, "w") as archive:
        for name, data in files.items():
            archive.writestr(ZipInfo(name), data)
    return buffer.getvalue()
