"""Check rank validation, lost replies and owner-scoped receipts.

Keep this beside rank_request.py and report_jobs with score.py as calculation.py.
Run it with python3 -EsB check_rank_request.py
It uses synthetic data, simulated sign-in and a temporary SQLite file.
"""

import asyncio
import hashlib
from pathlib import Path
from tempfile import TemporaryDirectory

from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from rank_request import RankRequest
from report_jobs.jobs import Jobs, encode
from report_jobs.routes import reports

OWNER, OTHER = 7, 8
KEY = "ranks"
URL = f"/reports/{KEY}"
SAMPLE = {"ranks": [[2, 1], [2, 1]]}
MAX_BATCH = {"ranks": [[0, 3]] * 100}
RESULT = {
    "queries": 2, "l2_mrr": 0.5, "cosine_mrr": 1.0, "change": 0.5,
    "interval_95": [0.5, 0.5], "improved": 2, "regressed": 0,
}

# Each body has one fault. The error type shows it failed for that reason.
INVALID = [
    ("string rank", {"ranks": [["2", 1]]}, "int_type"),
    ("float rank", {"ranks": [[2.0, 1]]}, "int_type"),
    ("boolean rank", {"ranks": [[2, True]]}, "int_type"),
    ("negative rank", {"ranks": [[-1, 1]]}, "greater_than_equal"),
    ("rank above 3", {"ranks": [[2, 4]]}, "less_than_equal"),
    ("one-rank pair", {"ranks": [[2]]}, "too_short"),
    ("three-rank pair", {"ranks": [[2, 1, 0]]}, "too_long"),
    ("object pair", {"ranks": [{"l2": 2, "cosine": 1}]}, "list_type"),
    ("no pairs", {"ranks": []}, "too_short"),
    ("101 pairs", {"ranks": [[2, 1]] * 101}, "too_long"),
    ("missing ranks", {}, "missing"),
    ("extra field", {**SAMPLE, "owner": OTHER}, "extra_forbidden"),
]


def expect(label, actual, wanted):
    if actual != wanted:
        raise RuntimeError(f"{label}: expected {wanted!r}, got {actual!r}")


def saved_rows(jobs):
    with jobs.connect("ro") as db:
        return db.execute("SELECT count(*) FROM app_jobs").fetchone()[0]


def client(jobs, owner, grant=None):
    def approved(user, key, revision, batch):
        return (user, key, revision, batch) == grant

    app = FastAPI()
    app.include_router(reports(jobs.path, lambda: owner, approved, batch_model=RankRequest))
    return AsyncClient(transport=ASGITransport(app=app), base_url="http://test")


async def check_rejections(jobs, approval):
    async with client(jobs, OWNER, approval) as api:
        reply = await api.post(
            URL, content=b'{"ranks":', headers={"Content-Type": "application/json"}
        )
        expect("malformed JSON status", reply.status_code, 422)
        expect("malformed JSON saved rows", saved_rows(jobs), 0)

        for label, body, reason in INVALID:
            reply = await api.post(URL, json=body)
            expect(f"{label} status", reply.status_code, 422)
            expect(f"{label} reason", [e["type"] for e in reply.json()["detail"]], [reason])
            expect(f"{label} saved rows", saved_rows(jobs), 0)

    # These bodies pass the model, including one at the 100-pair limit.
    stale = (OWNER, KEY, "0" * 64, SAMPLE)
    unapproved = [
        ("different ID", OWNER, "other", SAMPLE, approval),
        ("different ranks", OWNER, KEY, {"ranks": [[1, 2], [1, 2]]}, approval),
        ("100 pairs", OWNER, KEY, MAX_BATCH, approval),
        ("different owner", OTHER, KEY, SAMPLE, approval),
        ("different revision", OWNER, KEY, SAMPLE, stale),
    ]
    for label, owner, key, body, grant in unapproved:
        async with client(jobs, owner, grant) as api:
            reply = await api.post(f"/reports/{key}", json=body)
        expect(f"{label} status", reply.status_code, 403)
        expect(f"{label} saved rows", saved_rows(jobs), 0)


