"""Synthetic requests only. Never serve this Flask test client."""

import argparse
from secrets import randbits, token_hex

from flask import Flask
from twilio.request_validator import HMAC_SHA256, RequestValidator

from .webhook import Report, reports

URL = "https://reports.example.invalid/whatsapp"
ACCOUNT = "AC" + "0" * 32
RECIPIENT = "whatsapp:+12025550100"
SENDER = "whatsapp:+12025550101"
KEY_ID = "webhooks_sharedkey_fixture"
KEY = token_hex(32)  # Ephemeral, shared only with this process's test client.


def approved(sender, action, code, revision):
    # The fixture permits both actions on the bundled example calculation.
    if sender == SENDER and code == "a7":
        return Report(1, 42, 250_000, (2500,) * 99 + (5000,))


def client(database, authorize=approved):
    app = Flask(__name__)
    app.post("/whatsapp")(reports(
        database, public_url=URL, account=ACCOUNT, recipient=RECIPIENT,
        key_id=KEY_ID, signing_key=KEY, authorize=authorize,
    ))
    return app.test_client()


def message(body, number):
    return {
        "AccountSid": ACCOUNT, "From": SENDER, "To": RECIPIENT,
        "MessageSid": f"SM{number:032x}", "Body": body, "NumMedia": "0",
    }


def headers(form):
    return {
        "X-Twilio-Signature": RequestValidator(KEY).compute_signature(URL, form, HMAC_SHA256),
        "X-Twilio-Webhooks-Signature-Settings": f"key={KEY_ID},algorithm=HMAC_SHA256",
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("database")
    parser.add_argument("action", choices=["match", "status"])
    args = parser.parse_args()
    form = message(args.action + " a7", randbits(128))
    response = client(args.database).post("/whatsapp", data=form, headers=headers(form))
    if response.status_code != 200:
        raise SystemExit(f"HTTP {response.status_code}. Check the original queue.")
    print(response.get_data(as_text=True))
