"""Insert one claimed upload's validated invoice lines."""

from django.db import transaction
from import_export.resources import ModelResource
from tablib import Dataset

from .models import InvoiceLine

HEADERS = ("reference", "invoice", "cents", "target")


class InvoiceLineResource(ModelResource):
    class Meta:
        model = InvoiceLine
        fields = HEADERS
        force_init_instance = True  # Always insert, with no lookup per row.
        use_bulk = True
        skip_diff = True

    def before_save_instance(self, instance, row, **kwargs):
        instance.upload = kwargs["upload"]

    def after_import(self, dataset, result, **kwargs):
        # The default resets the ID sequence, which can race with other workers.
        # The database assigns every ID here, so no reset is needed.
        pass


def _all_inserted(result, expected):
    return (
        not result.has_errors()
        and not result.has_validation_errors()
        and result.total_rows == expected
        and result.totals["new"] == expected
        and sum(result.totals.values()) == expected
    )


def insert_rows(upload, rows):
    """Insert every row or raise. The caller owns the transaction and rollback."""
    if not transaction.get_connection().in_atomic_block:
        raise RuntimeError("Import lines inside the receipt transaction.")
    try:
        result = InvoiceLineResource().import_data(
            Dataset(*rows, headers=HEADERS), use_transactions=False, upload=upload,
        )
        inserted = _all_inserted(result, len(rows))
    except Exception:
        inserted = False
    # Raise outside the handler so the original error, which may hold row data, is not chained.
    if not inserted:
        raise RuntimeError("Invoice import failed")
