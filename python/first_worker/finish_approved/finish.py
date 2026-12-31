"""Finish one approved report, or use --check to read its state. See README.md."""

import json
import os
import re
import sys
from contextlib import redirect_stderr, redirect_stdout
from uuid import UUID

LIMIT = 128 * 1024  # Raw input bytes. Jobs also limits the encoded batch to 64 KiB.


def unique(pairs):
    value = dict(pairs)
    if len(value) != len(pairs):
        raise ValueError("Duplicate key.")
    return value


def canonical(kind):
    """Accept only the spelling json.dumps writes. This also refuses NaN and infinity."""
    def parse(text):
        value = kind(text)
        if json.dumps(value, allow_nan=False) != text:
            raise ValueError("Noncanonical number.")
        return value
    return parse


def typed_owner(owner):
    if type(owner) is dict and owner.keys() == {"type", "value"}:
        kind, value = owner["type"], owner["value"]
        if kind == "int" and type(value) is int and 0 < value < 2**63:
            return value
        if kind == "uuid" and type(value) is str and str(UUID(value)) == value:
            return UUID(value)
    raise ValueError("Invalid owner.")


def read_approval(stream):
    raw = stream.read(LIMIT + 1)
    if len(raw) > LIMIT:
        raise ValueError("Input too large.")
    item = json.loads(
        raw.decode("utf-8"), object_pairs_hook=unique, parse_int=canonical(int),
        parse_float=canonical(float), parse_constant=canonical(float),
    )
    if type(item) is not dict or item.keys() != {"owner", "key", "revision", "batch"}:
        raise ValueError("Expected exactly four fields.")
    key, revision, batch = item["key"], item["revision"], item["batch"]
    if type(key) is not str or not key:
        raise ValueError("Invalid key.")
    if type(revision) is not str or not re.fullmatch("[0-9a-f]{64}", revision):
        raise ValueError("Invalid revision.")
    if type(batch) is not dict or not batch:
        raise ValueError("Invalid batch.")
    return typed_owner(item["owner"]), key, revision, batch


def checked_state(jobs, owner, key, revision, batch):
    from report_jobs.jobs import Conflict, encode, owner_key

    if jobs.revision != revision:
        raise Conflict
    # SQLite can create WAL sidecars even in mode=ro. Require the scaffold's
    # rollback format (write/read versions at offsets 18 and 19) before opening.
    with jobs.path.open("rb") as source:
        if source.read(20)[18:20] != b"\x01\x01":
            raise Conflict
    # Jobs.read can reopen for rollback. A terminal check must stop instead.
    with jobs.connect("ro") as db:
        row = db.execute("""
            SELECT result FROM app_jobs
            WHERE owner=? AND request_id=? AND revision=? AND payload=?
        """, (owner_key(owner), key, revision, encode(batch))).fetchone()
    if row is None:
        raise Conflict
    if row[0] is None:
        return "pending"
    if encode(json.loads(row[0])) != row[0]:
        raise ValueError("Invalid saved result.")
    return "succeeded"


def main():
    check = sys.argv[1:] == ["--check"]
    try:
        if not check and len(sys.argv) != 1:
            raise ValueError("Unexpected arguments.")
        approval = read_approval(sys.stdin.buffer)
    except Exception:
        # Never echo the reason, which could quote the input.
        print("Refused. Use one valid approval on stdin. The only option is --check. "
              "The queue was not opened.", file=sys.stderr)
        return 2

    try:
        # Keep prints and warnings from the calculation out of the terminal.
        with (open(os.devnull, "w", encoding="utf-8") as quiet,
              redirect_stdout(quiet), redirect_stderr(quiet)):
            from report_jobs.jobs import Jobs
            jobs = Jobs(os.environ["REPORT_DB"])
            if check:
                state = checked_state(jobs, *approval)
            else:
                saved = jobs.work_approved(*approval)
    except BaseException as error:
        if check:
            print("Stop. Cannot verify this approval against the original queue and release. "
                  "Do not retry the work.", file=sys.stderr)
            return 1
        # Include Ctrl-C and SystemExit. A commit may already have happened.
        print(f"Stop ({type(error).__name__}). Could not confirm the result. "
              "GET the original report URL as the same owner. Then check the approval, "
              "REPORT_DB and worker release. Do not retry automatically.", file=sys.stderr)
        return 1

    if check:
        print(state)
        return 0 if state == "succeeded" else 3
    print("Saved. This run saved the result." if saved else
          "Already finished. The matching result was saved earlier. Nothing ran.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
