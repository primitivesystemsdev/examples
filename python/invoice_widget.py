"""One synthetic shop on a private machine. Only the button can submit work."""

import hashlib
import sqlite3
from os.path import samestat

import ipywidgets as widgets

from first_worker.app_jobs.jobs import Conflict, Jobs, check_source, encode


def invoice_match(database):
    jobs = Jobs(database)
    owner, key = 1, "march"
    batch = {"payment": 125, "invoices": [50, 75]}
    digest = hashlib.sha256(encode(batch).encode()).hexdigest()

    status = widgets.Label()
    approve = widgets.Button(description="Queue match", disabled=True)
    check = widgets.Button(description="Check result")

    # A stale tab can outlive the SQLite file at this path.
    original = None

    def same_queue():
        nonlocal original
        current = jobs.path.stat()
        if original is None:
            original = current
        if not samestat(original, current):
            status.value = "Queue changed. Find the original queue before continuing."
            return False
        return True

    def refresh(_=None):
        approve.disabled = True
        try:
            if not same_queue():
                return
            saved = jobs.read(owner, key)
            if saved is None:
                status.value = "No request yet."
                approve.disabled = False
            elif saved["revision"] != jobs.revision or saved["inputSha256"] != digest:
                status.value = "Different input or calculation. Reopen the original project."
            elif saved["state"] == "pending":
                status.value = "Pending. Run the worker in a terminal, then check again."
            else:
                count = saved["result"]["minimumInvoices"]
                status.value = f"Complete. Fewest invoices: {count}"
        except (OSError, sqlite3.Error, ValueError, TypeError, KeyError):
            status.value = "Cannot read the queue. Check the original folder."

    def submit(_):
        if approve.disabled:
            return
        approve.disabled = True
        try:
            if not same_queue():
                return
            check_source()
            jobs.submit(owner, key, batch)
        except (Conflict, OSError, sqlite3.Error, RuntimeError, ValueError):
            status.value = "Submission unclear. Check the saved result before continuing."
            return
        refresh()

    approve.on_click(submit)
    check.on_click(refresh)
    refresh()
    return widgets.VBox([widgets.HBox([approve, check]), status])
