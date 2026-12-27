"""Synthetic March report. The test supplies a fixed owner for each app."""

from asyncio import to_thread

from jsweb import HTTPException, JsWebApp
from jsweb.background import BackgroundTasks
from report_jobs.jobs import Conflict, Jobs


def reports(path, owner, notify):
    app = JsWebApp()
    jobs = Jobs(path)

    # A local test, with no browser, cookies or real users.
    @app.post("/march", status_code=202, csrf_exempt=True)
    async def submit(tasks: BackgroundTasks):
        batch = {"payment": 125, "invoices": [40, 85, 35]}
        try:
            receipt = await to_thread(jobs.submit, owner, "march", batch)
        except Conflict:
            raise HTTPException(409) from None
        # Even if send or notify fails, the transaction has already committed.
        tasks.add_task(notify)
        return receipt

    @app.get("/march")
    async def read():
        receipt = await to_thread(jobs.read, owner, "march")
        if receipt is None:
            raise HTTPException(404)
        return receipt

    return app
