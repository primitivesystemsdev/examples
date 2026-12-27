"""One observation of the Full Stack FastAPI Template's saved March sample."""

import json
from hashlib import sha256
from inspect import signature
from uuid import UUID

from reports_client import AuthenticatedClient
from reports_client.api.reports import reports_read, reports_submit
from reports_client.api.users import users_read_user_me
from reports_client.models.pending import Pending
from reports_client.models.succeeded import Succeeded

REVISION = "c30f883cd0d825adebbfa73f635be3e89ac3d5fa3bfb42c727e70d6f8bd30407"
DIGEST = sha256(b'{"invoices":[50,75],"payment":125}').hexdigest()


class Unconfirmed(Exception):
    """Stop and check the original account, database and approval."""


def check_march(client: AuthenticatedClient, owner: UUID) -> int | None:
    """Return None for pending, or the invoice count for this exact example."""
    # Inspect only. The SQLite route at the same path takes a request body.
    if set(signature(reports_submit.sync_detailed).parameters) != {"key", "client"}:
        raise Unconfirmed("Use the generated PostgreSQL reports client.")
    if client.get_httpx_client().follow_redirects:
        raise Unconfirmed("Disable redirects for this lookup.")

    user = users_read_user_me.sync_detailed(client=client)
    if (
        user.status_code != 200
        or user.parsed is None
        or user.parsed.id != owner
        or user.parsed.is_active is not True
    ):
        raise Unconfirmed("Check the original signed-in account.")

    reply = reports_read.sync_detailed(key="march", client=client)
    report = reply.parsed
    if (
        reply.status_code != 200
        or reply.headers.get("Cache-Control") != "no-store"
        or not isinstance(report, (Pending, Succeeded))
        or report.id != "march"
        or report.revision != REVISION
        or report.input_sha_256 != DIGEST
        or report.additional_properties
    ):
        raise Unconfirmed("Could not confirm the original March receipt.")

    if isinstance(report, Pending):
        return None
    # The generated open object also accepts arrays of key-value pairs.
    result = report.result.to_dict()
    if (
        json.loads(reply.content)["result"] != result
        or type(result.get("minimumInvoices")) is not int
        or result != {"minimumInvoices": 2}
    ):
        raise Unconfirmed("Unexpected result for the approved amounts.")
    return result["minimumInvoices"]