async def check_accepted(jobs, approval):
    # Reuse the ID from the rejected requests. Ignore the body as if the reply was lost.
    async with client(jobs, OWNER, approval) as api:
        expect("approved status", (await api.post(URL, json=SAMPLE)).status_code, 202)
    expect("approved saved rows", saved_rows(jobs), 1)

    receipt = {
        "id": KEY, "revision": jobs.revision, "state": "pending",
        "inputSha256": hashlib.sha256(encode(SAMPLE).encode()).hexdigest(),
    }
    # Fresh apps with no grant can still read. Only the owner finds the receipt.
    async with client(jobs, OWNER) as mine, client(jobs, OTHER) as theirs:
        recovered = await mine.get(URL)
        expect("recovered status", recovered.status_code, 200)
        expect("recovered receipt", recovered.json(), receipt)
        expect("other owner while pending", (await theirs.get(URL)).status_code, 404)
        expect("grant removed", (await mine.post(URL, json=SAMPLE)).status_code, 403)

    # Deliberate retry tests only. GET above already recovered the lost reply.
    async with client(jobs, OWNER, approval) as api:
        retry = await api.post(URL, json=SAMPLE)
        expect("pending retry", retry.status_code, 202)
        expect("same pending receipt", retry.json(), receipt)
    async with client(jobs, OWNER, (OWNER, KEY, jobs.revision, MAX_BATCH)) as api:
        expect("approved different work", (await api.post(URL, json=MAX_BATCH)).status_code, 409)
    expect("still one request", saved_rows(jobs), 1)

    # Your app runs this step in its separate worker process.
    expect("worker pickup", jobs.work_approved(*approval), True)
    async with client(jobs, OWNER) as mine, client(jobs, OTHER) as theirs:
        saved = await mine.get(URL)
        expect("saved status", saved.status_code, 200)
        expect("saved report", saved.json(), {**receipt, "state": "succeeded", "result": RESULT})
        expect("other owner after success", (await theirs.get(URL)).status_code, 404)
    async with client(jobs, OWNER, approval) as api:
        retry = await api.post(URL, json=SAMPLE)
        expect("completed retry", retry.status_code, 200)
        expect("same saved answer", retry.json(), saved.json())
    expect("no second pickup", jobs.work_approved(*approval), False)
    expect("still one result", saved_rows(jobs), 1)

    return saved.json()


async def check_other_owner(jobs, original):
    # A miss moving to third place adds exactly one third on every query.
    other = (OTHER, KEY, jobs.revision, MAX_BATCH)
    async with client(jobs, OTHER, other) as api:
        expect("other owner accepted", (await api.post(URL, json=MAX_BATCH)).status_code, 202)
    expect("two owners", saved_rows(jobs), 2)
    expect("second worker pickup", jobs.work_approved(*other), True)
    async with client(jobs, OWNER) as mine, client(jobs, OTHER) as theirs:
        expect("original unchanged", (await mine.get(URL)).json(), original)
        second = await theirs.get(URL)
        expect("other owner status", second.status_code, 200)
        expect("other owner query count", second.json()["result"]["queries"], 100)
        expect("other owner change", second.json()["result"]["change"], 0.3333)


async def main():
    with TemporaryDirectory() as tmp:
        jobs = Jobs(Path(tmp).resolve() / "ranks.sqlite")
        jobs.init()
        approval = (OWNER, KEY, jobs.revision, SAMPLE)
        await check_rejections(jobs, approval)
        print("Invalid and unapproved requests saved nothing.")
        saved = await check_accepted(jobs, approval)
        await check_other_owner(jobs, saved)
        change = saved["result"]["change"]
        print(f"The approved request succeeded under the same ID with change {change}.")


if __name__ == "__main__":
    asyncio.run(main())
