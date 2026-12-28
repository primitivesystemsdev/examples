"""Exercise just the bundled invoice example in a new private temporary queue."""

import hashlib
import multiprocessing
import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

# With -I, import only the reviewed sibling package and Python's standard library.
sys.path.append(str(Path(__file__).resolve().parent))
from app_jobs import calculation
from app_jobs.jobs import Conflict, Jobs

OWNER, OTHER = 11, 12
KEY = "march"
BATCH = {"payment": 125, "invoices": [50, 75, 100]}
ANSWER = {"minimumInvoices": 2}
LOST_REPLY, LOST_WORKER = 71, 72


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def save_then_disconnect(path):
    Jobs(path).submit(OWNER, KEY, BATCH)
    # The transaction committed. The caller gets no receipt from this process.
    os._exit(LOST_REPLY)


def stop_before_commit(path):
    original = calculation.calculate

    def interrupt(batch):
        require(original(batch) == ANSWER, "Unexpected calculation")
        os._exit(LOST_WORKER)

    # Only this disposable child exits at the calculation boundary.
    calculation.calculate = interrupt
    Jobs(path).work_request(OWNER, KEY)


def finish(path):
    require(Jobs(path).work_request(OWNER, KEY), "Expected a pending request")


def fresh_process(target, path, expected=0):
    child = multiprocessing.get_context("spawn").Process(target=target, args=(path,))
    try:
        child.start()
        child.join(20)
        if child.is_alive():
            raise RuntimeError("The example process timed out")
        require(child.exitcode == expected, "Unexpected example process exit")
    finally:
        if child.is_alive():
            child.kill()
            child.join()
        child.close()


def run():
    with TemporaryDirectory(prefix="receipt-") as folder:
        path = Path(folder).resolve() / "sample.sqlite"
        Jobs(path).init()
        fresh_process(save_then_disconnect, path, LOST_REPLY)

        app = Jobs(path)
        pending = {
            "id": KEY,
            "revision": app.revision,
            "state": "pending",
            "inputSha256": hashlib.sha256(b'{"invoices":[50,75,100],"payment":125}').hexdigest(),
        }
        require(app.read(OWNER, KEY) == pending, "Lost the committed request")
        require(app.read(OTHER, KEY) is None, "Another owner saw the receipt")

        fresh_process(stop_before_commit, path, LOST_WORKER)
        require(app.read(OWNER, KEY) == pending, "Worker exit changed the receipt")

        fresh_process(finish, path)
        expected = {**pending, "state": "succeeded", "result": ANSWER}
        require(app.read(OWNER, KEY) == expected, "Wrong receipt or answer")
        require(app.read(OTHER, KEY) is None, "Another owner saw the answer")

        # This deliberately conflicting request is a separate negative test.
        try:
            app.submit(OWNER, KEY, {**BATCH, "payment": 100})
        except Conflict:
            pass
        else:
            raise RuntimeError("The same ID accepted different work")

        require(app.read(OWNER, KEY) == expected, "Conflict replaced the answer")
        require(not app.work_request(OWNER, KEY), "Finished job was picked up again")
        with app.connect("ro") as db:
            rows = db.execute("SELECT count(*), count(result) FROM app_jobs").fetchone()
            require(rows == (1, 1), "Expected one saved job and one answer")

    print("## Reference drill only — synthetic SQLite invoice job")
    print("- R1 Lost reply after commit. Same owner, ID, revision and input found pending.")
    print("- R2 First worker exited after calculating. Another finished the original request.")
    print("- R3 Second owner saw neither the pending request nor its answer.")
    print("- R4 Changed input conflicted. The answer stayed the same.")
    print("- R5 One saved job, two calculations, one stored answer. Minimum invoices = 2.")
    print("The example queue was removed. Application checks remain open.")


if __name__ == "__main__":
    if sys.argv[1:] != ["--demo"]:
        raise SystemExit("Usage: python3 -I -S -B rehearse.py --demo")
    run()
