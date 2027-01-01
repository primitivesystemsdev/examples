"""Lose an API reply, stop the app, then recover the same order.

Trial only. Run python -EsB recover_cartons.py with no arguments.
"""

from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from fastapi_cartons import CARTON_REVISION, carton_reports, create_queue
from report_jobs.jobs import Jobs, encode

HERE = Path(__file__).resolve().parent
# Only this script creates the database. There's no CLI option to run the
# sample against an existing queue. Pass data in argv, never as Python code.
SUBMIT = "import asyncio, sys, recover_cartons as trial; asyncio.run(trial.submit_once(sys.argv[1]))"
READ = "import asyncio, sys, recover_cartons as trial; asyncio.run(trial.read_order(*sys.argv[1:]))"
KEY = "carton-demo-1"
URL = f"/cartons/reports/{KEY}"
BATCH = {"units": 41, "slots_per_carton": 6}
ANSWER = {"cartons": 7, "empty_slots": 1}

# Made-up users. A real app gets the owner from its own sign-in.
OWNER, OTHER = 7, 8


def open_app(database, current_owner, approved):
    """Build a new app on the saved queue and call it in memory, without a port."""
    app = FastAPI()
    app.include_router(carton_reports(database, current_owner, approved), prefix="/cartons")
    return AsyncClient(
        transport=ASGITransport(app=app), base_url="http://demo.invalid", trust_env=False,
    )


async def submit_once(database):
    """Send the only POST in this demo."""
    def approved(owner, key, revision, batch):
        return (owner, key, revision, batch) == (OWNER, KEY, CARTON_REVISION, BATCH)

    async with open_app(database, lambda: OWNER, approved) as api:
        # Drop the reply, including its status. Only the saved order can prove it worked.
        await api.post(URL, json=BATCH)


async def read_order(database, state):
    """Check the saved order from a new app that approves no submissions."""
    signed_in = OTHER
    async with open_app(database, lambda: signed_in, lambda *order: False) as api:
        denied = await api.get(URL)
        signed_in = OWNER
        found = await api.get(URL)

    expected = {
        "id": KEY,
        "state": state,
        "revision": CARTON_REVISION,
        "inputSha256": sha256(encode(BATCH).encode()).hexdigest(),
    }
    if state == "succeeded":
        expected["result"] = ANSWER
    if denied.status_code != 404:
        raise RuntimeError(f"Expected 404 for another owner, got {denied.status_code}.")
    if found.status_code != 200 or found.json() != expected:
        raise RuntimeError(f"Expected {expected}, got {found.status_code} {found.text}")

    # One worker run must empty the queue. A second order would still be pending.
    counts = Jobs(database).pending_counts()
    if counts != ((1, 0) if state == "pending" else (0, 0)):
        raise RuntimeError(f"Unexpected pending counts {counts}.")
    print(found.text)


def run(*args):
    """Wait for one child process to exit. Raise if it fails or hangs."""
    child = subprocess.run(
        [sys.executable, "-EsB", *args], cwd=HERE, stdin=subprocess.DEVNULL,
        stdout=subprocess.PIPE, text=True, timeout=60, check=True,
    )
    return child.stdout.strip()


def demo():
    if len(sys.argv) != 1:
        raise SystemExit("Run python -EsB recover_cartons.py with no arguments.")
    with TemporaryDirectory(prefix="carton-demo-") as folder:
        database = str(Path(folder).resolve() / "orders.sqlite")
        create_queue(database)

        run("-c", SUBMIT, database)
        print("1. Sent one order, discarded the reply and stopped the app.", flush=True)

        run("-c", READ, database, "pending")
        print("2. A new app found the order pending. Another owner got 404.", flush=True)

        # Each run() waits for exit, so no app is open while the worker runs.
        message = run("-m", "report_jobs", "work", database)
        if message != "Saved a result.":
            raise RuntimeError(f"Unexpected worker output {message!r}.")
        print("3. With the app stopped, a separate worker saved the result.", flush=True)

        receipt = json.loads(run("-c", READ, database, "succeeded"))
        print("4. A reopened app returned the original order's result.")
        print(f"   {json.dumps(receipt['result'])}", flush=True)
    print("Passed with one POST. The temporary queue is deleted.")


if __name__ == "__main__":
    demo()
