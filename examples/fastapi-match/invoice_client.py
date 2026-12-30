"""One approved March invoice POST, or one read-only poll and CSV download."""

import hashlib
import json
import os
from pathlib import Path
import stat
import tempfile
from uuid import UUID

REVISION = "c30f883cd0d825adebbfa73f635be3e89ac3d5fa3bfb42c727e70d6f8bd30407"
BATCH = b'{"invoices":[50,75,100],"payment":125}'
EXPECTED = b"payment_cents,matched,minimum_invoices\r\n125,yes,2\r\n"
PATH = "/api/reports/march"


class Stop(Exception):
    """Keep the private directory. Never retry a POST to recover."""


def _owner(value):
    if type(value) is int and 0 < value < 2**63:
        return f"int:{value}"
    if type(value) is UUID:
        return f"uuid:{value}"
    raise Stop("Verify the signed-in owner.")


def _save(path, data):
    # Publish a complete private file without replacing an earlier attempt.
    with tempfile.NamedTemporaryFile(dir=path.parent) as f:
        f.write(data)
        f.flush()
        os.fsync(f.fileno())
        os.link(f.name, path)


def _matches(path, data):
    with os.fdopen(os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK), "rb") as f:
        info = os.fstat(f.fileno())
        return (stat.S_ISREG(info.st_mode) and not info.st_mode & 0o077
                and info.st_uid == os.getuid() and f.read(len(data) + 1) == data)


def _unique(pairs):
    fields = dict(pairs)
    if len(fields) != len(pairs):
        raise Stop("Duplicate receipt fields.")
    return fields


def march_csv(request, current_owner, directory, *, submit=False):
    """Pass a single-account client's request method and trusted owner lookup.

    The caller pins the app and login for the whole operation. The wire receipt
    has no owner. Use one private directory per app and approved request.
    """
    if type(submit) is not bool:
        raise Stop("Choose an explicit first submission or a poll.")
    directory = Path(directory)
    record = directory / "invoice-request.json"
    completed = directory / "receipt.json"
    output = directory / "invoice-match.csv"
    identity = {"id": "march", "revision": REVISION, "inputSha256": hashlib.sha256(BATCH).hexdigest()}

    def signed_in():
        try:
            value = current_owner()
        except Exception:
            raise Stop("Check the signed-in owner.") from None
        return _owner(value)

    def fetch(download=False):
        post = submit and not download
        if signed_in() != owner:
            raise Stop("Account changed.")
        try:
            response = request(
                "POST" if post else "GET", PATH + ("/download.csv" if download else ""),
                follow_redirects=False, **({"json": json.loads(BATCH)} if post else {}),
            )
        except Exception:
            raise Stop("Reply lost. Keep the saved ID and poll only.") from None
        if signed_in() != owner:
            raise Stop("Account changed.")
        kind = "text/csv" if download else "application/json"
        headers = response.headers
        if (response.history or response.status_code not in ((200, 202) if post else (200,))
                or headers.get("cache-control") != "no-store"
                or headers.get("content-type", "").split(";")[0].strip() != kind
                or (post and headers.get("location") != "./march")
                or (download and headers.get("content-disposition")
                    != 'attachment; filename="invoice-match.csv"')):
            raise Stop("Unexpected reply. Check the original request and approval.")
        return response.status_code, response.content

    try:
        info = directory.lstat()
        if not stat.S_ISDIR(info.st_mode) or info.st_mode & 0o077 or info.st_uid != os.getuid():
            raise Stop("Use your own private directory.")
        owner = signed_in()
        saved = (json.dumps({"owner": owner, **identity}, sort_keys=True) + "\n").encode()
        if submit:
            if any(os.path.lexists(p) for p in (output, record, completed)):
                raise Stop("Prior files found. Poll only.")
            _save(record, saved)  # A lost reply still leaves the ID and expected receipt.
        elif not _matches(record, saved):
            raise Stop("Check the original account and request file.")

        status, body = fetch()
        if len(body) > 4096:
            raise Stop("Unexpected receipt size.")
        receipt = json.loads(body, object_pairs_hook=_unique)
        if status == (202 if submit else 200) and receipt == {**identity, "state": "pending"}:
            return "pending"
        complete = {**identity, "state": "succeeded", "result": {"minimumInvoices": 2}}
        if status != 200 or receipt != complete or type(receipt["result"]["minimumInvoices"]) is not int:
            raise Stop("Receipt does not match the approved March request.")

        _, csv = fetch(download=True)
        if csv != EXPECTED:
            raise Stop("Unexpected invoice CSV.")
        try:
            _save(completed, body + b"\n")
        except FileExistsError:
            if not _matches(completed, body + b"\n"):
                raise Stop("Existing receipt differs. Leave it in place.")
        try:
            _save(output, csv)
        except FileExistsError:
            if not _matches(output, csv):
                raise Stop("Existing CSV differs. Leave it in place.")
            return "verified"
        return "saved"
    except (OSError, ValueError, RecursionError):
        raise Stop("Check the private files and original receipt. Do not resubmit.") from None
