"""Serve an approved report without running the calculation on the ASGI loop."""

import asyncio
import hashlib
import re
import sqlite3

import falcon

from first_worker.app_jobs.jobs import Conflict, Jobs, encode, owner_key


class Reports:
    """Load a validated, readable approval for (owner, key) on every request."""

    def __init__(self, database, load_approval):
        self.jobs = Jobs(database)
        self.load_approval = load_approval
        self.pending_replies = 0

    async def count_pending(self):
        # A process-local metric can be lost. A customer's report can't.
        self.pending_replies += 1

    def receipt(self, owner, key, start):
        review = self.load_approval(owner, key)
        if review is None:
            return None
        revision, batch = review
        if start:
            if revision != self.jobs.revision:
                raise Conflict
            return self.jobs.submit(owner, key, batch)

        saved = self.jobs.read(owner, key)
        digest = hashlib.sha256(encode(batch).encode()).hexdigest()
        if saved and (saved["revision"] != revision or saved["inputSha256"] != digest):
            raise Conflict
        return saved

    async def respond(self, req, resp, key, *, start):
        resp.set_header("Cache-Control", "private, no-store")
        owner = req.context.get("owner_id")
        try:
            owner_key(owner)
        except ValueError:
            resp.status = falcon.HTTP_403
            return
        if start and req.context.get("may_start_reports") is not True:
            resp.status = falcon.HTTP_403
            return
        if not re.fullmatch(r"[a-zA-Z0-9_-]{1,64}", key) or await req.stream.read(1):
            resp.status = falcon.HTTP_400
            return

        try:
            saved = await asyncio.to_thread(self.receipt, owner, key, start)
        except Conflict:
            resp.status = falcon.HTTP_409
            return
        except sqlite3.Error:
            resp.status = falcon.HTTP_503
            return

        if saved is None:
            resp.status = falcon.HTTP_404
            return
        resp.media = saved
        if start:
            resp.set_header("Location", f"./{key}")
            if saved["state"] == "pending":
                resp.status = falcon.HTTP_202
                resp.schedule(self.count_pending)

    async def on_post(self, req, resp, key):
        await self.respond(req, resp, key, start=True)

    async def on_get(self, req, resp, key):
        await self.respond(req, resp, key, start=False)
