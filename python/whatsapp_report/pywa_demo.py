"""Dispatch one synthetic update locally. Never use this fixture as a webhook."""

import argparse
import asyncio
import json

from pywa_async import WhatsApp, filters
from pywa_async.types import Message

from first_worker.app_jobs.jobs import Jobs

from .pywa_job import APPROVED, OWNER, save, status

ACCOUNT = "100000000000001"
PHONE = "100000000000002"
BOOKKEEPER = "US.10000000000000000001"


def authorize(msg, revision):
    # Stand-in for the shop's current grants on both actions for report a7.
    binding = msg.waba_id, msg.metadata.phone_number_id, msg.from_user.bsuid
    if binding != (ACCOUNT, PHONE, BOOKKEEPER) or revision != APPROVED:
        return None
    if msg.text in ("match a7", "status a7"):
        return OWNER


def register(wa, jobs, lookup, record):
    commands = filters.matches("match a7", "status a7")

    @wa.on_message(filters.private & filters.text & commands)
    async def invoices(_: WhatsApp, msg: Message) -> None:
        owner = lookup(msg, jobs.revision)
        if owner is None:
            return
        operation = save if msg.text == "match a7" else status
        # Wait for SQLite, never for the calculation. Record a local observation only.
        record(await asyncio.to_thread(operation, jobs, owner))


def update(text, *, sender=BOOKKEEPER, account=ACCOUNT, phone=PHONE, **fields):
    value = {
        "messaging_product": "whatsapp",
        "metadata": {"display_phone_number": "12025550100", "phone_number_id": phone},
        "contacts": [{"user_id": sender, "profile": {"name": "Demo shop"}}],
        "messages": [{
            "id": "wamid.demo", "timestamp": "1700000000", "type": "text",
            "from_user_id": sender, "text": {"body": text}, **fields,
        }],
    }
    change = {"value": value, "field": "messages"}
    return json.dumps({
        "object": "whatsapp_business_account",
        "entry": [{"id": account, "changes": [change]}],
    }).encode()


async def dispatch(database, fixture, lookup=authorize):
    # Fresh client per delivery. Only pass locally constructed bytes here.
    wa = WhatsApp(phone_id=PHONE, waba_id=ACCOUNT)
    observed = []
    register(wa, Jobs(database), lookup, observed.append)
    response = await wa.webhook_update_handler(fixture)
    return response, observed


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("database")
    args = parser.parse_args()
    _, observed = asyncio.run(dispatch(args.database, update("match a7")))
    if len(observed) != 1:
        raise SystemExit("Save unconfirmed. Check status on the original queue.")
    print(observed[0])
