"""Validate a complete invoice upload before handing any rows to the worker."""

import csv
from collections import Counter
from io import StringIO
import re


class BadCSV(ValueError):
    """The entire upload must be rejected. Messages contain no submitted data."""


_ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]{0,31}")
_AMOUNT = re.compile(r"[1-9][0-9]{0,3}|10000")


def parse_rows(raw: bytes) -> list[tuple[str, str, int, int]]:
    if not isinstance(raw, bytes) or not 1 <= len(raw) <= 65536:
        raise BadCSV("Expected 1 to 65536 bytes.")
    try:
        text = raw.decode("utf-8").replace("\r\n", "\n")
    except UnicodeDecodeError:
        raise BadCSV("Expected UTF-8.") from None
    if "\r" in text:
        raise BadCSV("Expected LF or CRLF line endings.")
    header, _, body = text.partition("\n")
    if header != "reference,invoice,cents,target" or not body:
        raise BadCSV("Expected the invoice header and at least one row.")

    rows = []
    invoices = set()
    targets = {}
    counts = Counter()
    try:
        for fields in csv.reader(StringIO(body), strict=True):
            if len(rows) >= 500 or len(fields) != 4:
                raise BadCSV("Expected at most 500 rows of four fields each.")
            reference, invoice, cents, target = fields
            if not _ID.fullmatch(reference) or not _ID.fullmatch(invoice):
                raise BadCSV("Invalid reference or invoice ID.")
            if not _AMOUNT.fullmatch(cents) or not _AMOUNT.fullmatch(target):
                raise BadCSV("Expected whole amounts from 1 to 10000 without leading zeros.")
            if invoice in invoices:
                raise BadCSV("Invoice IDs must be unique across the upload.")
            if targets.setdefault(reference, target) != target:
                raise BadCSV("Each reference must use one target.")
            counts[reference] += 1
            if len(counts) > 50 or counts[reference] > 100:
                raise BadCSV("At most 50 references and 100 invoices per reference.")
            invoices.add(invoice)
            rows.append((reference, invoice, int(cents), int(target)))
    except csv.Error:
        raise BadCSV("Malformed invoice CSV.") from None
    return rows
