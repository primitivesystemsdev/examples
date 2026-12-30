"""Stage a synthetic FastAPI receipt for TypeScript replay, or run a new demo."""

import argparse
import json
import os
import sqlite3
import stat
import sys
from hashlib import sha256
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "python/first_worker"))

from app_jobs.jobs import REVISION, Jobs, encode  # noqa: E402

OWNER = 7
KEY = "equal-invoices"
# The two 6000s pay this. Collapsing equal invoices would give 3.
BATCH = {"invoices": [6000, 2500, 9000, 6000, 3500], "payment": 12000}
RESULT = {"minimumInvoices": 2}
SAMPLE, ANSWER = encode(BATCH).encode(), encode(RESULT).encode()


def digest(data):
    return sha256(data).hexdigest()


def require_private(path, is_kind):
    info = path.lstat()
    if not is_kind(info.st_mode) or info.st_uid != os.geteuid() or info.st_mode & 0o077:
        raise SystemExit(f"Expected a private path you own at {path}")


def demo_queue(parent):
    if not parent.is_absolute():
        raise SystemExit("Use the same absolute parent path for both steps.")
    require_private(parent, stat.S_ISDIR)
    return parent / "fastapi-match" / "jobs.sqlite3"


def save(parent):
    queue = demo_queue(parent)
    queue.parent.mkdir(mode=0o700)
    jobs = Jobs(queue)
    jobs.init()
    return jobs.submit(OWNER, KEY, BATCH)


def check(jobs):
    """Accept one row only, the demo request at the current revision."""
    receipt = jobs.read(OWNER, KEY)
    with jobs.connect("ro") as db:
        total = db.execute("SELECT count(*) FROM app_jobs").fetchone()[0]
    pending = {"id": KEY, "revision": jobs.revision, "state": "pending",
               "inputSha256": digest(SAMPLE)}
    done = pending | {"state": "succeeded", "result": RESULT}
    if total != 1 or receipt not in (pending, done):
        raise SystemExit("Unexpected or stale demo queue. Start again in a fresh folder.")
    return receipt


def work(parent, stage):
    queue = demo_queue(parent)
    if stage.parent != parent or os.path.lexists(stage):
        raise SystemExit("Choose a new stage folder directly inside the same parent.")
    require_private(queue.parent, stat.S_ISDIR)
    require_private(queue, stat.S_ISREG)

    jobs = Jobs(queue)
    check(jobs)
    jobs.work_request(OWNER, KEY)  # False means an earlier run already finished.
    receipt = check(jobs)
    if receipt["state"] != "succeeded" or encode(receipt["result"]).encode() != ANSWER:
        raise SystemExit("The saved result is missing or changed. Nothing was staged.")
    write_stage(stage, SAMPLE)
    return receipt


def unique_fields(pairs):
    fields = dict(pairs)
    if len(fields) != len(pairs):
        raise ValueError("Duplicate receipt field.")
    return fields


MARCH = {"invoices": [50, 75], "payment": 125}
# The invoice download demo also uses id "march" and answers 2. Only its input hash differs.
INVOICE = {"invoices": [50, 75, 100], "payment": 125}


def try_march(parent):
    """Run only the synthetic batch, in a new queue separate from any app."""
    queue = demo_queue(parent)
    queue.parent.mkdir(mode=0o700)
    jobs = Jobs(queue)
    jobs.init()
    jobs.submit(1, "march", MARCH)
    if not jobs.work_request(1, "march"):
        raise SystemExit("The demo worker could not pick up March.")
    receipt = jobs.read(1, "march")
    if receipt is None or receipt.get("state") != "succeeded":
        raise SystemExit("The demo has no completed March receipt.")
    with (queue.parent / "march.json").open("x", encoding="utf-8") as output:
        output.write(encode(receipt) + "\n")
    return receipt


def checked_march(raw, batches, label="March"):
    """Match the whole receipt before using one of the requested synthetic inputs."""
    try:
        if len(raw) > 4096:
            raise ValueError
        receipt = json.loads(raw.decode(), object_pairs_hook=unique_fields)
        canonical = encode(receipt)
        for batch in batches:
            sample = encode(batch).encode()
            expected = {"id": "march", "state": "succeeded", "revision": REVISION,
                        "inputSha256": digest(sample), "result": RESULT}
            if canonical == encode(expected):
                return receipt, sample
    except (ValueError, RecursionError):
        pass
    raise SystemExit(f"Expected the completed 125-cent {label} receipt. "
                     "Check the original account, queue, input and revision.")


def march(stage, batch=MARCH, label="March"):
    """The receipt omits the input. Only stage the known synthetic batch the caller names."""
    if not stage.is_absolute() or os.path.lexists(stage):
        raise SystemExit("Choose a new absolute stage path in a private directory.")
    require_private(stage.parent, stat.S_ISDIR)
    if sys.stdin.isatty():
        raise SystemExit("Redirect the saved JSON receipt from a private file.")
    receipt, sample = checked_march(sys.stdin.buffer.read(4097), (batch,), label)
    write_stage(stage, sample)
    return receipt


def write_stage(stage, sample):
    stage.mkdir(mode=0o700)
    (stage / "jobs").mkdir()
    proof = {"name": "payment-match", "inputSha256": digest(sample),
             "resultSha256": digest(ANSWER)}
    for name, field in [
        ("calculation.ts", "sourceSha256"),
        ("payment-match.ts", "entrySha256"),
        ("payment-match.json", "manifestSha256"),
    ]:
        code = (ROOT / "examples/django-match/jobs" / name).read_bytes()
        (stage / "jobs" / name).write_bytes(code)
        proof[field] = digest(code)
    (stage / "package.json").write_text('{"private":true,"type":"module"}\n')
    (stage / "input.json").write_bytes(sample)
    (stage / "result.json").write_bytes(ANSWER)
    # Replay needs this file, so a partial stage cannot pass.
    (stage / "comparison.json").write_text(json.dumps(proof) + "\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    steps = parser.add_subparsers(dest="step", required=True)
    for name in ("save", "work"):
        step = steps.add_parser(name)
        step.add_argument("parent", type=Path)
        if name == "work":
            step.add_argument("stage", type=Path)
    step = steps.add_parser("try-march", help="Create a new local demo receipt in a private folder.")
    step.add_argument("parent", type=Path)
    step = steps.add_parser("march", help="Read the completed template receipt from stdin.")
    step.add_argument("stage", type=Path)
    step = steps.add_parser("invoice-receipt",
                            help="Read the completed invoice download JSON receipt from stdin.")
    step.add_argument("stage", type=Path)
    args = parser.parse_args()
    try:
        if args.step == "march":
            receipt = march(args.stage)
        elif args.step == "invoice-receipt":
            receipt = march(args.stage, INVOICE, "invoice")
        elif args.step == "try-march":
            receipt = try_march(args.parent)
        elif args.step == "save":
            receipt = save(args.parent)
        else:
            receipt = work(args.parent, args.stage)
    except (OSError, sqlite3.Error, ValueError, RuntimeError) as exc:
        raise SystemExit(f"Stopped at {args.step}. {exc}") from None
    print(encode(receipt))


if __name__ == "__main__":
    main()
