"""Serve an invoice report locally. The demo has one shared synthetic owner."""

import argparse
import asyncio
import re
import sqlite3

from aiohttp import web

from first_worker.app_jobs.jobs import Conflict, Jobs, owner_key

from .worker import PAYMENTS, check

PRIVATE = {"Cache-Control": "private, no-store"}


async def demo_payment(request):
    batch = PAYMENTS.get(request.match_info["key"])
    return (1, batch) if batch else None


def create_app(database, approved_payment=demo_payment):
    """Resolve access and frozen input on every request, including downloads."""
    jobs = Jobs(database)

    async def report(request):
        key = request.match_info["key"]
        if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,63}", key):
            raise web.HTTPNotFound(headers=PRIVATE)
        if request.body_exists or request.query_string:
            raise web.HTTPBadRequest(text="Use only the payment URL.", headers=PRIVATE)
        payment = await approved_payment(request)
        if payment is None:
            raise web.HTTPNotFound(headers=PRIVATE)
        try:
            owner, batch = payment
            owner_key(owner)
        except (TypeError, ValueError):
            raise web.HTTPNotFound(headers=PRIVATE) from None
        amounts = batch.get("invoices") if type(batch) is dict else None
        if (
            type(amounts) is not list or not 1 <= len(amounts) <= 100
            or batch.keys() != {"payment", "invoices"}
            or any(type(n) is not int or not 1 <= n <= 250_000 for n in [batch["payment"], *amounts])
        ):
            raise web.HTTPConflict(text="Check the approved amounts in whole cents.", headers=PRIVATE)
        batch = {"payment": batch["payment"], "invoices": amounts.copy()}
        submitting = request.method == "POST"
        try:
            # Cancelling this await cannot undo a commit in the SQLite thread.
            if submitting:
                receipt = await asyncio.to_thread(jobs.submit, owner, key, batch)
            else:
                receipt = await asyncio.to_thread(check, jobs, owner, key, batch)
        except Conflict:
            raise web.HTTPConflict(
                text="Input or calculation changed.", headers=PRIVATE
            ) from None
        except sqlite3.Error:
            raise web.HTTPServiceUnavailable(
                text="Check the original queue and read the report again.",
                headers=PRIVATE,
            ) from None
        if receipt is None:
            raise web.HTTPNotFound(headers=PRIVATE)

        pending = receipt["state"] == "pending"
        if request.match_info.route.name == "download" and not pending:
            count = receipt["result"]["minimumInvoices"]
            answer = "no match" if count is None else str(count)
            return web.Response(
                text=(
                    "payment_id,payment_cents,minimum_invoices\n"
                    f"{key},{batch['payment']},{answer}\n"
                ),
                content_type="text/csv",
                headers={
                    **PRIVATE,
                    "Content-Disposition": 'attachment; filename="report.csv"',
                },
            )
        headers = PRIVATE.copy()
        if submitting:
            headers["Location"] = str(request.app.router["report"].url_for(key=key))
        return web.json_response(
            receipt, status=202 if pending else 200, headers=headers
        )

    app = web.Application()
    app.router.add_post("/reports/{key}", report)
    app.router.add_get("/reports/{key}", report, name="report")
    app.router.add_get("/reports/{key}/report.csv", report, name="download")
    return app


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("database")
    args = parser.parse_args()
    web.run_app(
        create_app(args.database),
        host="127.0.0.1",
        port=8080,
        handler_cancellation=True,
    )
