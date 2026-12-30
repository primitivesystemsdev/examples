"""Synthetic invoice matches backed by an existing Jobs file."""

import hashlib
from dataclasses import dataclass
from json import JSONDecodeError
from pathlib import Path

from first_worker.app_jobs.jobs import REVISION, Conflict, Jobs, encode

KEY = "match-125"
PAYMENT = 125


@dataclass(frozen=True, slots=True)
class Match:
    owner: int
    invoices: tuple[int, ...]


CASES = {
    "north": Match(7, (50, 75, 35)),
    "south": Match(11, (25, 40, 60)),
}


def _payload(case: Match) -> dict:
    return {"payment": PAYMENT, "invoices": list(case.invoices)}


def _checked(case: Match, call, *args) -> dict | None:
    """Return the receipt only if it is for this exact approved request."""
    try:
        receipt = call(case.owner, KEY, *args)
    except JSONDecodeError as exc:
        raise Conflict from exc

    approved = {
        "id": KEY,
        "revision": REVISION,
        "inputSha256": hashlib.sha256(encode(_payload(case)).encode()).hexdigest(),
    }
    if receipt is None or receipt == approved | {"state": "pending"}:
        return receipt

    result = receipt.get("result")
    if receipt != approved | {"state": "succeeded", "result": result}:
        raise Conflict
    if type(result) is not dict or result.keys() != {"minimumInvoices"}:
        raise Conflict
    count = result["minimumInvoices"]
    # Both approved cases have an exact match, so null is not a valid answer.
    if type(count) is not int or not 0 < count <= len(case.invoices):
        raise Conflict
    return receipt


def read(database: Path, case: Match) -> dict | None:
    return _checked(case, Jobs(database).read)


def save(database: Path, case: Match) -> dict:
    """Submit once. Repeating the same request returns its saved receipt."""
    return _checked(case, Jobs(database).submit, _payload(case))


def work(database: Path, case: Match) -> bool:
    """Run this request. Return False if its answer is already saved."""
    return Jobs(database).work_approved(case.owner, KEY, REVISION, _payload(case))


def download(database: Path, case: Match) -> bytes | None:
    receipt = read(database, case)
    if receipt is None or receipt["state"] != "succeeded":
        return None
    invoices = " ".join(map(str, case.invoices))
    count = receipt["result"]["minimumInvoices"]
    return (
        "owner,payment_cents,invoice_cents,minimum_invoices\r\n"
        f"{case.owner},{PAYMENT},{invoices},{count}\r\n"
    ).encode()
