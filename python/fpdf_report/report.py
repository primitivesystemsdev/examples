"""Read one saved report without importing the renderer or starting a worker."""

from base64 import b64decode
from hashlib import sha256

from .jobs import Conflict, encode


def check_request(receipt, key, revision, batch):
    if receipt is None:
        raise LookupError("No saved request for this owner and ID.")
    if (receipt["id"] != key or receipt["revision"] != revision
            or receipt["inputSha256"] != sha256(encode(batch).encode()).hexdigest()):
        raise Conflict("Check the original revision and approved counts.")


def download(receipt, key, revision, batch):
    check_request(receipt, key, revision, batch)
    if receipt["state"] != "succeeded":
        raise Conflict("Report still pending.")
    saved = receipt["result"]
    try:
        data = b64decode(saved["data"], validate=True)
        if (not data.startswith(b"%PDF-") or type(saved["size"]) is not int
                or len(data) != saved["size"]
                or sha256(data).hexdigest() != saved["sha256"]):
            raise ValueError
    except (KeyError, TypeError, ValueError):
        raise Conflict("Check the saved PDF and receipt.") from None
    return data
