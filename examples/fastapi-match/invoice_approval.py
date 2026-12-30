"""One-use invoice grants for a FastAPI app with its own SQLite database."""

import json
import sqlite3
from contextlib import closing
from pathlib import Path

from pydantic import TypeAdapter

from invoice_csv import INVOICES, invoice_downloads
from report_jobs.jobs import Conflict, Jobs, encode, owner_key
from report_jobs.routes import Batch, Key, reports

# Run once as an app migration. Only the attempt marker changes.
SCHEMA = """
CREATE TABLE invoice_approvals (
    owner TEXT NOT NULL, request_id TEXT NOT NULL,
    revision TEXT NOT NULL, snapshot TEXT NOT NULL,
    attempted INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (owner, request_id)
)
"""


def record_approval(db, owner, key, revision, batch):
    """Call inside the app's trusted approval transaction, never from report POST."""
    if revision != INVOICES:
        raise ValueError("Check the approved calculation.")
    key = TypeAdapter(Key).validate_python(key, strict=True)
    snapshot = encode(Batch.model_validate(batch).model_dump())
    db.execute(
        "INSERT INTO invoice_approvals (owner, request_id, revision, snapshot) VALUES (?, ?, ?, ?)",
        (owner_key(owner), key, revision, snapshot),
    )


class InvoiceReports:
    def __init__(self, application_db, queue):
        self.database = Path(application_db)
        self.jobs = Jobs(queue)
        if not self.database.is_absolute() or self.database.samefile(self.jobs.path):
            raise ValueError("Use separate absolute paths for the app and its job queue.")

    def _connect(self, mode):
        return closing(sqlite3.connect(self.database.as_uri() + "?mode=" + mode, uri=True))

    def _approved(self, owner, key, revision, batch):
        if revision != INVOICES:
            return False
        # Commit the attempt before reports() writes to the separate queue.
        # Even an interrupted submission must never consume the grant twice.
        with self._connect("rw") as db, db:
            changed = db.execute("""
                UPDATE invoice_approvals SET attempted=1
                WHERE owner=? AND request_id=? AND revision=? AND snapshot=? AND attempted=0
            """, (owner_key(owner), key, revision, encode(batch))).rowcount
        return changed == 1

    def _saved_batch(self, owner, key):
        with self._connect("ro") as db:
            row = db.execute("""
                SELECT snapshot FROM invoice_approvals
                WHERE owner=? AND request_id=? AND revision=? AND attempted=1
            """, (owner_key(owner), key, INVOICES)).fetchone()
        return json.loads(row[0]) if row else None

    def mount(self, app, current_owner):
        """Use the app's existing authentication and authorization dependency."""
        path = self.jobs.path
        app.include_router(reports(path, current_owner, self._approved), prefix="/api")
        app.include_router(invoice_downloads(path, current_owner, self._saved_batch), prefix="/api")

    def finish(self, owner, key):
        """Operator only, with permission to finish this exact pending request."""
        batch = self._saved_batch(owner, key)
        if batch is None:
            raise Conflict
        return self.jobs.work_approved(owner, key, INVOICES, batch)
