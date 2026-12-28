"""A Twilio inbound WhatsApp view for one configured Flask endpoint."""

import re
import sqlite3
from contextlib import contextmanager
from dataclasses import dataclass
from hashlib import sha256
from uuid import UUID

from flask import Response, request
from twilio.request_validator import HMAC_SHA256, RequestValidator
from twilio.twiml.messaging_response import MessagingResponse

from first_worker.app_jobs.jobs import Conflict, Jobs, encode


@dataclass(frozen=True)
class Report:
    """An approved snapshot from the app. Keep the same ID for every delivery."""

    owner: int | UUID
    report_id: int
    payment: int
    invoices: tuple[int, ...]

    def batch(self):
        if type(self.report_id) is not int or self.report_id <= 0:
            raise ValueError("Expected an internal report ID.")
        if type(self.invoices) is not tuple or not 1 <= len(self.invoices) <= 100:
            raise ValueError("Expected one to 100 invoices.")
        if any(
            type(n) is not int or not 1 <= n <= 250_000
            for n in (self.payment, *self.invoices)
        ):
            raise ValueError("Expected bounded amounts in cents.")
        return {"payment": self.payment, "invoices": list(self.invoices)}


class WebhookJobs(Jobs):
    """Limit SQLite lock waits on the webhook path only."""

    @contextmanager
    def connect(self, mode="rw"):
        with super().connect(mode) as db:
            db.execute("PRAGMA busy_timeout = 50")
            yield db


def reply(text=None):
    response = MessagingResponse()
    if text:
        response.message(text)
    return Response(str(response), mimetype="text/xml", headers={"Cache-Control": "no-store"})


def reports(database, *, public_url, account, recipient, key_id, signing_key, authorize):
    """Return a POST view. The app rechecks permission and supplies each report."""
    if not public_url.startswith("https://") or "?" in public_url or "#" in public_url:
        raise ValueError("Configure the exact public HTTPS URL without a query or fragment.")
    address = re.compile(r"whatsapp:\+[1-9][0-9]{1,14}")
    if not account or not address.fullmatch(recipient) or not (key_id and signing_key):
        raise ValueError("Configure one WhatsApp sender and one Twilio shared key.")
    validator = RequestValidator(signing_key)
    settings = [f"algorithm={HMAC_SHA256}", f"key={key_id}"]
    jobs = WebhookJobs(database)

    def inbound():
        if request.query_string or request.mimetype != "application/x-www-form-urlencoded":
            return "", 400
        if request.max_content_length is None or request.max_content_length > 16_384:
            request.max_content_length = 16_384
        form = request.form
        if any(len(values) != 1 for _, values in form.lists()):
            return "", 400
        signature = request.headers.get("X-Twilio-Signature", "")
        configured = request.headers.get("X-Twilio-Webhooks-Signature-Settings", "")
        if (
            sorted(part.strip() for part in configured.split(",")) != settings
            or not validator.validate(public_url, form, signature, algorithm=HMAC_SHA256)
            or form.get("AccountSid") != account
            or form.get("To") != recipient
        ):
            return "", 403

        sender = form.get("From", "")
        command = re.fullmatch(r"(match|status) ([a-z0-9]{1,16})", form.get("Body", ""))
        if (
            not command
            or not address.fullmatch(sender)
            or not re.fullmatch(r"SM[0-9a-fA-F]{32}", form.get("MessageSid", ""))
            or form.get("NumMedia") != "0"
            or form.get("OptOutType")
            or form.get("ButtonPayload")
        ):
            return reply()
        action, code = command.groups()
        report = authorize(sender, action, code, jobs.revision)
        if report is None:
            return reply()

        try:
            batch = report.batch()
            key = f"whatsapp-{report.report_id}"
            if action == "match":
                jobs.submit(report.owner, key, batch)
                return reply()  # No outbound message on a save or redelivery.
            receipt = jobs.read(report.owner, key)
        except Conflict:
            return "", 409
        except (sqlite3.Error, ValueError):
            return "", 503

        if receipt is None:
            return reply("No saved check found. Check the original request before retrying.")
        if (
            receipt["revision"] != jobs.revision
            or receipt["inputSha256"] != sha256(encode(batch).encode()).hexdigest()
        ):
            return "", 409
        if receipt["state"] == "pending":
            return reply("The invoice check is still pending.")
        count = receipt["result"]["minimumInvoices"]
        if count is None:
            return reply("No combination matches the payment.")
        if type(count) is not int or not 1 <= count <= len(report.invoices):
            return "", 503
        unit = "invoice" if count == 1 else "invoices"
        return reply(f"The smallest match uses {count} {unit}.")

    return inbound
