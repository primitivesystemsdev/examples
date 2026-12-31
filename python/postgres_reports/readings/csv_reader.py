"""Read one finished daily export through your app's signed-in GET callback.

Start with a request ID your app approved and the ready receipt its owner received.

    reader = CsvReader("daily-1", receipt, get)
    try:
        csv = reader.read()
    except ExportError as error:
        if error.code != "interrupted":
            raise
        # Offer a retry. Another reader.read() on this object resumes.

read() returns the verified CSV as bytes. Allow memory for the whole file.
Call reader.discard() on sign-out, account change or loss of access.

You supply get(path, max_bytes), which returns
(status, media_type, part_sha256, body). Create it for one owner and one reader.
The reader trusts it to do the following on every call.

- Send one GET to your fixed app origin, adding any router prefix to path.
- Authorize afresh as the same owner. If the account changed, return a 403.
- Bypass caches, set a timeout for the whole call and never retry.
- Return a redirect's own status without following it.
- Stop reading the body after max_bytes + 1 bytes. The reader refuses the extra byte.
- Return the lowercase media type without parameters, such as "text/csv".
- Return the X-Part-Sha256 header, or None if absent.
- For any status except 200, return b"" as the body.
- Raise TransportInterrupted for a lost connection, timeout or incomplete body.

Any other exception from get is a bug and reaches the caller unchanged.
"""

import json
import re
from hashlib import sha256
from threading import Lock

MAX_ROWS = 200_000
ROWS_PER_PART = 1_000
MAX_PART_BYTES = 65_536
MAX_RECEIPT_BYTES = 1_024
HEADER = b"reading_id,observed_at,level_mm\n"
FIELDS = {"id", "state", "rows", "parts", "bytes", "sha256"}
ID = re.compile(r"[a-zA-Z0-9_-]{1,64}")
SHA256 = re.compile(r"[0-9a-f]{64}")
# Match the worker's positive ID, UTC timestamp with microseconds and integer level.
# A CSV with matching digests can still have the wrong columns or cell types.
ROW = re.compile(
    rb"[1-9][0-9]{0,18},"
    rb"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{6}Z,"
    rb"(?:0|-?[1-9][0-9]{0,9})"
)


class TransportInterrupted(Exception):
    """Raised by the callback when a response did not arrive in full."""


class ExportError(Exception):
    """The code is busy, interrupted, rejected or discarded. Only interrupted can resume."""

    def __init__(self, code):
        super().__init__(f"Export {code}")
        self.code = code


def _check(ok):
    if not ok:
        raise ExportError("rejected")


def _check_receipt(receipt, request_id):
    _check(type(receipt) is dict and receipt.keys() == FIELDS)
    _check(receipt["id"] == request_id and receipt["state"] == "ready")
    rows, parts, size, digest = (receipt[key] for key in ("rows", "parts", "bytes", "sha256"))
    # Exact types keep True and 1.0 from passing as 1.
    _check(all(type(value) is int for value in (rows, parts, size)))
    _check(0 <= rows <= MAX_ROWS)
    _check(parts == max(1, (rows + ROWS_PER_PART - 1) // ROWS_PER_PART))
    _check(0 < size <= parts * MAX_PART_BYTES)
    _check(type(digest) is str and SHA256.fullmatch(digest))


def _check_csv(body, part, total_rows):
    if part == 0:
        _check(body.startswith(HEADER))
        body = body[len(HEADER):]
    rows = min(ROWS_PER_PART, total_rows - part * ROWS_PER_PART)
    lines = body.split(b"\n")
    _check(len(lines) == rows + 1 and lines[-1] == b"")
    _check(all(ROW.fullmatch(line) for line in lines[:-1]))


def _unique_fields(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("Duplicate field")
    return result


class CsvReader:
    """Read one export for one signed-in owner. Keep calls on a single thread."""

    def __init__(self, request_id, receipt, get):
        if type(request_id) is not str or not ID.fullmatch(request_id):
            raise ValueError("Use the approved request ID.")
        if not callable(get):
            raise TypeError("get must be callable.")
        _check_receipt(receipt, request_id)
        self._receipt = receipt.copy()
        self._id = request_id
        self._get = get
        self._parts = []
        self._discarded = False
        self._active = Lock()

    @property
    def verified_parts(self):
        """Count the parts held for a resume."""
        return len(self._parts)

    def discard(self):
        """Release saved parts and close this reader, including any active read."""
        self._discarded = True
        self._parts.clear()

    def read(self):
        """Make one attempt and return the verified CSV bytes."""
        if not self._active.acquire(blocking=False):
            raise ExportError("busy")
        keep = False
        try:
            return self._load()
        except ExportError as error:
            keep = error.code == "interrupted" and not self._discarded
            raise
        finally:
            if not keep:
                self._parts.clear()
            self._active.release()

    def _load(self):
        self._recheck_receipt()
        while (part := len(self._parts)) < self._receipt["parts"]:
            digest, body = self._fetch(f"/parts/{part}", "text/csv", MAX_PART_BYTES)
            _check(sha256(body).hexdigest() == digest)
            _check_csv(body, part, self._receipt["rows"])
            self._parts.append(body)

        data = b"".join(self._parts)
        _check(len(data) == self._receipt["bytes"])
        _check(sha256(data).hexdigest() == self._receipt["sha256"])
        self._recheck_receipt()
        return data

    def _recheck_receipt(self):
        _, body = self._fetch("", "application/json", MAX_RECEIPT_BYTES)
        try:
            current = json.loads(body.decode("utf-8"), object_pairs_hook=_unique_fields)
        except (ValueError, RecursionError):
            current = None
        _check_receipt(current, self._id)
        _check(current == self._receipt)

    def _fetch(self, suffix, expected_type, max_bytes):
        self._check_open()
        reply = None
        interrupted = False
        try:
            reply = self._get(f"/exports/{self._id}{suffix}", max_bytes)
        except TransportInterrupted:
            interrupted = True
        self._check_open()
        # Raise outside the handler so the error does not carry transport details.
        if interrupted:
            raise ExportError("interrupted")

        status, media_type, digest, body = reply
        _check(type(status) is int and status == 200 and media_type == expected_type)
        if type(body) is not bytes:
            raise TypeError("get must return the body as bytes.")
        _check(len(body) <= max_bytes)
        return digest, body

    def _check_open(self):
        if self._discarded:
            raise ExportError("discarded")
