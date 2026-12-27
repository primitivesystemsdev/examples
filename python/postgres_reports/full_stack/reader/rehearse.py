"""Try the generated reader with no service, login or database."""

from uuid import UUID

import httpx2

from check_march import DIGEST, REVISION, Unconfirmed, check_march
from reports_client import AuthenticatedClient

OWNER = UUID(int=1)
USER = {"id": str(OWNER), "is_active": True, "email": "fixture@example.invalid"}
PENDING = {"id": "march", "revision": REVISION, "inputSha256": DIGEST, "state": "pending"}
DONE = {**PENDING, "state": "succeeded", "result": {"minimumInvoices": 2}}


def sample(receipt, owner=OWNER):
    def respond(request):
        if request.method == "GET" and request.url.path == "/api/v1/users/me":
            return httpx2.Response(200, json=USER)
        if (
            owner == OWNER
            and request.method == "GET"
            and request.url.path == "/api/v1/reports/march"
        ):
            return httpx2.Response(200, json=receipt, headers={"Cache-Control": "no-store"})
        raise AssertionError("Unexpected operation")

    with AuthenticatedClient(
        base_url="https://example.invalid",
        token="fixture",
        httpx_args={"transport": httpx2.MockTransport(respond), "trust_env": False},
    ) as client:
        return check_march(client, owner)


if __name__ == "__main__":
    if sample(PENDING) is not None or sample(DONE) != 2:
        raise AssertionError("Unexpected March result")
    print("pending, then matched 125 cents with 2 invoices")
    for receipt, owner in (
        (DONE, UUID(int=2)),
        ({**DONE, "inputSha256": "0" * 64}, OWNER),
        ({**DONE, "result": {"minimumInvoices": 2.0}}, OWNER),
        ({**DONE, "result": [["minimumInvoices", 2]]}, OWNER),
    ):
        try:
            sample(receipt, owner)
        except Unconfirmed:
            continue
        raise AssertionError("Accepted an unconfirmed report")
    print("Stopped on a different owner, changed input and invalid results.")
